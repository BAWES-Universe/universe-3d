// Deterministic server-policy tests. No device or external provider is contacted.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMediaPolicy} from '../server/media.mjs';
import {SILENT_MEDIA_MESSAGE} from '../src/media-policy-copy.js';
const area=(id,action,x=0,z=0,width=4,depth=4)=>({id,name:id,action,x,z,width,depth,meetingName:'shared'});
function fixture({role='member',areas=[area('meeting','meeting',0,0,10,10),area('quiet','silent',0,0,2,2)]}={}){
 const presence=new Map(['a','b'].map((userId,index)=>[`r:${userId}`,{userId,name:userId,roomId:'r',x:2+index,z:0,status:'online',moving:false,lastSeen:100}]));
 const store={room:()=>({scene:{areas},role}),roomRow:()=>({}),canSeeRoom:()=>true,authorize:()=>({role})},events=[];
 const media=createMediaPolicy({store,presence,emitUser:(userId,event,data)=>events.push({userId,event,data}),now:()=>100});
 media.state('a','r',true);media.state('b','r',true);return{media,events,presence,move(userId,x,z){Object.assign(presence.get(`r:${userId}`),{x,z});media.refresh('r');}};
}
test('Silent keeps opt-in but removes sending/receiving graph and denies all signal forms in both directions',()=>{
 const f=fixture();assert.equal(f.media.policy('a','r').peers.length,1);f.move('a',0,0);const p=f.media.policy('a','r');assert.equal(p.enabled,true);assert.equal(p.context.kind,'silent');assert.equal(p.context.reason,SILENT_MEDIA_MESSAGE);assert.equal(p.context.canPublish,false);assert.deepEqual(p.peers,[]);assert.deepEqual(f.media.policy('b','r').peers,[]);
 for(const [sender,to]of [['a','b'],['b','a']])for(const payload of [{request:'offer'},{candidate:{candidate:'controlled'}},{description:{type:'offer',sdp:'v=0\r\n'}},{description:{type:'answer',sdp:'v=0\r\n'}}])assert.throws(()=>f.media.signal(sender,'r',{roomId:'r',to,connectionId:'fixture',...payload}),error=>error.code==='MEDIA_FORBIDDEN');
 f.move('a',2,0);assert.equal(f.media.policy('a','r').peers.length,1);
});
test('Silent is highest-priority context across every room role and media area overlap',()=>{
 for(const role of ['owner','admin','editor','moderator','member','guest'])for(const action of ['meeting','stage','audience'])for(const reverse of [false,true]){
  const areas=[area('base',action),area('quiet','silent')];const f=fixture({role,areas:reverse?areas.reverse():areas});f.move('a',0,0);const p=f.media.policy('a','r');assert.equal(p.context.kind,'silent',`${role}/${action}/${reverse}`);assert.deepEqual(p.peers,[]);
 }
});
test('Single-process refresh emits current synchronous snapshots; policy payload has no revision or session binding',()=>{
 const f=fixture();f.events.length=0;f.move('a',0,0);f.move('a',2,0);const events=f.events.filter(event=>event.userId==='a');assert.deepEqual(events.map(event=>event.data.context.kind),['silent','meeting']);assert(events.every(event=>event.data.selfId==='a'&&event.data.roomId==='r'));assert(events.every(event=>!('revision'in event.data)&&!('sessionId'in event.data)));
});
test('Busy blocks proximity only, and remains allowed in a meeting when not in Silent',()=>{
 for(const areas of [[],[area('meeting','meeting',0,0,10,10)]]){const f=fixture({areas});f.presence.get('r:a').status='busy';const p=f.media.policy('a','r');assert.equal(p.context.kind,areas.length?'meeting':'proximity');assert.equal(p.context.canPublish,!!areas.length);assert.equal(p.peers.length,areas.length?1:0);}
});

test('Expired presence without a leave retains no call state',()=>{
 const f=fixture();assert.deepEqual(f.media.stats(),{consents:2,callSessions:2,callLinks:1});
 f.media.sweep();assert.equal(f.media.stats().consents,2);
 f.presence.clear();f.media.refresh('r');f.media.sweep();assert.deepEqual(f.media.stats(),{consents:0,callSessions:0,callLinks:0});
 // A tab that returns later learns it is no longer in the call, and can join again.
 for(const id of ['a','b'])f.presence.set(`r:${id}`,{userId:id,name:id,roomId:'r',x:id==='a'?2:3,z:0,status:'online',moving:false,lastSeen:100});
 const back=f.media.policy('a','r');assert.equal(back.enabled,false);assert.deepEqual(back.peers,[]);
 f.media.state('a','r',true);f.media.state('b','r',true);assert.equal(f.media.policy('a','r').peers.length,1);
});

test('Sessions that ended are not kept with a continuing call',()=>{
 const live=new Set(['one','two','three','four']),presence=new Map([['r:a',{userId:'a',name:'a',roomId:'r',x:0,z:0,lastSeen:100}]]);
 const store={room:()=>({scene:{areas:[area('meeting','meeting')]},role:'member'}),roomRow:()=>({}),canSeeRoom:()=>true,authorize:()=>({}),get:(_sql,token)=>live.has(token)?{token_hash:token,user_id:'a',current_room_id:'r'}:undefined};
 const media=createMediaPolicy({store,presence,emitUser(){},now:()=>100}),join=token=>media.state('a','r',true,{token_hash:token});
 join('one');join('two');assert.equal(media.stats().callSessions,2);live.delete('one');live.delete('two');join('three');assert.equal(media.stats().callSessions,1);
 join('four');live.delete('three');join('four');assert.equal(media.stats().callSessions,1);
});

test('Without native proximity, guests never take a nearby call place an account holder would use',()=>{
 const people=[['a',0],['b',2],['c',-2],['d',4],['g1',.5],['g2',-.5],['g3',1]],presence=new Map(people.map(([userId,x])=>[`r:${userId}`,{userId,name:userId,roomId:'r',x,z:0,status:'online',moving:false,lastSeen:100}]));
 const store={room:()=>({scene:{areas:[]},role:'member'}),roomRow:()=>({}),canSeeRoom:()=>true,authorize:()=>({}),isPublicGuest:id=>id.startsWith('g')};
 const media=createMediaPolicy({store,presence,emitUser(){},now:()=>100}),peers=id=>media.policy(id,'r').peers.map(p=>p.id).sort();for(const [id]of people)media.state(id,'r',true);
 assert.deepEqual(peers('a'),['b','c','d']);assert.deepEqual(peers('g1'),['g2','g3']);
 presence.delete('r:d');media.refresh('r');assert.equal(peers('a').filter(id=>id.startsWith('g')).length,1);
});

test('Without native proximity, only the sessions that joined a call send or receive its signals',()=>{
 const people=[['a',0],['g',1]],presence=new Map(people.map(([userId,x])=>[`r:${userId}`,{userId,name:userId,roomId:'r',x,z:0,status:'online',moving:false,lastSeen:100}]));
 const sessions=new Map([['a1','a'],['a2','a'],['g1','g']].map(([token_hash,user_id])=>[token_hash,{token_hash,user_id,current_room_id:'r'}]));
 const store={room:()=>({scene:{areas:[]},role:'member'}),roomRow:()=>({}),canSeeRoom:()=>true,authorize:()=>({}),isPublicGuest:id=>id==='g',get:(_sql,token)=>sessions.get(token)},sent=[];
 const media=createMediaPolicy({store,presence,emitUser:(to,event,data)=>{if(event==='media-signal')sent.push({to,data});},now:()=>100}),s=token=>sessions.get(token);
 const send=(token,to)=>media.signal(s(token).user_id,'r',{to,connectionId:'call',linkId:media.policy(s(token).user_id,'r').peers[0].linkId,request:'offer'},s(token));
 const seen=token=>{const p=media.policy(s(token).user_id,'r',s(token));return[p.enabled,p.peers.length];};
 media.state('a','r',true,s('a1'));media.state('g','r',true,s('g1'));send('g1','a');assert.equal(sent.length,1);
 assert.equal(media.authorizeDelivery(s('a1'),sent[0].data),true);assert.equal(media.authorizeDelivery(s('a2'),sent[0].data),false);
 assert.deepEqual(seen('a1'),[true,1]);assert.deepEqual(seen('a2'),[false,0]);
 assert.throws(()=>send('a2','g'),error=>error.code==='MEDIA_FORBIDDEN');assert.equal(sent.length,1);
 media.state('a','r',true,s('a2'));assert.equal(media.authorizeDelivery(s('a2'),sent[0].data),true);send('a2','g');assert.equal(sent.length,2);
 // A session that has not joined sees no call. An opt-in counts only in its own room.
 presence.set('q:a',{...presence.get('r:a'),roomId:'q'});s('a2').current_room_id='q';media.state('a','q',true,s('a2'));s('a1').current_room_id='q';
 assert.equal(media.authorizeDelivery(s('a1'),{}),false);assert.equal(media.authorizeDelivery(s('a2'),{}),true);
});
