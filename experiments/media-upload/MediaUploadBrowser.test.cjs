const {test}=require('node:test');
const assert=require('node:assert/strict');
const {webcrypto,createHash}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const create=require('./MediaUploadBrowser.js');
const bytes=Buffer.from('synthetic test bytes');
const item={title:'Recording',name:'recording.wav',mime:'audio/wav',size:bytes.length,revision:createHash('sha256').update(bytes).digest('hex'),blob:new Blob([bytes],{type:'audio/wav'})};
const reference={version:1,storage:'tiddlydock',id:'DriveFile1234',mime:item.mime,size:item.size,revision:item.revision};
function setup(){
 let ready=false,folder='SelectedFolder123',fail=false,badRead=false,badAck=false,selectionFail=false,calls=[];
 const host=create({isResolverReady:()=>ready,chooseFolder:async()=>folder,rpc:async(method,payload)=>{
  calls.push({method,payload});
  switch(method){
   case 'dockMediaSelectFolderPrototype':if(selectionFail)throw Error('denied');return {destination:'private-destination'};
   case 'dockMediaReservePrototype':return {reservation:'private-reservation'};
   case 'dockMediaCommitPrototype':await new Promise(r=>setTimeout(r,15));if(fail)throw Error('connection lost');return {confirmed:true,readable:true,reference:badAck?{...reference,revision:'a'.repeat(64)}:reference};
   case 'dockMediaReadPrototype':return {...reference,base64:(badRead?Buffer.alloc(bytes.length):bytes).toString('base64')};
   default:throw Error('unexpected RPC');
  }
 }});
 return {host,calls,tweak:o=>{if('ready'in o)ready=o.ready;if('folder'in o)folder=o.folder;if('fail'in o)fail=o.fail;if('badRead'in o)badRead=o.badRead;if('badAck'in o)badAck=o.badAck;if('selectionFail'in o)selectionFail=o.selectionFail;},count:m=>calls.filter(c=>c.method===m).length};
}
test('default is fail closed until destination and actual resolver integration',async()=>{const x=setup(),b=x.host.bridge;assert.equal(b.getStatus().privateResolverReady,false);await assert.rejects(b.uploadConfirmed(item));await x.host.chooseDestination();await assert.rejects(b.uploadConfirmed(item));assert.equal(x.count('dockMediaReservePrototype'),0);x.tweak({ready:true});assert.equal(b.getStatus().destinationSelected,true);assert.equal((await b.uploadConfirmed(item)).readable,true);assert.ok(!JSON.stringify(b.getStatus()).includes('private-'));assert.equal(b.chooseDestination,undefined);});
test('retry and concurrent uploads reuse one reservation; revalidate completed reservation on later requests',async()=>{const x=setup();x.tweak({ready:true,fail:true});await x.host.chooseDestination();await assert.rejects(x.host.bridge.uploadConfirmed(item),/connection lost/);x.tweak({fail:false});const a=await Promise.all([x.host.bridge.uploadConfirmed(item),x.host.bridge.uploadConfirmed(item)]);assert.deepEqual(a[0],a[1]);await x.host.bridge.uploadConfirmed(item);assert.equal(x.count('dockMediaReservePrototype'),1);assert.equal(x.count('dockMediaCommitPrototype'),3);assert.ok(x.calls.filter(c=>c.method==='dockMediaCommitPrototype').every(c=>c.payload.reservation==='private-reservation'));});
test('Picker cancellation or authorization failure preserves previous destination',async()=>{const x=setup();x.tweak({ready:true,folder:null});assert.equal(await x.host.chooseDestination(),false);assert.equal(x.host.bridge.getStatus().destinationSelected,false);x.tweak({folder:'SelectedFolder123'});await x.host.chooseDestination();x.tweak({folder:null});assert.equal(await x.host.chooseDestination(),false);x.tweak({folder:'OtherFolder12345',selectionFail:true});await assert.rejects(x.host.chooseDestination());assert.equal(x.host.bridge.getStatus().destinationSelected,true);await x.host.bridge.uploadConfirmed(item);});
test('resolve produces verified Blob; rejects corruption or altered reference',async()=>{const x=setup(),blob=await x.host.bridge.resolve(reference);assert.equal(blob.type,item.mime);assert.deepEqual(Buffer.from(await blob.arrayBuffer()),bytes);x.tweak({badRead:true});await assert.rejects(x.host.bridge.resolve(reference),/checksum/);await assert.rejects(x.host.bridge.resolve({...reference,id:'https://example.com'}));});
test('rejects altered bytes before reserve and mismatched acknowledgment without losing reservation',async()=>{const x=setup();x.tweak({ready:true,badAck:true});await x.host.chooseDestination();await assert.rejects(x.host.bridge.uploadConfirmed({...item,blob:new Blob([Buffer.alloc(bytes.length)],{type:item.mime})}),/checksum/);assert.equal(x.count('dockMediaReservePrototype'),0);await assert.rejects(x.host.bridge.uploadConfirmed(item),/acknowledgment/);x.tweak({badAck:false});await x.host.bridge.uploadConfirmed(item);assert.equal(x.count('dockMediaReservePrototype'),1);});
