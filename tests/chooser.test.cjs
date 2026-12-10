const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function chooser(options={}){
 const nodes={},opened=[],callbacks=[],views=[];
 const node=id=>nodes[id]||(nodes[id]={hidden:false,disabled:false,value:'',textContent:'',classList:{add(){},remove(){}},addEventListener(event,fn){this[event]=fn;}});
 const document={getElementById:node,createElement:()=>({}),head:{appendChild(script){script.onload();}}};
 const run={withSuccessHandler(fn){this.success=fn;return this;},withFailureHandler(){return this;},dockPickerConfig(){this.success({projectNumber:'123',apiKey:'key',oauthToken:'test-token'});},dockOpenWiki(request){opened.push(request);if(options.needsPicker)this.success({ok:false,needsPicker:true});}};
 const google={script:{run,host:{origin:'https://script.google.com'}},picker:{Action:{CANCEL:'cancel',PICKED:'picked'},Response:{DOCUMENTS:'docs'},Document:{ID:'id'},ViewId:{DOCS:'docs'},DocsView:function(){views.push(this);this.setMimeTypes=()=>this;this.setFileIds=ids=>{assert.equal(typeof ids,'string');this.fileIds=ids;return this;};},PickerBuilder:function(){
  for(const name of ['addView','setOAuthToken','setDeveloperKey','setAppId','setOrigin'])this[name]=()=>this;
  this.setCallback=fn=>{callbacks.push(fn);return this;};this.build=()=>({setVisible(){}});
 }}};
 const context=vm.createContext({document,google,gapi:{load:(_,options)=>options.callback()},Date,URL,console,
  setInterval:()=>1,clearInterval(){},setTimeout:fn=>fn(),localStorage:{getItem:()=>null,setItem(){}},location:{origin:'https://example.invalid'}});
 context.window=context;
 const source=fs.readFileSync(path.join(__dirname,'../migration/Filvalg.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace('<?!= bootstrapJson ?>','{"fileId":""}');
 node('fileLink');vm.runInContext(source,context);node('pick').click();
 return {nodes,opened,views,picked:callbacks[0]};
}
test('Picker accepts any selected valid wiki, without the legacy expectedFileId setting',()=>{
 const c=chooser();c.picked({action:'picked',docs:[{id:'first-wiki-12345'}]});
 assert.equal(c.opened[0].fileId,'first-wiki-12345');
 const d=chooser();d.picked({action:'picked',docs:[{id:'different-wiki-67890'}]});
 assert.equal(d.opened[0].fileId,'different-wiki-67890');
});
test('Picker cancellation or invalid selection cannot open a different target',()=>{
 const c=chooser();c.picked({action:'cancel'});c.picked({action:'picked',docs:[{id:'../../bad'}]});
 assert.equal(c.opened.length,0);assert.equal(c.nodes.pickerStatus.textContent,'Vælg én HTML-fil.');
});
test('direct Drive link uses its selected ID and rejects an unrelated website',()=>{
 const c=chooser();c.nodes.fileLink.value='https://drive.google.com/file/d/linked-wiki-12345/view';c.nodes.openLink.click();
 assert.equal(c.opened[0].fileId,'linked-wiki-12345');
 c.nodes.fileLink.value='https://unrelated.invalid/file/d/other-wiki-12345/view';c.nodes.openLink.click();assert.equal(c.opened.length,1);
});


test('direct-link authorization presents the exact requested file in Picker',()=>{
 const c=chooser({needsPicker:true});
 c.nodes.fileLink.value='https://drive.google.com/file/d/read-only-wiki-12345/view';c.nodes.openLink.click();
 c.nodes.pick.click();assert.equal(c.views.at(-1).fileIds,'read-only-wiki-12345');
});
