import {SILENT_MEDIA_MESSAGE} from '../src/media-policy-copy.js';
import {randomUUID} from 'node:crypto';
import * as v from './validation.mjs';
import {sessionPrincipal} from './public-guests.mjs';
import {createProximityMembershipAuthority,validateProximityMembershipConfig} from './proximity-authority.mjs';
const inside=(a,p)=>Number.isFinite(a.x)&&Number.isFinite(a.z)&&Math.abs(p.x-a.x)<=a.width/2&&Math.abs(p.z-a.z)<=a.depth/2;
// Every person in an area call connects to every other one, so a crowd of guests
// could overload the account holders there. This many guests connect per call;
// the first ones in keep their place.
const GUESTS_PER_AREA_CALL=4;
export function createMediaPolicy({store,presence,emitUser,now,proximityMembershipConfig}) {
  const enabled=new Map(),priorEdges=new Set();let refreshFrame=null;
  // One call between two people in an area. Its ID changes whenever either side
  // opts in again or the area link breaks, so a late signal from an earlier call
  // never reaches the next one. Other people joining do not change it, and
  // neither does another session of the same account coming or going.
  const callLinks=new Map(),consents=new Map(),areaGuests=new Map();let consentSequence=0,graphRuns=0;
  if(proximityMembershipConfig!==undefined)proximityMembershipConfig=validateProximityMembershipConfig(proximityMembershipConfig);
  const membership=proximityMembershipConfig===undefined?null:createProximityMembershipAuthority({config:proximityMembershipConfig,store,presence,now,onInvalidate:notifyUnavailable});
  function notifyUnavailable(roomId){for(const p of presence.values())if(p.roomId===roomId)emitUser(p.userId,'media-policy',{selfId:p.userId,roomId,enabled:false,context:{kind:'none',label:'Media unavailable',canPublish:false,reason:'Current membership authority is unavailable'},peers:[],iceServers:[],proximityAuthorityUnavailable:true,awayPrivacy:awayProjection('unavailable')});}
  function renewCall(userId,session,moved){
    // The fallback holds one room per account: opting in elsewhere ends the earlier
    // call, and its sessions must join again.
    if(moved&&!membership)consents.delete(userId);
    const current=consents.get(userId),token=session?.token_hash;
    if(!current)consents.set(userId,{revision:++consentSequence,tokens:new Set([token])});
    else{
      // A session that ended can send nothing more.
      for(const old of current.tokens)if(old&&!sessionPrincipal(store,old,now()))current.tokens.delete(old);
      // This session was already part of the call, so it may have signals in flight.
      if(current.tokens.has(token))current.revision=++consentSequence;
      else current.tokens.add(token);
    }
  }
  // Without native membership, calls are matched by account. Only the sessions
  // that opted in may send or receive their signals.
  const joinedCall=(userId,session)=>!!consents.get(userId)?.tokens.has(session?.token_hash);
  const key=(a,b)=>[a,b].sort().join(':');
  function context(p) {
    const room=store.room(p.roomId,p.userId),areas=(room.scene.areas||[]).filter(a=>inside(a,p));
    const a=areas.find(a=>a.action==='silent')||areas.find(a=>a.action==='stage'||a.action==='audience')||areas.find(a=>a.action==='meeting');
    if(a?.action==='silent')return {kind:'silent',label:a.name||'Quiet area',canPublish:false,reason:SILENT_MEDIA_MESSAGE,group:a.id};
    if(a?.action==='stage'){const canPublish=['owner','admin','editor','moderator'].includes(room.role);return {kind:'stage',label:a.name||'Stage',canPublish,reason:canPublish?'Stage speakers can broadcast':'The room owner must grant editor or moderator access to speak on stage',group:a.meetingName||a.id};}
    if(a?.action==='audience')return {kind:'audience',label:a.name||'Audience',canPublish:false,reason:'Audience listens to stage speakers',group:a.meetingName||a.id};
    if(a?.action==='meeting')return {kind:'meeting',label:a.name||'Meeting',canPublish:true,reason:'Everyone in this meeting area can talk',group:a.meetingName||a.id};
    return {kind:'proximity',label:'Nearby conversation',canPublish:!['busy','dnd','invisible'].includes(p.status),reason:['busy','dnd','invisible'].includes(p.status)?'Nearby calls are paused for your current status':p.moving?'Stop near someone to start a conversation':'Nearby stationary players can talk',group:'proximity'};
  }
  // Guests beyond the bound of their area call, who get no peers for now.
  function waitingGuests(roomId,players,contexts){
    const previous=areaGuests.get(roomId),next=new Map(),waiting=new Set();
    for(const p of players){const c=contexts.get(p.userId);if(!['meeting','stage','audience'].includes(c.kind)||!store.isPublicGuest?.(p.userId))continue;const key=JSON.stringify([c.kind==='meeting',c.group]);if(!next.has(key))next.set(key,[]);next.get(key).push(p.userId);}
    for(const[key,ids]of next){const old=previous?.get(key)??[],order=[...old.filter(id=>ids.includes(id)),...ids.filter(id=>!old.includes(id))];next.set(key,order);for(const id of order.slice(GUESTS_PER_AREA_CALL))waiting.add(id);}
    if(next.size)areaGuests.set(roomId,next);else areaGuests.delete(roomId);
    return waiting;
  }
  function graph(roomId) {
    graphRuns++;
    const batch=membership?(refreshFrame?.roomId===roomId?refreshFrame.batch:membership.captureRoom(roomId)):null;
    const players=[...presence.values()].filter(p=>p.roomId===roomId&&store.canSeeRoom(store.roomRow(roomId),p.userId)&&now()-p.lastSeen<60000&&(batch?batch.policyForAccount(p.userId).enabled:enabled.get(p.userId)===roomId)).sort((a,b)=>a.userId.localeCompare(b.userId));
    const contexts=new Map(players.map(p=>[p.userId,batch?batch.policyForAccount(p.userId).context:context(p)]));const links=new Map(players.map(p=>[p.userId,[]]));
    const waiting=waitingGuests(roomId,players,contexts),callers=players.filter(p=>!waiting.has(p.userId)),edges=[];
    for(let i=0;i<callers.length;i++)for(let j=i+1;j<callers.length;j++){
      const a=callers[i],b=callers[j],ac=contexts.get(a.userId),bc=contexts.get(b.userId),pair=key(a.userId,b.userId);
      if(ac.kind==='silent'||bc.kind==='silent')continue;
      let sendA=false,sendB=false,priority=0,withGuest=false;
      if(ac.kind==='proximity'&&bc.kind==='proximity'){
        if(membership)continue;
        if(!ac.canPublish||!bc.canPublish)continue;
        const distance=Math.hypot(a.x-b.x,a.z-b.z),existed=priorEdges.has(pair);
        if(distance>(existed?6:4)||(!existed&&(a.moving||b.moving)))continue;
        sendA=sendB=true;priority=distance;withGuest=!!(store.isPublicGuest?.(a.userId)||store.isPublicGuest?.(b.userId));
      }else if(ac.kind==='meeting'&&bc.kind==='meeting'&&ac.group===bc.group){sendA=sendB=true;}
      else if(['stage','audience'].includes(ac.kind)&&['stage','audience'].includes(bc.kind)&&ac.group===bc.group){sendA=ac.kind==='stage'&&ac.canPublish;sendB=bc.kind==='stage'&&bc.canPublish;}
      if(sendA||sendB)edges.push({a,b,ac,bc,pair,sendA,sendB,priority,withGuest});
    }
    // A nearby group holds four people: links between account holders come first,
    // so a guest never takes a place one of them would use.
    edges.sort((a,b)=>a.withGuest-b.withGuest||a.priority-b.priority||a.pair.localeCompare(b.pair));
    const active=new Set(),oldCalls=callLinks.get(roomId),calls=new Map(),groups=new Map(players.map(p=>[p.userId,new Set([p.userId])]));
    for(const edge of edges){const{a,b,ac,bc,pair,sendA,sendB}=edge;if(ac.kind==='proximity'){const merged=new Set([...groups.get(a.userId),...groups.get(b.userId)]);if(merged.size>4)continue;for(const id of merged)groups.set(id,merged);}
      const signature=JSON.stringify([consents.get(a.userId)?.revision,consents.get(b.userId)?.revision,ac.kind,ac.group,bc.kind,bc.group,sendA,sendB]),old=oldCalls?.get(pair),call=old?.signature===signature?old:{signature,linkId:randomUUID()},{linkId}=call;
      calls.set(pair,call);active.add(pair);links.get(a.userId).push({id:b.userId,linkId,displayName:b.name,name:b.name,canSend:sendA,canReceive:sendB});links.get(b.userId).push({id:a.userId,linkId,displayName:a.name,name:a.name,canSend:sendB,canReceive:sendA});
    }
    for(const pair of [...priorEdges])if(players.some(p=>pair.includes(p.userId)))priorEdges.delete(pair);for(const pair of active)priorEdges.add(pair);
    if(calls.size)callLinks.set(roomId,calls);else callLinks.delete(roomId);
    return {links,contexts,waiting};
  }
  const awayProjection=(source,conversationActive=false)=>({protocol:'media-away-v1',source,conversationActive,liveSessionActive:false,liveSessionSupported:false});
  function policy(userId,roomId,acceptedSession) {
    if(!roomId)return {selfId:userId,roomId:null,enabled:false,context:{kind:'none',label:'Outside a room',canPublish:false,reason:'Join a room first'},peers:[],iceServers:[],awayPrivacy:awayProjection('unavailable')};
    store.authorize(roomId,userId);const p=presence.get(`${roomId}:${userId}`);
    const scope=membership?(refreshFrame?.roomId===roomId?(acceptedSession?refreshFrame.batch.policyForSession(acceptedSession):refreshFrame.batch.policyForAccount(userId)):(acceptedSession?membership.policy(acceptedSession):membership.policyForAccount(userId,roomId))):null;
    const localContext=scope?.context??(p?context(p):{kind:'none',label:'Offline',canPublish:false,reason:'Waiting for player presence'});
    const g=membership&&['proximity','none'].includes(localContext.kind)?{links:new Map(),waiting:new Set()}:refreshFrame?.roomId===roomId?(refreshFrame.graph??=graph(roomId)):graph(roomId);
    const result={selfId:userId,roomId,enabled:scope?scope.enabled:enabled.get(userId)===roomId,context:g.waiting.has(userId)?{...localContext,canPublish:false,reason:'This call has no more space for guests right now. You will join it when someone leaves.'}:localContext,peers:g.links.get(userId)||[],iceServers:[],limits:{proximityParticipants:4,joinDistance:4,leaveDistance:6}};
    if(scope&&!scope.enabled)result.peers=[];
    if(membership&&result.context.kind==='proximity'){
      const {memberId,bubbleId,membershipRevision,mediaScope,conversationRecipients,transport}=scope;
      result.enabled=scope.enabled;result.context={...result.context,...scope.context};
      result.peers=scope.p2pRecipients.map(peer=>({id:peer.accountId,memberId:peer.memberId,name:store.user(peer.accountId)?.name,displayName:store.user(peer.accountId)?.name,canSend:peer.canSend,canReceive:peer.canReceive}));
      result.proximityMembership={protocol:'proximity-v1',memberId,bubbleId,membershipRevision,mediaScope,conversationRecipients,transport};
      result.limits={proximityParticipants:proximityMembershipConfig.membershipCeiling,p2pParticipants:proximityMembershipConfig.p2pThreshold,joinDistance:proximityMembershipConfig.minimumDistanceSource/proximityMembershipConfig.sourceUnitsPerWorldUnit,groupRadius:proximityMembershipConfig.groupRadiusSource/proximityMembershipConfig.sourceUnitsPerWorldUnit};
    }
    // All-member conversation survives AV opt-out and unavailable SFU transport.
    // Legacy areas expose only their actual server media graph. No native live
    // session exists here, and a stage/meeting label is not one.
    result.awayPrivacy=membership&&result.context.kind==='proximity'
      ?awayProjection('proximity-membership',!!scope.bubbleId&&scope.conversationRecipients.length>0)
      :awayProjection(result.context.kind==='none'?'unavailable':'legacy-media-graph',result.peers.length>0);
    return result;
  }
  function refresh(roomId,after) {
    if(!roomId)return;const previous=refreshFrame,runs=graphRuns;
    try{if(membership)refreshFrame={roomId,batch:membership.captureRoom(roomId),graph:null};for(const p of presence.values())if(p.roomId===roomId&&store.canSeeRoom(store.roomRow(roomId),p.userId))emitUser(p.userId,'media-policy',policy(p.userId,roomId));after?.(refreshFrame?.batch);}
    // Nobody was in a connecting area, so no earlier call may continue.
    finally{refreshFrame=previous;if(runs===graphRuns){callLinks.delete(roomId);areaGuests.delete(roomId);}}
  }
  function state(userId,roomId,value,acceptedSession) {v.boolean(value,'enabled');if(!roomId)v.fail(403,'JOIN_REQUIRED');store.authorize(roomId,userId);if(membership)membership.setConsent(acceptedSession,value);if(value||(membership&&membership.policyForAccount(userId,roomId).enabled)){const moved=enabled.get(userId)!==roomId;enabled.set(userId,roomId);if(value)renewCall(userId,acceptedSession,moved);}else {enabled.delete(userId);consents.delete(userId);for(const pair of [...priorEdges])if(pair.includes(userId))priorEdges.delete(pair);}refresh(roomId);return policy(userId,roomId,acceptedSession);}
  function leave(userId,roomId){
    if(enabled.get(userId)===roomId){let retained=false;if(membership&&roomId){try{retained=membership.captureRoom(roomId).policyForAccount(userId).enabled;}catch{membership.forgetRoom(roomId);}}if(!retained){enabled.delete(userId);consents.delete(userId);}}
    for(const pair of [...priorEdges])if(pair.includes(userId))priorEdges.delete(pair);
    if(membership){try{refresh(roomId);}catch{/* authority already emitted a fail-closed policy */}}else refresh(roomId);
  }
  function signal(userId,roomId,b,acceptedSession) {
    v.record(b);if(b.roomId!==undefined&&b.roomId!==roomId)v.fail(403,'ROOM_MISMATCH','Signal belongs to a different room');const to=v.id(b.to,'to');const current=policy(userId,roomId,acceptedSession),peer=current.peers.find(p=>p.id===to);
    if(!peer||!membership&&!joinedCall(userId,acceptedSession))v.fail(403,'MEDIA_FORBIDDEN','This peer is not eligible for media in your current area');
    const payload={from:userId,roomId,connectionId:v.text(b.connectionId,'connectionId',120)};
    if(membership&&(current.context.kind==='proximity'||b.bubbleId!==undefined)){
      const scope=membership.authorizeP2PSignal(acceptedSession,b);
      Object.assign(payload,{bubbleId:scope.bubbleId,fromMemberId:scope.fromMemberId,toMemberId:scope.memberId,intentGeneration:scope.intentGeneration,mediaScope:scope.mediaScope});
    }else{
      if(b.linkId===undefined)v.fail(403,'CALL_LINK_REQUIRED','This page was opened before an update. Reload it to join calls.');
      if(b.linkId!==peer.linkId)v.fail(403,'STALE_CALL_LINK','This signal belongs to an earlier call');
      payload.linkId=peer.linkId;
    }
    if(b.description!==undefined){const d=v.record(b.description,'description');v.oneOf(d.type,['offer','answer'],'description type');v.text(d.sdp,'sdp',64000);const sdp=d.sdp;
      // Validate every transceiver section: absent direction means sendrecv in SDP.
      const sections=sdp.split(/(?=^m=)/m).filter(p=>/^m=(audio|video)\s/m.test(p));
      for(const section of sections){const dir=section.match(/^a=(sendrecv|sendonly|recvonly|inactive)\r?$/m)?.[1]||'sendrecv';if(!peer.canSend&&['sendrecv','sendonly'].includes(dir))v.fail(403,'MEDIA_DIRECTION_FORBIDDEN','Your role is receive-only');if(!peer.canReceive&&['sendrecv','recvonly'].includes(dir))v.fail(403,'MEDIA_DIRECTION_FORBIDDEN','This link is send-only');}
      payload.description={type:d.type,sdp};
    }else if(b.candidate!==undefined){if(b.candidate!==null)v.record(b.candidate,'candidate');v.safeJson(b.candidate,{maxBytes:12000,maxDepth:4});payload.candidate=b.candidate;
    }else if(b.request!==undefined){payload.request=v.oneOf(b.request,['offer','restart'],'request');}
    else v.fail(400,'INVALID_SIGNAL','Supply description, candidate or request');
    emitUser(to,'media-signal',payload);return {ok:true};
  }
  function authorizeDelivery(s,data){if(!membership)return joinedCall(s.user_id,s);if(data.bubbleId!==undefined)return membership.authorizeDelivery(s,data);try{return membership.policy(s).enabled;}catch{return false;}}
  function sweep(){
    // Someone whose presence expired never sends a leave; forget their call state.
    // The explicit-off fallback still keeps their account's opt-in, and a
    // returning tab joins again before it can send or receive signals.
    for(const id of consents.keys())if(!presence.has(`${enabled.get(id)}:${id}`)){consents.delete(id);if(membership)enabled.delete(id);}
    if(membership)for(const result of membership.sweep())if(!result.error)refresh(result.roomId);
  }
  function close(){membership?.close();enabled.clear();priorEdges.clear();callLinks.clear();consents.clear();areaGuests.clear();}
  return {captureControlRoom(roomId){return membership.captureRoom(roomId);},controlState(s,connectionId){return membership.controlState(s,connectionId);},controlAction(s,body,fence){return membership.controlAction(s,body,fence);},beginControlledPresence(s){return membership?.beginControlledPresence(s);},authorizeControlledPresence(s,body,fence){membership?.authorizeControlledPresence(s,body,fence);},setControlConnectionLookup(fn){membership?.setControlConnectionLookup(fn);},policy,refresh,state,leave,signal,authorizeDelivery,sweep,close,stats(){return{enabled:enabled.size,consents:consents.size,callSessions:[...consents.values()].reduce((n,c)=>n+c.tokens.size,0),callLinks:[...callLinks.values()].reduce((n,calls)=>n+calls.size,0)};},proximityTextPolicy(s){if(!membership)v.fail(503,'PROXIMITY_TEXT_UNAVAILABLE');return membership.policy(s);},captureProximityTextRoom(roomId){if(!membership)v.fail(503,'PROXIMITY_TEXT_UNAVAILABLE');return membership.captureRoom(roomId);},assertAdmission(s,roomId){membership?.assertAdmission(s,roomId);}};
}
