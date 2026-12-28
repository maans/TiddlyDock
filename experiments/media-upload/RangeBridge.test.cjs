const {test}=require('node:test');
const assert=require('node:assert/strict');
const create=require('./RangeBridge.js'),createReader=require('./RangeReader.js');
const reference={version:1,storage:'tiddlydock',id:'DriveFile12345',mime:'application/pdf',size:10,revision:'a'.repeat(64)};
test('range bridge returns only an authorized bound reader, no raw RPC or tokens',async()=>{let calls=0;const bridge=create({createReader,rpc:async(method,p)=>{calls++;assert.equal(method,'dockRangeCheckPrototype');assert.deepEqual(p.reference,reference);return {size:10,revision:reference.revision,version:'1'};}});const reader=await bridge.openRangeReader(reference);assert.equal(calls,1);assert.deepEqual(reader.reference,reference);assert.ok(Object.isFrozen(reader.reference));assert.deepEqual(Object.keys(bridge),['openRangeReader']);assert.equal(reader.rpc,undefined);reader.close();});
test('unregistered and mismatching references never produce a reader',async()=>{for(const rpc of [async()=>{throw Error('not registered');},async()=>({size:11,revision:reference.revision,version:'1'})]){const bridge=create({rpc,createReader});await assert.rejects(bridge.openRangeReader(reference));}});
