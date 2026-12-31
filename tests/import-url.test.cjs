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
test('prefill writes text and opens the existing panel',()=>{
 const code=html.match(/function prefillImportUrl\(value\) \{[\s\S]*?\n  \}/)[0];
 const panel={open:false},field={value:'',closest:selector=>{assert.equal(selector,'details');return panel;}};
 const context=vm.createContext({document:{getElementById:id=>{assert.equal(id,'fileLink');return field;}}});
 vm.runInContext(code,context);
 context.prefillImportUrl('');assert.equal(panel.open,false);assert.equal(field.value,'');
 context.prefillImportUrl(source);assert.equal(field.value,source);assert.equal(panel.open,true);
 assert.match(html,/else prefillImportUrl\(localeConfig.importUrl\)/);
});
test('a link to one or all open tiddlers survives sign-in and account change',()=>{
 const place={tiddler:"Antons vise & <kor>",story:'Forside [[Antons vise]]'};
 const got=bootstrap({fileId:'fake-file-id',...place}),again=new URLSearchParams(got.data.accountSwitchUrl);
 assert.deepEqual(got.data.place,place);assert.doesNotMatch(got.raw,/</);
 for(const k of ['tiddler','story'])assert.equal(again.get(k),place[k]);assert.equal(again.get('fileId'),'fake-file-id');
 assert.deepEqual(bootstrap({fileId:'fake-file-id'}).data.place,{});
 for(const p of [{choose:'1',fileId:'fake-file-id'},{},{create:'forge',edition:'music',fileId:'fake-file-id'}])assert.deepEqual(bootstrap({...p,...place}).data.place,{});
 assert.deepEqual(bootstrap({fileId:'fake-file-id',tiddler:'x'.repeat(6001)}).data.place,{});
});
