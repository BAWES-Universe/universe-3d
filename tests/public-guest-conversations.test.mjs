import test from 'node:test';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {Store} from '../server/store.mjs';
import {createGameServer} from '../server/app.mjs';
import {bootstrapOwner} from '../server/operator-accounts.mjs';
import {createAccessGate} from '../server/access-gate.mjs';
import {createOpenSignup} from '../server/open-signup.mjs';
import {readRuntimeConfig} from '../server/runtime-config.mjs';
import {publicGuestPerson,poolFull,guestSessionsInRoom} from '../server/public-guests.mjs';
import {createArrivalState} from '../src/arrival-state.js';
import {sceneOperationGeometryConflicts} from '../server/scene-operation-geometry.mjs';
import {validateTerrainSceneDelta} from '../server/terrain.mjs';
import {proximityFixture} from './fixtures/proximity-config.mjs';
import {makePng} from '../fixtures/png-fixtures.mjs';
const password='synthetic guest transition password';
const scene={version:1,theme:'garden',bounds:{width:24,depth:22},spawn:{x:0,z:6},areas:[{id:'welcome',name:'Welcome',x:5,z:0,width:2,depth:2,action:'welcome',start:{key:'welcome'}}],objects:[{id:'chair',type:'chair',x:2,z:6,rotation:0}]};
const seeds=[{id:'universe',name:'Synthetic',rooms:['commons','studio','private'].map(id=>({id,name:id,scene:structuredClone(scene)}))}];
const env=(database,mode='open',setup=false)=>({UNIVERSE_MODE:'public',UNIVERSE_BIND_ADDRESS:'127.0.0.1',PORT:'4190',UNIVERSE_DB:database,UNIVERSE_ALLOWED_HOSTS:'preview.example.test',UNIVERSE_ALLOWED_ORIGINS:'https://preview.example.test',UNIVERSE_TLS_MODE:'external',UNIVERSE_COOKIE_SECURE:'always',UNIVERSE_REGISTRATION_MODE:mode,UNIVERSE_SETUP_ONLY:setup?'1':'0'});
function request(port,path,{method='GET',body,cookie,headers={}}={}){return new Promise((resolve,reject)=>{const bytes=body===undefined?undefined:JSON.stringify(body);const req=http.request({hostname:'127.0.0.1',port,path,method,headers:{Host:'preview.example.test',...(method==='GET'?{}:{Origin:'https://preview.example.test'}),...(cookie?{Cookie:cookie}:{}),...(bytes===undefined?{}:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(bytes)}),...headers}},res=>{const chunks=[];res.on('data',p=>chunks.push(p));res.on('end',()=>{const text=Buffer.concat(chunks).toString();let data;try{data=JSON.parse(text);}catch{}resolve({status:res.statusCode,data,text,headers:res.headers,cookie:res.headers['set-cookie']?.[0].split(';')[0]});});});req.on('error',reject);req.end(bytes);});}
async function fixture(t,{mode='open',setup=false,proximity=false}={}){const dir=await mkdtemp(join(tmpdir(),'public-guest-')),database=join(dir,'synthetic.sqlite');let time=Date.now(),app,port,owner;if(!setup){const store=new Store(database,seeds);owner=await bootstrapOwner(store,{name:'Synthetic Owner',username:'synthetic_owner',password});store.run('UPDATE rooms SET public=0 WHERE id=?','private');store.close();}const config=readRuntimeConfig(env(database,mode,setup));const start=async()=>{app=createGameServer({database,seeds,runtimeConfig:config,clock:()=>time,...(proximity?{proximityMembershipConfig:{...proximityFixture,...(proximity===true?{}:proximity)},proximityTextConfig:{enabled:true}}:{})});port=(await app.listen(0)).port;};await start();t.after(async()=>{await app?.close();await rm(dir,{recursive:true,force:true});});return{get app(){return app;},get port(){return port;},owner,config,database,call:(path,options)=>request(port,path,options),advance:ms=>time+=ms,restart:async()=>{await app.close();app=null;await start();}};}
async function guest(f){const r=await f.call('/api/session',{method:'POST',body:{}});assert.equal(r.status,201,r.text);assert.equal(r.data.user.ephemeralGuest,true);assert.equal(r.data.user.account,false);return{...r,user:r.data.user};}
const as=(f,cookie)=>(path,method='GET',body)=>f.call(path,{method,body,cookie});
function unprivileged(f,id){for(const table of['universes','worlds','rooms'])assert.equal(f.app.store.get(`SELECT COUNT(*) n FROM ${table} WHERE owner_id=?`,id).n,0);for(const table of['members','world_members','accounts','users','sessions'])assert.equal(f.app.store.get(`SELECT COUNT(*) n FROM ${table} WHERE ${table==='users'?'id':'user_id'}=?`,id).n,0);}
const movement=(roomId,a,extra={})=>({roomId,admissionId:a.admissionId,admissionEpoch:a.admissionEpoch,admissionRevision:a.admissionRevision,x:a.x,z:a.z,y:0,grounded:true,verticalVelocity:0,moving:false,...extra});
async function owner(f){return f.call('/api/login',{method:'POST',body:{username:'synthetic_owner',password}});}

// Real public-mode HTTP/SSE, synthetic durable owner and process-local guests.
async function events(t,f,g){
 const rows=[],waiters=new Set();let buffer='';
 const req=http.get({hostname:'127.0.0.1',port:f.port,path:'/api/events',headers:{Host:'preview.example.test',Cookie:g.cookie}},res=>res.on('data',bytes=>{
  buffer+=bytes;let end;while((end=buffer.indexOf('\n\n'))>=0){const block=buffer.slice(0,end);buffer=buffer.slice(end+2);const event=block.match(/^event: (.+)$/m)?.[1],data=block.match(/^data: (.+)$/m)?.[1];if(event&&data){rows.push({event,data:JSON.parse(data)});for(const check of waiters)check();}}
 }));
 t.after(()=>req.destroy());
 const wait=(predicate,after=0)=>new Promise((resolve,reject)=>{const check=()=>{const row=rows.slice(after).find(predicate);if(row){clearTimeout(timer);waiters.delete(check);resolve(row);}};const timer=setTimeout(()=>{waiters.delete(check);reject(Error('SSE did not receive expected event'));},3000);waiters.add(check);check();});
 await wait(e=>e.event==='hello');return{rows,wait,close:()=>req.destroy()};
}
async function context(call,stream){await stream.wait(e=>e.event==='proximity-text-context');const epoch=stream.rows.filter(e=>e.event==='proximity-text-context').at(-1).data.connectionEpoch;const r=await call('/api/proximity-text?connectionEpoch='+epoch);assert.equal(r.status,200,r.text);return r.data;}
const envelope=(p,text)=>({requestId:randomUUID(),text,...Object.fromEntries(['connectionEpoch','roomId','bubbleId','memberId','membershipRevision'].map(key=>[key,p[key]]))});
const permanent=f=>f.app.store.all("SELECT name FROM main.sqlite_master WHERE type='table' ORDER BY name").map(({name})=>({name,rows:f.app.store.all(`SELECT * FROM "${name.replaceAll('"','""')}" ORDER BY rowid`)}));

test('Two public guests exchange real bubble text with devices off; room/private/persistence boundaries survive',async t=>{
 const f=await fixture(t,{proximity:true}),signed=await owner(f),o=as(f,signed.cookie),before=permanent(f),a=await guest(f),b=await guest(f),ac=as(f,a.cookie),bc=as(f,b.cookie);
 for(const call of[ac,bc])assert.equal((await call('/api/rooms/commons/join','POST',{})).status,200);
 const sa=await events(t,f,a),sb=await events(t,f,b),p=await context(ac,sa);assert.equal(p.canSend,true);assert.equal(p.recipientCount,1);
 for(const call of[ac,bc])assert.equal((await call('/api/media')).data.enabled,false);
 const typing={...Object.fromEntries(['connectionEpoch','roomId','bubbleId','memberId','membershipRevision'].map(key=>[key,p[key]])),sequence:1,isTyping:true};assert.equal((await ac('/api/proximity-text/typing','POST',typing)).status,200);await sb.wait(e=>e.event==='proximity-typing');
 const sent=await ac('/api/proximity-text/messages','POST',envelope(p,'Hello from a guest'));assert.equal(sent.status,201,sent.text);
 const received=await sb.wait(e=>e.event==='proximity-text-message');assert.equal(received.data.text,'Hello from a guest');assert.equal(received.data.author.id,a.user.id);
 assert.equal((await bc('/api/proximity-text/messages','POST',envelope(await context(bc,sb),'Hello back'))).status,201);await sa.wait(e=>e.event==='proximity-text-message'&&e.data.text==='Hello back');
 assert.equal((await ac('/api/rooms/private/join','POST',{})).status,404);
 assert.equal((await ac('/api/rooms/commons/messages','POST',{text:'Cannot persist'})).data.code,'GUEST_ACCOUNT_REQUIRED');
 assert.deepEqual(permanent(f),before);unprivileged(f,a.user.id);unprivileged(f,b.user.id);
 assert.equal((await o('/api/rooms/commons/moderate','POST',{userId:a.user.id,action:'mute'})).status,200);
 assert.equal((await ac('/api/proximity-text/messages','POST',envelope(await context(ac,sa),'Blocked'))).status,403);
});

test('A guest and registered person join/leave real authorized media and fence old signaling after rejoin',async t=>{
 const f=await fixture(t,{proximity:true}),a=await guest(f),signed=await owner(f),ac=as(f,a.cookie),bc=as(f,signed.cookie);
 for(const call of[ac,bc])assert.equal((await call('/api/rooms/commons/join','POST',{})).status,200);
 const mediaReceiver=await events(t,f,signed);
 let pa=(await ac('/api/media')).data,pb=(await bc('/api/media')).data;
 assert.equal(pa.proximityMembership.conversationRecipients[0].accountId,signed.data.user.id);assert.equal(pa.enabled,false);
 for(const[call,p]of[[ac,pa],[bc,pb]])assert.equal((await call('/api/media/state','POST',{roomId:'commons',memberId:p.proximityMembership.memberId,enabled:true})).status,200);
 pa=(await ac('/api/media')).data;pb=(await bc('/api/media')).data;assert.equal(pa.peers.length,1);assert.equal(pb.peers.length,1);assert(pa.iceScope);
 const s=pa.proximityMembership,signal={roomId:'commons',to:signed.data.user.id,connectionId:'synthetic-local-connection',bubbleId:s.bubbleId,fromMemberId:s.memberId,toMemberId:pa.peers[0].memberId,intentGeneration:s.transport.intentGeneration,mediaScope:s.mediaScope,request:'offer'};
 assert.equal((await ac('/api/media/signal','POST',signal)).status,200);
 assert.equal((await mediaReceiver.wait(e=>e.event==='media-signal')).data.from,a.user.id);
 const iceBody={scope:pa.iceScope,requestId:randomUUID()};assert.equal((await ac('/api/media/ice','POST',iceBody)).status,200);
 assert.equal((await ac('/api/media/signal','POST',{...signal,to:'unrelated-person'})).status,403);
 assert.equal((await ac('/api/media/state','POST',{roomId:'commons',memberId:s.memberId,enabled:false})).status,200);assert.equal((await ac('/api/media/signal','POST',signal)).status,403);
 assert.equal((await ac('/api/rooms/commons/leave','POST',{})).status,200);assert.equal((await bc('/api/media')).data.peers.length,0);assert([403,409].includes((await ac('/api/media/ice','POST',iceBody)).status));
 assert.equal((await ac('/api/rooms/commons/join','POST',{})).status,200);assert.equal((await ac('/api/media')).data.enabled,false);
 assert.equal((await ac('/api/media/state','POST',{roomId:'commons',memberId:s.memberId,enabled:true})).status,403);
 unprivileged(f,a.user.id);
});

test('Full conversation capacity never refuses entry, guests never use up account holders\' share, and freed space is reused',async t=>{
 const f=await fixture(t,{proximity:{membershipCeiling:2,maxRooms:1,maxMembersPerRoom:2,maxAccounts:2,maxMemberships:2}}),guests=[await guest(f),await guest(f),await guest(f)].map(g=>({g,call:as(f,g.cookie)}));
 for(const {call} of guests.slice(0,2))assert.equal((await call('/api/rooms/commons/join','POST',{})).status,200);
 const extra=await guests[2].call('/api/rooms/commons/join','POST',{});assert.equal(extra.status,200,extra.text);
 const full=(await guests[2].call('/api/media')).data;assert.equal(full.context.label,'Conversations full');assert.equal(full.enabled,false);assert.equal(full.peers.length,0);
 const es=await events(t,f,guests[2].g);assert.equal((await context(guests[2].call,es)).canSend,false);
 const signed=await owner(f),o=as(f,signed.cookie);
 // Same full room, then a different room beyond the guests' own room bound.
 for(const room of ['commons','private']){const joined=await o(`/api/rooms/${room}/join`,'POST',{});assert.equal(joined.status,200,joined.text);}
 assert.equal((await o('/api/rooms/commons/join','POST',{})).status,200);
 const stream=await events(t,f,guests[0].g),p=await context(guests[0].call,stream);assert.equal(p.available,true);assert.equal(p.canSend,true);
 assert.equal((await o('/api/media')).data.context.kind,'proximity');
 assert.equal((await guests[1].call('/api/rooms/commons/leave','POST',{})).status,200);
 assert.equal((await guests[2].call('/api/media')).data.context.kind,'proximity');
});

test('Account holders beyond every conversation bound still enter any room',async t=>{
 const f=await fixture(t,{proximity:{membershipCeiling:2,maxRooms:1,maxMembersPerRoom:2,maxAccounts:2,maxMemberships:2}}),people=[];
 for(let i=0;i<4;i++){const token=randomBytes(32).toString('base64url'),user=f.app.store.createUser(`Resident ${i}`,0);f.app.store.run('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)',createHash('sha256').update(token).digest('hex'),user.id,Date.now()+3600000);people.push(as(f,`universe_session=${token}`));}
 for(const[i,room]of['commons','commons','commons','studio'].entries()){const joined=await people[i](`/api/rooms/${room}/join`,'POST',{});assert.equal(joined.status,200,joined.text);}
 const labels=[];for(const call of people)labels.push((await call('/api/media')).data.context.kind);assert.deepEqual(labels,['proximity','proximity','none','none']);
});

test('A late guest renewal under a short conversation lease never clears the room',async t=>{
 const f=await fixture(t,{proximity:{membershipCeiling:2,memberTtlMs:20000,maxRooms:1,maxMembersPerRoom:2,maxAccounts:2,maxMemberships:2}}),guests=[];
 for(let i=0;i<5;i++){const g=await guest(f);guests.push({g,call:as(f,g.cookie)});}
 const signed=await owner(f),o=as(f,signed.cookie),arrivals=[];
 for(const {call} of guests.slice(0,2)){const joined=await call('/api/rooms/commons/join','POST',{});assert.equal(joined.status,200);arrivals.push(joined.data.arrival);}
 f.advance(20001);
 // Two replacements and the owner fill the combined model before the first two renew.
 for(const {call} of guests.slice(2,4))assert.equal((await call('/api/rooms/commons/join','POST',{})).status,200);
 assert.equal((await o('/api/rooms/commons/join','POST',{})).status,200);
 const media=(await o('/api/media')).data;assert.equal((await o('/api/media/state','POST',{roomId:'commons',memberId:media.proximityMembership.memberId,enabled:true})).status,200);
 for(const[i,{call}]of guests.slice(0,2).entries())assert.equal((await call('/api/presence','POST',movement('commons',arrivals[i]))).status,200);
 const after=(await o('/api/media')).data;assert.equal(after.enabled,true);assert.equal(after.proximityMembership.memberId,media.proximityMembership.memberId);
 for(const {call} of guests.slice(2,4))assert.equal((await call('/api/media')).data.context.kind,'proximity');
 for(const {call} of guests.slice(0,2))assert.equal((await call('/api/media')).data.context.label,'Conversations full');
});

test('Someone beyond the coordinate limit pauses only their own conversation, and walking back resumes it with consent kept',async t=>{
 const f=await fixture(t,{proximity:{coordinateLimitWorld:8}}),a=await guest(f),signed=await owner(f),g=as(f,a.cookie),o=as(f,signed.cookie);
 const {arrival}=(await g('/api/rooms/commons/join','POST',{})).data;assert.equal((await o('/api/rooms/commons/join','POST',{})).status,200);
 const media=(await o('/api/media')).data,own=(await g('/api/media')).data;
 for(const[call,p]of[[o,media],[g,own]])assert.equal((await call('/api/media/state','POST',{roomId:'commons',memberId:p.proximityMembership.memberId,enabled:true})).status,200);
 const joined=(await g('/api/media')).data;assert.equal(joined.peers.length,1);assert(joined.iceScope);
 const walk=async z=>{f.advance(1000);const moved=await g('/api/presence','POST',movement('commons',arrival,{z}));assert.equal(moved.status,200,moved.text);};
 await walk(8.5);
 const outside=(await g('/api/media')).data;assert.equal(outside.context.label,'Out of range');assert.equal(outside.context.canPublish,false);assert.equal(outside.peers.length,0);assert.equal(outside.iceScope,undefined);
 assert.equal((await g('/api/media/ice','POST',{scope:joined.iceScope,requestId:randomUUID()})).status,403);
 const still=(await o('/api/media')).data;assert.equal(still.enabled,true);assert.equal(still.proximityMembership.memberId,media.proximityMembership.memberId);assert.equal(still.peers.length,0);
 await walk(arrival.z);
 const back=(await g('/api/media')).data;assert.equal(back.context.kind,'proximity');assert.equal(back.enabled,true);assert.equal(back.peers.length,1);assert(back.iceScope);assert.notEqual(back.iceScope,joined.iceScope);
 assert.equal((await o('/api/media')).data.proximityMembership.conversationRecipients[0].accountId,a.user.id);
});

test('A meeting area beyond the coordinate limit still connects the people inside it, and only them',async t=>{
 const f=await fixture(t,{proximity:{coordinateLimitWorld:8}}),a=await guest(f),b=await guest(f),signed=await owner(f),calls=[as(f,a.cookie),as(f,b.cookie),as(f,signed.cookie)],arrivals=[];
 const room=structuredClone(scene);room.areas.push({id:'far',name:'Far table',x:0,z:9.75,width:6,depth:2.5,action:'meeting'});
 f.app.store.run('UPDATE rooms SET scene=? WHERE id=?',JSON.stringify(room),'commons');
 for(const call of calls)arrivals.push((await call('/api/rooms/commons/join','POST',{})).data.arrival);
 for(const[i,z]of[[0,9],[1,9.5]]){f.advance(1000);const moved=await calls[i]('/api/presence','POST',movement('commons',arrivals[i],{z}));assert.equal(moved.status,200,moved.text);}
 for(const call of calls){const p=(await call('/api/media')).data,memberId=p.proximityMembership?.memberId;assert.equal((await call('/api/media/state','POST',{roomId:'commons',enabled:true,...(memberId?{memberId}:{})})).status,200);}
 const [pa,pb,po]=await Promise.all(calls.map(async call=>(await call('/api/media')).data));
 assert.equal(pa.context.kind,'meeting');assert.deepEqual(pa.peers.map(p=>p.id),[b.user.id]);assert.deepEqual(pb.peers.map(p=>p.id),[a.user.id]);assert(pa.iceScope);
 assert.equal(po.context.kind,'proximity');assert.equal(po.enabled,true);assert.equal(po.peers.length,0);
});

test('A late signal from an earlier meeting call never reaches the call that replaced it',async t=>{
 const f=await fixture(t,{proximity:true}),people=[await guest(f),await guest(f),await owner(f)],calls=people.map(p=>as(f,p.cookie)),[a,b,c]=calls,arrivals=[];
 const room=structuredClone(scene);room.areas.push({id:'table',name:'Table',x:0,z:6,width:8,depth:4,action:'meeting'});f.app.store.run('UPDATE rooms SET scene=? WHERE id=?',JSON.stringify(room),'commons');
 for(const call of calls)arrivals.push((await call('/api/rooms/commons/join','POST',{})).data.arrival);
 const consent=async(call,enabled=true)=>assert.equal((await call('/api/media/state','POST',{roomId:'commons',enabled})).status,200);
 const link=async(call,other)=>(await call('/api/media')).data.peers.find(p=>p.id===other.user.id)?.linkId,offer=linkId=>a('/api/media/signal','POST',{roomId:'commons',to:people[1].user.id,connectionId:'call',linkId,request:'offer'});
 const move=async z=>{f.advance(1000);const r=await a('/api/presence','POST',movement('commons',arrivals[0],{z}));assert.equal(r.status,200,r.text);};
 const refused=async linkId=>{const r=await offer(linkId);assert.equal(r.status,403);assert.equal(r.data.code,'STALE_CALL_LINK');};
 const stream=await events(t,f,people[1]);await consent(a);await consent(b);
 const first=await link(a,people[1]);assert.equal(typeof first,'string');assert.equal(await link(b,people[0]),first);
 assert.equal((await offer(first)).status,200);assert.equal((await stream.wait(e=>e.event==='media-signal')).data.linkId,first);const old=await offer(undefined);assert.equal(old.status,403);assert.equal(old.data.code,'CALL_LINK_REQUIRED');
 // Someone else joining or leaving never interrupts the pair's call.
 await consent(c);assert.notEqual(await link(c,people[0]),first);await consent(c,false);assert.equal(await link(a,people[1]),first);
 // Leaving and joining again.
 await consent(b,false);await consent(b);const second=await link(a,people[1]);assert.notEqual(second,first);await refused(first);assert.equal((await offer(second)).status,200);
 // Joining again without a confirmed leave, as after a page reload.
 await consent(b);const third=await link(a,people[1]);assert.notEqual(third,second);await refused(second);
 // Walking out of the area and back with consent kept.
 await move(3);assert.equal(await link(a,people[1]),undefined);await move(6);const fourth=await link(a,people[1]);assert.notEqual(fourth,third);await refused(third);assert.equal((await offer(fourth)).status,200);
 // The area disappears for everyone at once, then returns.
 const edit=areas=>{f.app.store.run('UPDATE rooms SET scene=? WHERE id=?',JSON.stringify({...room,areas}),'commons');};
 edit([]);await move(5.5);edit(room.areas);await move(6);await refused(fourth);assert.equal((await offer(await link(a,people[1]))).status,200);
});

test('Another session of the same account joining or leaving never interrupts a meeting call',async t=>{
 const f=await fixture(t,{proximity:true}),one=await owner(f),two=await owner(f),peer=await guest(f),[a,a2,b]=[one,two,peer].map(p=>as(f,p.cookie));assert.notEqual(one.cookie,two.cookie);
 const room=structuredClone(scene);room.areas.push({id:'table',name:'Table',x:0,z:6,width:8,depth:4,action:'meeting'});f.app.store.run('UPDATE rooms SET scene=? WHERE id=?',JSON.stringify(room),'commons');
 for(const call of [a,a2,b])assert.equal((await call('/api/rooms/commons/join','POST',{})).status,200);
 const consent=async(call,enabled=true)=>assert.equal((await call('/api/media/state','POST',{roomId:'commons',enabled})).status,200),link=async()=>(await b('/api/media')).data.peers[0]?.linkId;
 await consent(a);await consent(b);const first=await link();assert.equal(typeof first,'string');
 await consent(a2);assert.equal(await link(),first);await consent(a2,false);assert.equal(await link(),first);
 assert.equal((await a('/api/media')).data.peers[0].linkId,first);assert.deepEqual((await a2('/api/media')).data.peers,[]);
 // The second session may still have signals in flight from its earlier turn.
 await consent(a2);const second=await link();assert.notEqual(second,first);
 await consent(a2,false);await consent(a,false);assert.equal(await link(),undefined);await consent(a);assert(![undefined,first,second].includes(await link()));
});

for(const proximity of [true,false])test(`One account in calls in two rooms: ending either call never touches the other (native proximity ${proximity?'on':'off'})`,async t=>{
 const f=await fixture(t,{proximity}),people=[await owner(f),await owner(f),await guest(f),await guest(f)],[a,a2,b,c]=people.map(p=>as(f,p.cookie)),room=structuredClone(scene);room.areas.push({id:'table',name:'Table',x:0,z:6,width:8,depth:4,action:'meeting'});
 for(const id of ['commons','studio'])f.app.store.run('UPDATE rooms SET scene=? WHERE id=?',JSON.stringify(room),id);
 const join=async(call,id)=>{assert.equal((await call(`/api/rooms/${id}/join`,'POST',{})).status,200);await consent(call,id);},consent=async(call,roomId,enabled=true)=>assert.equal((await call('/api/media/state','POST',{roomId,enabled})).status,200),link=async call=>(await call('/api/media')).data.peers[0]?.linkId;
 await join(a,'commons');await join(b,'commons');const first=await link(b);assert.equal(typeof first,'string');
 await join(a2,'studio');await join(c,'studio');const second=await link(c);assert.equal(typeof second,'string');assert.equal(await link(b),first);
 await consent(a2,'studio',false);assert.equal(await link(c),undefined);assert.equal(await link(b),first);assert.equal(await link(a),first);
 await consent(a2,'studio');const third=await link(c);assert.equal((await a('/api/rooms/commons/leave','POST',{})).status,200);assert.equal(await link(b),undefined);assert.equal(await link(c),third);
 assert.equal((await a2('/api/media/signal','POST',{roomId:'studio',to:people[3].user.id,connectionId:'call',linkId:third,request:'offer'})).status,200);
});

for(const proximity of [true,false])for(const heartbeat of [true,false])test(`Returning after the presence lease ends the call opt-in ${heartbeat?'after':'before'} a heartbeat (native proximity ${proximity?'on':'off'})`,async t=>{
 t.mock.timers.enable({apis:['setInterval']});
 const f=await fixture(t,{proximity}),people=[await guest(f),await guest(f)],[a,b]=people.map(p=>as(f,p.cookie));
 const media=async call=>(await call('/api/media')).data,consent=async call=>{const memberId=(await media(call)).proximityMembership?.memberId,r=await call('/api/media/state','POST',{roomId:'commons',enabled:true,...(memberId?{memberId}:{})});assert.equal(r.status,200,r.text);};
 for(const call of [a,b]){const r=await call('/api/rooms/commons/join','POST',{});assert.equal(r.status,200,r.text);await consent(call);}
 assert.equal((await media(a)).peers.length,1);
 f.advance(60000);if(heartbeat){t.mock.timers.tick(15000);assert.equal(f.app.presence.size,0);}
 for(const person of people)await events(t,f,person);
 assert.equal(f.app.presence.size,2);const back=await media(a);assert.equal(back.enabled,false);assert.deepEqual(back.peers,[]);
 await consent(a);await consent(b);const again=await media(a);assert.equal(again.enabled,true);assert.equal(again.peers.length,1);assert(again.iceScope);
});

test('Someone beyond the conversation bounds can still talk in a meeting area, and keeps consent when space frees',async t=>{
 const f=await fixture(t,{proximity:{membershipCeiling:2,maxRooms:1,maxMembersPerRoom:2,maxAccounts:2,maxMemberships:2}}),people=[await guest(f),await guest(f),await guest(f),await guest(f)],calls=people.map(p=>as(f,p.cookie)),arrivals=[];
 const room=structuredClone(scene);room.areas.push({id:'table',name:'Table',x:0,z:0,width:8,depth:4,action:'meeting'});f.app.store.run('UPDATE rooms SET scene=? WHERE id=?',JSON.stringify(room),'commons');
 for(const call of calls){const r=await call('/api/rooms/commons/join','POST',{});assert.equal(r.status,200,r.text);arrivals.push(r.data.arrival);}
 const media=async i=>(await calls[i]('/api/media')).data,consent=i=>calls[i]('/api/media/state','POST',{roomId:'commons',enabled:true}),move=async(i,z)=>{f.advance(1000);const r=await calls[i]('/api/presence','POST',movement('commons',arrivals[i],{z}));assert.equal(r.status,200,r.text);};
 assert.equal((await media(2)).context.label,'Conversations full');assert.equal((await consent(2)).data.code,'MEMBERSHIP_REQUIRED');
 for(const i of [2,3]){await move(i,0);assert.equal((await media(i)).context.kind,'meeting');assert.equal((await consent(i)).status,200);}
 const [c,d]=[await media(2),await media(3)];assert.equal(c.enabled,true);assert.deepEqual(c.peers.map(p=>p.id),[people[3].user.id]);assert(c.iceScope);
 assert.equal((await calls[2]('/api/media/signal','POST',{roomId:'commons',to:people[3].user.id,connectionId:'call',linkId:d.peers[0].linkId,request:'offer'})).status,200);
 // The people who hold the two nearby places are unaffected.
 for(const i of [0,1])assert.equal((await media(i)).context.kind,'proximity');
 // Back in the open room there is still no nearby space for them.
 await move(3,6);const outside=await media(3);assert.equal(outside.context.label,'Conversations full');assert.equal(outside.peers.length,0);assert.equal(outside.iceScope,undefined);assert.equal(outside.proximityMembership,undefined);
 await move(3,0);const linkId=(await media(2)).peers[0].linkId;
 assert.equal((await calls[0]('/api/rooms/commons/leave','POST',{})).status,200);
 const after=await media(2);assert.equal(after.enabled,true);assert.equal(after.peers[0].linkId,linkId);
 await move(2,6);const near=await media(2);assert.equal(near.context.kind,'proximity');assert.equal(near.enabled,true);assert.equal(typeof near.proximityMembership.memberId,'string');
});

test('People in a meeting area never take the nearby places of people in the open room',async t=>{
 const f=await fixture(t,{proximity:{membershipCeiling:2,maxRooms:1,maxMembersPerRoom:2,maxAccounts:2,maxMemberships:2}}),calls=[],arrivals=[];for(let i=0;i<4;i++)calls.push(as(f,(await guest(f)).cookie));
 const room=structuredClone(scene);room.areas.push({id:'table',name:'Table',x:0,z:0,width:8,depth:4,action:'meeting'});f.app.store.run('UPDATE rooms SET scene=? WHERE id=?',JSON.stringify(room),'commons');
 const media=async i=>(await calls[i]('/api/media')).data,move=async(i,z)=>{f.advance(1000);const r=await calls[i]('/api/presence','POST',movement('commons',arrivals[i],{z}));assert.equal(r.status,200,r.text);};
 for(const i of [0,1,2,3]){const r=await calls[i]('/api/rooms/commons/join','POST',{});assert.equal(r.status,200,r.text);arrivals.push(r.data.arrival);if(i<2)await move(i,0);}
 for(const i of [0,1])assert.equal((await media(i)).context.kind,'meeting');
 const [c,d]=[await media(2),await media(3)];for(const p of [c,d])assert.equal(p.context.kind,'proximity');assert.equal(c.proximityMembership.conversationRecipients.length,1);
 // Walking back into a full open room waits for a place and takes nobody's.
 await move(0,6);assert.equal((await media(0)).context.label,'Conversations full');
 for(const [i,p]of [[2,c],[3,d]])assert.equal((await media(i)).proximityMembership.memberId,p.proximityMembership.memberId);
});

test('Someone beyond the coordinate limit frees their nearby place, and waits for one when they return',async t=>{
 const f=await fixture(t,{proximity:{coordinateLimitWorld:8,membershipCeiling:2,maxRooms:1,maxMembersPerRoom:2,maxAccounts:2,maxMemberships:2}}),calls=[],arrivals=[];for(let i=0;i<3;i++)calls.push(as(f,(await guest(f)).cookie));
 const media=async i=>(await calls[i]('/api/media')).data,join=async i=>{const r=await calls[i]('/api/rooms/commons/join','POST',{});assert.equal(r.status,200,r.text);arrivals.push(r.data.arrival);},walk=async z=>{f.advance(1000);const r=await calls[0]('/api/presence','POST',movement('commons',arrivals[0],{z}));assert.equal(r.status,200,r.text);};
 await join(0);await walk(8.5);assert.equal((await media(0)).context.label,'Out of range');
 await join(1);await join(2);const other=await media(2);assert.equal(other.context.kind,'proximity');assert.equal(other.proximityMembership.conversationRecipients.length,1);
 await walk(6);assert.equal((await media(0)).context.label,'Conversations full');assert.equal((await media(2)).proximityMembership.memberId,other.proximityMembership.memberId);
});

test('A crowd of guests cannot overload a meeting call; the first four stay and the next joins when one leaves',async t=>{
 const f=await fixture(t,{proximity:true}),signed=await owner(f),o=as(f,signed.cookie),guests=[];
 const room=structuredClone(scene);room.areas.push({id:'table',name:'Table',x:0,z:4,width:20,depth:12,action:'meeting'});f.app.store.run('UPDATE rooms SET scene=? WHERE id=?',JSON.stringify(room),'commons');
 const join=async call=>{const r=await call('/api/rooms/commons/join','POST',{});assert.equal(r.status,200,r.text);const s=await call('/api/media/state','POST',{roomId:'commons',enabled:true});assert.equal(s.status,200,s.text);assert.equal(s.data.context.kind,'meeting');};
 for(let i=0;i<5;i++){const g=await guest(f),call=as(f,g.cookie);guests.push({id:g.user.id,call});await join(call);}await join(o);
 const media=async call=>(await call('/api/media')).data,ids=p=>p.peers.map(p=>p.id).sort(),first=guests.slice(0,4).map(g=>g.id).sort();
 assert.deepEqual(ids(await media(o)),first);
 const last=await media(guests[4].call);assert.deepEqual(last.peers,[]);assert.equal(last.enabled,true);assert.equal(last.context.canPublish,false);assert.match(last.context.reason,/no more space for guests/);
 assert.equal((await guests[4].call('/api/media/signal','POST',{roomId:'commons',to:signed.data.user.id,connectionId:'call',request:'offer'})).status,403);
 assert.equal((await media(guests[0].call)).context.canPublish,true);
 assert.equal((await guests[1].call('/api/media/state','POST',{roomId:'commons',enabled:false})).status,200);
 assert.deepEqual(ids(await media(o)),guests.filter((_,i)=>i!==1).map(g=>g.id).sort());assert.equal((await media(guests[4].call)).context.canPublish,true);
 assert.equal((await guests[1].call('/api/media/state','POST',{roomId:'commons',enabled:true})).status,200);assert.deepEqual((await media(guests[1].call)).peers,[]);
});

test('A guest removed from another room never counts against account holders before that room refreshes',async t=>{
 const f=await fixture(t,{proximity:{membershipCeiling:2,maxRooms:1,maxMembersPerRoom:2,maxAccounts:2,maxMemberships:2}}),a=await guest(f),signed=await owner(f),o=as(f,signed.cookie);
 assert.equal((await as(f,a.cookie)('/api/rooms/studio/join','POST',{})).status,200);
 f.app.store.deletePublicGuest(a.user.id);
 assert.equal((await o('/api/rooms/commons/join','POST',{})).status,200);
 assert.equal((await o('/api/media')).data.context.kind,'proximity');
});

test('Shared pools count guests and account holders separately; room guest sessions exclude other rooms and expired ones',()=>{
 const pool=new Map([1,2,3].map(id=>[id,{guest:id<3}]));
 assert.equal(poolFull(pool,true,2),true);assert.equal(poolFull(pool,false,2),false);assert.equal(poolFull(pool,true,3),false);
 const session=(token_hash,user_id,current_room_id,expires_at)=>[token_hash,{token_hash,user_id,current_room_id,expires_at}];
 const store={publicGuestSessions:new Map([session('a1','a','commons',10),session('a2','a','commons',10),session('b','b','studio',10),session('c','c','commons',5)])};
 assert.deepEqual([...guestSessionsInRoom(store,'commons',5)].map(([id,list])=>[id,list.map(s=>s.token_hash)]),[['a',['a1','a2']]]);
});

test('Guest leave/rejoin and SSE reconnect reject old text envelopes without replaying history',async t=>{
 const f=await fixture(t,{proximity:true}),a=await guest(f),b=await guest(f),ac=as(f,a.cookie),bc=as(f,b.cookie);
 for(const call of[ac,bc])await call('/api/rooms/commons/join','POST',{});
 const sa=await events(t,f,a),sb=await events(t,f,b),old=envelope(await context(ac,sa),'Old');
 await ac('/api/rooms/commons/leave','POST',{});assert([403,409].includes((await ac('/api/proximity-text/messages','POST',old)).status));
 await ac('/api/rooms/commons/join','POST',{});assert([403,409].includes((await ac('/api/proximity-text/messages','POST',old)).status));
 const current=envelope(await context(ac,sa),'After rejoin');assert.equal((await ac('/api/proximity-text/messages','POST',current)).status,201);await sb.wait(e=>e.event==='proximity-text-message');
 sa.close();await new Promise(resolve=>setTimeout(resolve,30));const next=await events(t,f,a);const nextContext=await context(ac,next);assert.notEqual(nextContext.connectionEpoch,current.connectionEpoch);assert.equal(next.rows.filter(e=>e.event==='proximity-text-message').length,0);
 assert.equal((await ac('/api/proximity-text/messages','POST',current)).status,409);
 assert.equal((await ac('/api/proximity-text/messages','POST',envelope(nextContext,'After reconnect'))).status,201);
 assert.equal((await ac('/api/session')).data.user.id,a.user.id);
 await ac('/api/logout','POST',{});assert.equal((await ac('/api/proximity-text/messages','POST',envelope(nextContext,'After logout'))).status,401);assert.equal(f.app.store.user(a.user.id),undefined);
});
test('Expired guest lease cannot send text, media consent, signaling or request ICE',async t=>{
 const f=await fixture(t,{proximity:true}),a=await guest(f),b=await guest(f),ac=as(f,a.cookie),bc=as(f,b.cookie);
 for(const call of[ac,bc])await call('/api/rooms/commons/join','POST',{});
 const stream=await events(t,f,a),p=await context(ac,stream),media=(await ac('/api/media')).data;await ac('/api/media/state','POST',{roomId:'commons',memberId:media.proximityMembership.memberId,enabled:true});const ice=(await ac('/api/media')).data.iceScope;
 f.advance(86400001);
 for(const[path,body]of[['/api/proximity-text/messages',envelope(p,'Expired')],['/api/media/state',{roomId:'commons',memberId:media.proximityMembership.memberId,enabled:true}],['/api/media/signal',{roomId:'commons',to:b.user.id,connectionId:'expired',request:'offer'}],['/api/media/ice',{scope:ice,requestId:randomUUID()}]])assert.equal((await ac(path,'POST',body)).status,401,path);
});
