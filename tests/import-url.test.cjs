const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const kode=fs.readFileSync(path.join(root,'migration/Kode.js'),'utf8');
const html=fs.readFileSync(path.join(root,'migration/Filvalg.html'),'utf8');
const source='https://example.com/wiki.html?edition=student&lang=da#start';
function bootstrap(parameter={}) {
 let raw;
 const context=vm.createContext({
  dockUser_:()=> 'test@example.invalid',
  dockForgeConfig_:p=>p.create==='forge'?{editionId:p.edition,language:'da-DK'}:null,
  dockAccountSwitchUrl_:resume=>resume,
  HtmlService:{XFrameOptionsMode:{ALLOWALL:1},createTemplateFromFile:()=>({
   evaluate(){raw=this.bootstrapJson;return this;},
   addMetaTag(){return this;},setTitle(){return this;},setFaviconUrl(){return this;},setXFrameOptionsMode(){return this;}
  })}
 });
 vm.runInContext(kode,context);
 context.doGet({parameter});
 return {raw,data:JSON.parse(raw)};
}
test('normal launch has no prefill; optional URL survives account change',()=>{
 const plain=bootstrap().data;assert.equal(plain.importUrl,'');assert.equal(plain.accountSwitchUrl,'choose=1');
 const value=bootstrap({importUrl:source}).data;
 assert.equal(value.importUrl,source);assert.equal(value.fileId,'');
 assert.equal(new URLSearchParams(value.accountSwitchUrl).get('importUrl'),source);
 assert.equal(bootstrap({choose:'1',importUrl:source}).data.importUrl,source);
});
test('existing direct file, Drive state and Forge take precedence',()=>{
 for(const p of [{fileId:'fake-file-id'},{state:JSON.stringify({action:'open',ids:['fake-file-id']})},{create:'forge',edition:'music'}]){
  assert.equal(bootstrap({...p,importUrl:source}).data.importUrl,'');
 }
});
test('invalid schemes, controls and oversized values are ignored; script text is escaped',()=>{
 for(const value of ['javascript:alert(1)','file:///tmp/file','https://','https://example.com/a\nb','https://example.com/\\foo','https://example.com/'+ 'x'.repeat(4096)]){
  assert.equal(bootstrap({importUrl:value}).data.importUrl,'');
 }
 const value='https://example.com/</script><script>alert(1)</script>';
 const output=bootstrap({importUrl:value});assert.equal(output.raw.includes('<'),false);assert.equal(output.data.importUrl,value);
});
test('prefill writes text and opens the existing panel without triggering import',()=>{
 const code=html.match(/function prefillImportUrl\(value\) \{[\s\S]*?\n  \}/)[0];
 const panel={open:false},field={value:'',closest:selector=>{assert.equal(selector,'details');return panel;}};
 const context=vm.createContext({document:{getElementById:id=>{assert.equal(id,'fileLink');return field;}}});
 vm.runInContext(code,context);
 context.prefillImportUrl('');assert.equal(panel.open,false);assert.equal(field.value,'');
 context.prefillImportUrl(source);assert.equal(field.value,source);assert.equal(panel.open,true);
 assert.match(html,/else prefillImportUrl\(localeConfig.importUrl\)/);
});


test('dedicated copy link cannot accidentally open a source with generic fileId',()=>{
 const sourceId='test-wiki-source-123';
 const value=bootstrap({copyFileId:sourceId,lang:'da'}).data;
 assert.equal(value.copyFileId,sourceId);assert.equal(value.fileId,'');
 assert.equal(new URLSearchParams(value.accountSwitchUrl).get('copyFileId'),sourceId);
 assert.equal(bootstrap({fileId:sourceId}).data.copyFileId,'');
 for(const p of [{copyFileId:''},{copyFileId:'../wrong'},{copyFileId:sourceId,fileId:sourceId},{copyFileId:sourceId,state:'{}'},{copyFileId:sourceId,create:'forge'},{copyFileId:sourceId,choose:'1'},{copyFileId:sourceId,importUrl:source}]){
  assert.throws(()=>bootstrap(p),/Ugyldigt kopilink/);
 }
});
test('copy UI accepts a confirmed source from reader or editor without executing it',()=>{
 const code=html.match(/function offerDriveCopy\(html,result\) \{[\s\S]*?\n  \}/)[0];
 const fields={},calls=[],sourceId='test-wiki-source-123';
 const context=vm.createContext({
  dockHtmlKind_:()=> 'tiddlywiki',t:s=>s,document:{getElementById:id=>fields[id]||=( {textContent:''})},
  nameInput:{value:''},createStatus:{textContent:''},copyLaunchId:sourceId,creationTicket:null,
  clearTicket:()=>calls.push('clear'),showCreate:()=>calls.push('show'),initializePicker:()=>calls.push('picker')
 });
 vm.runInContext(code,context);
 for(const wrong of [{fileId:sourceId,copyOnly:false},{fileId:'different-id-123',copyOnly:true}]){
  assert.throws(()=>context.offerDriveCopy('original',{kind:'tiddlywiki',...wrong}),/komplet/);
 }
 assert.equal(calls.length,0);
 for(const canEdit of [false,true]){
  calls.length=0;
  context.offerDriveCopy('original',{kind:'tiddlywiki',canEdit,copyOnly:true,fileId:sourceId,name:'MusikWiki.html'});
  assert.equal(context.sourceHtml,'original');assert.equal(context.driveCopy,true);
  assert.equal(context.folderId,'');assert.equal(context.nameInput.value,'MusikWiki – kopi');
  assert.deepEqual(calls,['clear','show','picker']);
 }
 assert.match(html,/driveCopy\?t\("Opret kopi"\)/);
 assert.match(html,/if\(result.copyOnly\)\{offerDriveCopy\(html,result\);return;\}/);
});
test('creation completion opens only a new ID, preserves normal Forge creation',()=>{
 const code=html.match(/function created\(result,generation\) \{[\s\S]*?\n  \}/)[0];
 for(const copyLaunchId of ['test-wiki-source-123','']){
  const opened=[],ctx=vm.createContext({
   creationGeneration:1,creationComplete:false,creationBusy:true,copyLaunchId,selectedFileId:copyLaunchId,driveCopy:!!copyLaunchId,
   sourceHtml:'original',fromPicker:false,createStatus:{textContent:''},t:x=>x,updateCreate:()=>{},clearTicket:()=>{},
   google:{script:{}},loadWiki:()=>opened.push(ctx.selectedFileId)
  });
  vm.runInContext(code,ctx);
  if(copyLaunchId){
   ctx.created({ok:true,fileId:copyLaunchId},1);
   assert.deepEqual(opened,[]);assert.match(ctx.createStatus.textContent,/Originalen åbnes ikke/);
  }
  ctx.created({ok:true,fileId:'new-wiki-file-234'},1);
  assert.deepEqual(opened,['new-wiki-file-234']);assert.equal(ctx.copyLaunchId,'');
  assert.equal(ctx.driveCopy,false);
 }
});
test('copy loader does not inject source, change history or prepare a companion, including a stale server response',async()=>{
 const code=html.match(/function loadWiki\(\) \{[\s\S]*?\n  \}/)[0];
 const sourceId='test-wiki-source-123';
 const received=[],action=[];
 let callback;
 const runner={withSuccessHandler(fn){callback=fn;return this;},withFailureHandler(){return this;},dockOpenWiki(req){received.push(req);}};
 const context=vm.createContext({
  loadGeneration:0,copyLaunchId:sourceId,selectedFileId:sourceId,fromPicker:false,attempt:0,window:{},t:x=>x,
  showLoader:()=>{},showError:msg=>action.push(['error',msg]),phase:{},
  google:{script:{run:runner,history:{replace:()=>action.push('history')}}},
  prepareCompanion:()=>action.push('companion'),decode:r=>Promise.resolve(r.data),
  offerDriveCopy:(data,r)=>action.push(['copy',data,r.fileId]),
  document:{open:()=>action.push('open'),write:()=>action.push('write'),close:()=>action.push('close')}
 });
 vm.runInContext(code,context);
 context.loadWiki();
 assert.equal(received[0].copy,true);assert.equal(received[0].fileId,sourceId);
 callback({ok:true,copyOnly:false,fileId:sourceId,kind:'tiddlywiki',data:'original'});
 assert.match(action[0][1],/Originalen åbnes ikke/);assert.equal(action.length,1);
 action.length=0;context.loadWiki();
 callback({ok:true,copyOnly:true,fileId:sourceId,kind:'tiddlywiki',data:'original'});
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(action,[['copy','original',sourceId]]);
});
