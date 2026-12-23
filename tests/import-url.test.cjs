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


test('read-only copy UI requires confirmed metadata and does not open or write the source',()=>{
 const code=html.match(/function offerReadOnlyCopy\(html,result\) \{[\s\S]*?\n  \}/)[0];
 const fields={},calls=[];
 const context=vm.createContext({
  dockHtmlKind_:()=> 'tiddlywiki',t:s=>s,document:{getElementById:id=>fields[id]||=( {textContent:''})},
  nameInput:{value:''},createStatus:{textContent:''},
  clearTicket:()=>calls.push('clear'),showCreate:()=>calls.push('show'),initializePicker:()=>calls.push('picker')
 });
 vm.runInContext(code,context);
 assert.throws(()=>context.offerReadOnlyCopy('original',{kind:'tiddlywiki',canEdit:true,copyOnly:true}),/komplet/);
 assert.equal(calls.length,0);
 context.offerReadOnlyCopy('original',{kind:'tiddlywiki',canEdit:false,copyOnly:true,name:'MusikWiki.html'});
 assert.equal(context.sourceHtml,'original');assert.equal(context.readOnlyCopy,true);
 assert.equal(context.folderId,'');assert.equal(context.nameInput.value,'MusikWiki – kopi');
 assert.deepEqual(calls,['clear','show','picker']);
 assert.match(html,/readOnlyCopy\?t\("Opret kopi"\)/);
 assert.match(html,/if\(result.copyOnly\)\{offerReadOnlyCopy\(html,result\);return;\}/);
 assert.match(html,/creationComplete=true;selectedFileId=result.fileId/);
});
