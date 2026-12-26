const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function chooser(options={}){
 const nodes={},opened=[],callbacks=[],views=[],created=[],creationHandlers=[],statusCalls=[],history=[],storage=options.storage||new Map();
 let openHandler,importHandler;const imports=[],events={},frames=[],templates=[],templateHandlers=[];
 const node=id=>nodes[id]||(nodes[id]={hidden:false,disabled:false,value:'',textContent:'',classes:new Set(),classList:{add(name){nodes[id].classes.add(name);},remove(name){nodes[id].classes.delete(name);}},setAttribute(){},appendChild(){},addEventListener(event,fn){this[event]=fn;}});
 const document={getElementById:node,createElement:()=>({setAttribute(){},remove(){},contentWindow:{postMessage(){}}}),body:{appendChild:frame=>frames.push(frame)},head:{appendChild(script){script.onload();}}};
 const run={dockDriveTemplate(request){templates.push(request);templateHandlers.push(this.success);},withSuccessHandler(fn){this.success=fn;return this;},withFailureHandler(){return this;},dockImportHtml(request){imports.push(request);importHandler=this.success;if(options.importResult)this.success(options.importResult);},dockRecentFiles(){this.success({account:'',items:[]});},dockEnsureCompanion(){},dockPickerConfig(){this.success({projectNumber:'123',apiKey:'key',oauthToken:'test-token'});},dockOpenWiki(request){openHandler=this.success;opened.push(request);if(options.needsPicker)this.success({ok:false,needsPicker:true});},dockCreateWiki(request){created.push(request);creationHandlers.push(this.success);},dockCreateStatus(request){statusCalls.push(request);this.success(options.creationStatus||{ok:false,state:'pending'});}};
 const google={script:{run,history:{replace:(_,params)=>history.push(params)},host:{origin:'https://script.google.com'}},picker:{Action:{CANCEL:'cancel',PICKED:'picked'},Response:{DOCUMENTS:'docs'},Document:{ID:'id'},ViewId:{DOCS:'docs',FOLDERS:'folders'},DocsView:function(id){this.id=id;views.push(this);this.setIncludeFolders=()=>this;this.setSelectFolderEnabled=()=>this;this.setMimeTypes=()=>this;this.setFileIds=ids=>{assert.equal(typeof ids,'string');this.fileIds=ids;return this;};},PickerBuilder:function(){
  for(const name of ['addView','setOAuthToken','setDeveloperKey','setAppId','setOrigin','setLocale'])this[name]=()=>this;
  this.setCallback=fn=>{callbacks.push(fn);return this;};this.build=()=>({setVisible(){}});
 }}};
 const context=vm.createContext({navigator:{language:options.language||'da-DK'},document,google,gapi:{load:(_,options)=>options.callback()},Date,URL,console,
  Blob,TextDecoder,addEventListener:(name,fn)=>{events[name]=fn;},URL:Object.assign(class extends URL {},{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}}),crypto:{randomUUID:()=> '12345678-1234-1234-1234-123456789abc'},sessionStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},
  setInterval:()=>1,clearInterval(){},setTimeout:fn=>fn(),localStorage:{getItem:()=>null,setItem(){}},location:{origin:'https://example.invalid'}});
 context.window=context;
 const source=fs.readFileSync(path.join(__dirname,'../migration/Filvalg.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace('<?!= bootstrapJson ?>',JSON.stringify(options.bootstrap||{fileId:''}));
 node('fileLink').closest=()=>node('linkBox');vm.runInContext(source,context);
 if(!options.bootstrap?.importUrl)node('pick').click();
 return {templates,templateHandlers,imports,importRespond:result=>importHandler(result),nodes,opened,views,callbacks,created,creationHandlers,statusCalls,history,storage,frames,message:event=>events.message(event),respond:result=>openHandler(result),picked:callbacks[0]};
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
test('direct Drive link uses its selected ID and public websites use import instead',()=>{
 const c=chooser();c.nodes.fileLink.value='https://drive.google.com/file/d/linked-wiki-12345/view';c.nodes.openLink.click();
 assert.equal(c.opened[0].fileId,'linked-wiki-12345');
 c.nodes.fileLink.value='https://unrelated.invalid/file/d/other-wiki-12345/view';c.nodes.openLink.click();assert.equal(c.opened.length,1);assert.equal(c.imports[0].url,'https://unrelated.invalid/file/d/other-wiki-12345/view');
});


test('direct-link authorization presents the exact requested file in Picker',()=>{
 const c=chooser({needsPicker:true});
 c.nodes.fileLink.value='https://drive.google.com/file/d/read-only-wiki-12345/view';c.nodes.openLink.click();
 c.nodes.pick.click();assert.equal(c.views.at(-1).fileIds,'read-only-wiki-12345');
});


const diskHtml='<!doctype html><html><head></head><body><script class="tiddlywiki-tiddler-store">ÆØÅ 🎵</script></body></html>';
const diskFile=(text=diskHtml)=>({name:'Min wiki.html',size:Buffer.byteLength(text),arrayBuffer:async()=>new TextEncoder().encode(text).buffer});
async function selectDisk(c,file=diskFile()) {c.nodes.localWiki.files=[file];await c.nodes.localWiki.change.call(c.nodes.localWiki);}
function selectFolder(c){c.nodes.folderPick.click();c.callbacks.at(-1)({action:'picked',docs:[{id:'selected-folder-12345',name:'Mine testwikier'}]});}
test('disk input reads a wiki, requires folder choice and preserves source bytes',async()=>{
 const c=chooser();await selectDisk(c);
 assert.equal(c.nodes.createPanel.hidden,false);assert.equal(c.nodes.createName.value,'Min wiki');
 assert.equal(c.nodes.createWiki.disabled,true);selectFolder(c);assert.equal(c.nodes.createWiki.disabled,false);
 await c.nodes.createWiki.click();assert.equal(c.created.length,1);assert.equal(c.created[0].data,diskHtml);
 assert.equal(c.created[0].folderId,'selected-folder-12345');assert.equal(c.created[0].name,'Min wiki');
});
test('saving replaces the form until Drive confirms, and an interrupted save returns to it',async()=>{
 const c=chooser(),saving=()=>c.nodes.createPanel.classes.has('saving');await selectDisk(c);selectFolder(c);
 assert.equal(saving(),false);const click=c.nodes.createWiki.click();assert.equal(saving(),true,'before compression or upload finishes');
 await click;assert.equal(saving(),true);assert.equal(c.nodes.savingElapsed.textContent,'Forløbet: 0 sek.');
 c.creationHandlers[0]({ok:false,state:'pending'});assert.equal(saving(),false);
 await c.nodes.createWiki.click();assert.equal(saving(),true);
 c.creationHandlers[1]({ok:true,fileId:'new-created-wiki-12345'});assert.equal(saving(),false);
 assert.equal(c.opened.at(-1).fileId,'new-created-wiki-12345');
});
test('double create clicks issue one call and verified creation opens that new file',async()=>{
 const c=chooser();await selectDisk(c);selectFolder(c);
 await c.nodes.createWiki.click();await c.nodes.createWiki.click();assert.equal(c.created.length,1);
 c.creationHandlers[0]({ok:true,fileId:'new-created-wiki-12345'});
 assert.equal(c.opened.at(-1).fileId,'new-created-wiki-12345');assert.equal(c.storage.size,0);
 assert.equal(c.history.at(-1).fileId,'new-created-wiki-12345');
});
test('reload recovers a confirmed creation without needing to upload the file again',async()=>{
 const first=chooser();await selectDisk(first);selectFolder(first);await first.nodes.createWiki.click();
 const c=chooser({storage:first.storage,creationStatus:{ok:true,fileId:'already-created-12345'}});
 assert.equal(c.nodes.createPanel.hidden,false);await c.nodes.createWiki.click();
 assert.equal(c.created.length,0);assert.equal(c.opened.at(-1).fileId,'already-created-12345');
});
test('reload can resume an unfinished upload using the original creation ID',async()=>{
 const first=chooser();await selectDisk(first);selectFolder(first);await first.nodes.createWiki.click();
 const c=chooser({storage:first.storage});await c.nodes.createWiki.click();assert.equal(c.nodes.resumeFile.hidden,false);
 c.nodes.resumeFile.files=[diskFile()];await c.nodes.resumeFile.change.call(c.nodes.resumeFile);await c.nodes.createWiki.click();
 assert.equal(c.created[0].requestId,first.created[0].requestId);assert.equal(c.created[0].folderId,first.created[0].folderId);
});
test('invalid, oversized or lossy UTF-8 files cannot begin an upload',async()=>{
 for(const file of [diskFile('not a wiki'),{...diskFile(),size:40000001},{...diskFile(),arrayBuffer:async()=>new Uint8Array([255]).buffer}]){
  const c=chooser();await selectDisk(c,file);assert.equal(c.nodes.createPanel.hidden,true);assert.equal(c.created.length,0);assert.equal(c.nodes.createWiki.disabled,true);
 }
});

test('ordinary local HTML requires a persistent Drive copy for its companion link',async()=>{
 const c=chooser(),html='<html><body><h1>Hej ÆØÅ 🎵</h1><script>document.body.dataset.ready="yes"</script></body></html>';
 await selectDisk(c,diskFile(html));assert.equal(c.nodes.createPanel.hidden,false);assert.equal(c.nodes.createType.textContent,'HTML · visning uden automatisk gemning');assert.equal(c.created.length,0);assert.equal(c.opened.length,0);
 selectFolder(c);await c.nodes.createWiki.click();assert.equal(c.created[0].data,html);
 const source=fs.readFileSync(path.join(__dirname,'../migration/Filvalg.html'),'utf8');
 assert.match(source,/<iframe[^>]+id="htmlFrame"[^>]+sandbox="allow-scripts"/);
 assert.doesNotMatch(source,/<iframe[^>]+sandbox="[^"]*allow-same-origin/);
});
test('start over abandons a pending import without a late ACK reopening it',async()=>{
 const c=chooser();await selectDisk(c);selectFolder(c);await c.nodes.createWiki.click();
 assert.equal(c.nodes.cancelCreate.disabled,false);c.nodes.cancelCreate.click();
 assert.equal(c.nodes.pickerPanel.hidden,false);assert.equal(c.storage.size,0);
 c.creationHandlers[0]({ok:true,fileId:'late-created-file-12345'});assert.equal(c.opened.length,0);
 await selectDisk(c);assert.equal(c.nodes.createWiki.disabled,true);
});
test('choosing another file invalidates an in-flight load and viewer can return to picker',()=>{
 const c=chooser();c.picked({action:'picked',docs:[{id:'first-wiki-12345'}]});c.nodes.chooseAnother.click();
 c.respond({ok:true,kind:'html',encoding:'plain',data:'<html>Late</html>'});assert.equal(c.nodes.pickerPanel.hidden,false);
});

test('Forge builds its preselected wiki and selecting a folder creates it without another click',async()=>{
 const c=chooser({bootstrap:{fileId:'',forge:{editionId:'demo',language:'da-DK'}}});
 assert.equal(c.nodes.createPanel.hidden,false);assert.equal(c.nodes.nameRow.hidden,true);assert.equal(c.nodes.createWiki.hidden,true);
 assert.equal(c.nodes.folderPick.disabled,true);const frame=c.frames[0];assert.match(frame.src,/forge\.xn--mns-ula\.dk\/assembler\/drive-bridge\.html\?v=20261210-3#/);
 const nonce=frame.src.split('#')[1],origin='https://forge.xn--mns-ula.dk';
 const data={type:'forge-drive-html',nonce,html:diskHtml,name:'Min valgte Edition'};
 c.message({source:{},origin,data});c.message({source:frame.contentWindow,origin:'https://evil.example',data});
 assert.equal(c.nodes.folderPick.disabled,true);
 c.message({source:frame.contentWindow,origin,data});assert.equal(c.nodes.folderPick.disabled,false);
 // The folder picker is already open. Its selection is the only user action.
 c.callbacks.at(-1)({action:'picked',docs:[{id:'selected-folder-12345',name:'Mine wikier'}]});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(c.created.length,1);assert.equal(c.created[0].name,'Min valgte Edition');assert.equal(c.created[0].data,diskHtml);
 c.creationHandlers[0]({ok:true,fileId:'forge-created-wiki-12345'});assert.equal(c.opened.at(-1).fileId,'forge-created-wiki-12345');
});
test('starting over abandons Forge preparation and ignores its late build response',()=>{
 const c=chooser({bootstrap:{fileId:'',forge:{editionId:'demo',language:'da-DK'}}}),frame=c.frames[0];
 c.nodes.cancelCreate.click();c.message({source:frame.contentWindow,origin:'https://forge.xn--mns-ula.dk',data:{type:'forge-drive-html',nonce:frame.src.split('#')[1],html:diskHtml,name:'Late'}});
 assert.equal(c.nodes.pickerPanel.hidden,false);assert.equal(c.created.length,0);
});

test('direct app uses Danish only for Danish browser language; every other language falls back to English',()=>{
 for(const language of ['en-US','de-DE','fr','sv-SE','ar','']){
  const c=chooser({language:language||'en'});
  assert.equal(c.nodes.pickerStatus.textContent,'Ready to choose a file.',language);
  c.picked({action:'picked',docs:[{id:'../../invalid'}]});
  assert.equal(c.nodes.pickerStatus.textContent,'Select one HTML file.',language);
 }
 assert.equal(chooser({language:'da'}).nodes.pickerStatus.textContent,'Klar til at vælge filen.');
 assert.equal(chooser({language:'da-DK'}).nodes.pickerStatus.textContent,'Klar til at vælge filen.');
});
test('Forge language overrides the browser without adding another language selector',()=>{
 const english=chooser({language:'da-DK',bootstrap:{fileId:'',forge:{editionId:'demo',language:'en-GB'}}});
 assert.equal(english.nodes.createStatus.textContent,'Building the selected Forge wiki …');
 const danish=chooser({language:'fr-FR',bootstrap:{fileId:'',forge:{editionId:'demo',language:'da-DK'}}});
 assert.equal(danish.nodes.createStatus.textContent,'Bygger den valgte wiki fra Forge …');
});
test('opening a file preserves English across reload in a Danish browser',()=>{
 const c=chooser({language:'da-DK',bootstrap:{fileId:'',language:'en'}});
 c.picked({action:'picked',docs:[{id:'selected-wiki-12345'}]});
 c.respond({ok:true,kind:'html',encoding:'plain',data:'<html>Example</html>'});
 assert.equal(c.history.at(-1).lang,'en');
 const reopened=chooser({language:'da-DK',bootstrap:{fileId:c.history.at(-1).fileId,language:c.history.at(-1).lang}});
 assert.match(reopened.nodes.phase.textContent,/Google Drive/);
 assert.doesNotMatch(reopened.nodes.phase.textContent,/Google Drev/);
});
test('creating a wiki and returning to the chooser preserve the selected language',async()=>{
 const c=chooser({language:'da-DK',bootstrap:{fileId:'',language:'en'}});
 await selectDisk(c);selectFolder(c);await c.nodes.createWiki.click();
 c.creationHandlers[0]({ok:true,fileId:'new-created-wiki-12345'});
 assert.equal(c.history.at(-1).lang,'en');
 const cancelled=chooser({language:'da-DK',bootstrap:{fileId:'',language:'en'}});
 await selectDisk(cancelled);cancelled.nodes.cancelCreate.click();
 assert.equal(cancelled.history.at(-1).choose,'1');assert.equal(cancelled.history.at(-1).lang,'en');
});



test('public URL without protocol or index.html prepares a folder-based copy',async()=>{
 const result={ok:true,encoding:'plain',data:diskHtml,name:'musik',kind:'tiddlywiki',sourceUrl:'https://xn--mns-ula.dk/wiki/musik/',size:Buffer.byteLength(diskHtml)};
 const c=chooser({importResult:result});c.nodes.fileLink.value='måns.dk/wiki/musik';c.nodes.openLink.click();await Promise.resolve();await Promise.resolve();
 assert.equal(c.imports[0].url,'https://xn--mns-ula.dk/wiki/musik');assert.equal(c.nodes.createPanel.hidden,false);
 assert.equal(c.created.length,0);assert.equal(c.nodes.createWiki.disabled,true);assert.match(c.nodes.createSource.textContent,/Fra nettet:/);
 selectFolder(c);await c.nodes.createWiki.click();assert.equal(c.created[0].data,diskHtml);
});
test('late URL import cannot replace a subsequently chosen local file',async()=>{
 const c=chooser();c.nodes.fileLink.value='https://example.com/wiki';c.nodes.openLink.click();
 await selectDisk(c);c.importRespond({encoding:'plain',data:'<html><body>Stale response</body></html>',name:'stale',sourceUrl:'https://example.com/wiki',size:50});
 await Promise.resolve();assert.match(c.nodes.createSource.textContent,/Fra disk:/);
});
test('Drive links and raw IDs remain existing-file opens, never imports',()=>{
 for(const value of ['https://drive.google.com/file/d/existing-wiki-12345/view','https://docs.google.com/document/d/existing-wiki-12345/edit','https://drive.google.com/open?id=existing-wiki-12345','existing-wiki-12345']){
  const c=chooser();c.nodes.fileLink.value=value;c.nodes.openLink.click();assert.equal(c.opened[0].fileId,'existing-wiki-12345');assert.equal(c.imports.length,0);assert.equal(c.created.length,0);
 }
});

test('HTML launcher starts collapsed, toggles, and closes on Escape without losing actions',()=>{
 const c=chooser();
 assert.equal(c.nodes.viewerTools.hidden,true);
 c.nodes.viewerToggle.click();
 assert.equal(c.nodes.viewerTools.hidden,false);
 let restored=false;c.nodes.viewerToggle.focus=()=>{restored=true;};
 c.nodes.viewerDock.keydown({key:'Escape'});
 assert.equal(c.nodes.viewerTools.hidden,true);
 assert.equal(restored,true);
});

const templateId='template-123456789';
const templateUrl='https://drive.google.com/file/d/'+templateId+'/view?usp=sharing';
const testTemplate={ok:true,fileId:templateId,name:'Music',size:9000000,sha:'a'.repeat(64)};
const folderChoice={action:'picked',docs:[{id:'my-folder-123456',name:'My folder'}]};
function templateChooser(options={}){
 return chooser({bootstrap:{importUrl:templateUrl},...options});
}
test('a Drive launch uses the Forge folder flow and only the new ID is opened',()=>{
 const c=templateChooser();
 assert.equal(c.nodes.fileLink.value,templateUrl);
 assert.equal(c.nodes.openLink.textContent,'Gem til Drev');
 assert.equal(c.nodes.linkBox.open,true);
 assert.equal(c.templates.length,1);
 assert.equal(c.created.length+c.opened.length+c.imports.length+c.frames.length,0);
 assert.equal(c.templates[0].fileId,templateId);
 c.templateHandlers[0](testTemplate);
 assert.equal(c.nodes.createName.value,'Kopi af Music');
 assert.equal(c.views.at(-1).id,'folders');
 assert.equal(c.nodes.createWiki.hidden,true);
 assert.equal(c.created.length,0);
 const folder=c.callbacks.at(-1);
 folder(folderChoice);folder(folderChoice);
 assert.equal(c.created.length,1);
 assert.equal(c.created[0].templateId,templateId);
 assert.equal(c.created[0].templateSha,testTemplate.sha);
 assert.equal(c.created[0].folderId,folderChoice.docs[0].id);
 assert.equal(c.created[0].data,undefined);
 assert.equal(c.opened.length,0);
 c.creationHandlers[0]({ok:true,fileId:'my-copy-12345678'});
 assert.deepEqual(c.opened.map(x=>x.fileId),['my-copy-12345678']);
 assert.equal(c.history.at(-1).fileId,'my-copy-12345678');
 assert.equal(c.imports.length+c.frames.length,0);
});
test('grant through file Picker targets only the specified source, then selects the folder',()=>{
 const c=templateChooser({language:'en'});
 assert.equal(c.nodes.openLink.textContent,'Save to Drive');
 c.templateHandlers[0]({ok:false,needsPicker:true});
 assert.equal(c.views[0].fileIds,templateId);
 c.callbacks[0]({action:'picked',docs:[{id:templateId}]});
 assert.equal(c.templates[1].fileId,templateId);
 c.templateHandlers[1](testTemplate);
 assert.equal(c.nodes.createName.value,'Copy of Music');
 assert.equal(c.views.at(-1).id,'folders');
 assert.equal(c.opened.length+c.imports.length,0);
});
test('no source fallback on denial, misleading picker selection, stale input, or cancel',()=>{
 for(const data of [{action:'cancel'},{action:'picked',docs:[{id:'wrong-id-12345'}]},{action:'picked',docs:[{id:templateId},{id:'other'}]}]){
  const c=templateChooser();c.templateHandlers[0]({ok:false,needsPicker:true});
  c.callbacks[0](data);
  assert.equal(c.templates.length,1);
  assert.equal(c.opened.length+c.created.length+c.imports.length,0);
 }
 const c=templateChooser();c.templateHandlers[0]({ok:false,needsPicker:true});
 c.callbacks[0]({action:'picked',docs:[{id:templateId}]});c.templateHandlers[1]({ok:false,needsPicker:true});
 assert.equal(c.views.length,1);assert.equal(c.opened.length+c.created.length,0);
 const d=templateChooser();d.nodes.fileLink.input();d.templateHandlers[0](testTemplate);
 assert.equal(d.views.length,0);
 const e=templateChooser();e.templateHandlers[0](testTemplate);e.nodes.cancelCreate.click();
 e.callbacks.at(-1)(folderChoice);assert.equal(e.created.length,0);assert.equal(e.nodes.fileLink.value,'');
 e.nodes.fileLink.value=templateUrl;e.nodes.openLink.click();assert.equal(e.opened[0].fileId,templateId);
});
test('no source opening when Drive returns a mismatched template or echoes the original ID',()=>{
 const c=templateChooser();c.templateHandlers[0]({...testTemplate,fileId:'wrong-wiki-id'});
 assert.equal(c.views.length+c.created.length+c.opened.length,0);
 const d=templateChooser();d.templateHandlers[0](testTemplate);d.callbacks.at(-1)(folderChoice);
 d.creationHandlers[0]({ok:true,fileId:templateId});
 assert.equal(d.opened.length+d.history.length,0);
});
test('copy retry keeps the original request, source and folder without a local upload',async()=>{
 const c=templateChooser();c.templateHandlers[0](testTemplate);c.callbacks.at(-1)(folderChoice);
 const restored=templateChooser({storage:c.storage});assert.equal(restored.views.length,0);
 assert.equal(restored.nodes.resumeFile.hidden,true);await restored.nodes.createWiki.click();
 assert.equal(restored.created[0].requestId,c.created[0].requestId);
 assert.equal(restored.created[0].templateId,templateId);assert.equal(restored.created[0].templateSha,testTemplate.sha);
 assert.equal(restored.created[0].folderId,folderChoice.docs[0].id);
});
test('same-deployment school links can be templates, other webapps cannot supply the source',()=>{
 const accountSwitchUrl='https://accounts.google.com/AccountChooser?continue='+encodeURIComponent('https://script.google.com/macros/s/test-launch-12345/exec?choose=1');
 for(const [deployment,expected] of [['test-launch-12345',1],['unknown-12345',0]]){
  const importUrl='https://script.google.com/a/macros/example.org/s/'+deployment+'/exec?fileId='+templateId+'&lang=da';
  const c=chooser({bootstrap:{importUrl,accountSwitchUrl}});
  assert.equal(c.templates.length,expected);
  if(expected)assert.equal(c.templates[0].fileId,templateId);
  assert.equal(c.imports.length+c.opened.length+c.created.length,0);
 }
});

test('a public launch link imports by itself, and only the folder choice creates the file',async()=>{
 const result={ok:true,encoding:'plain',data:diskHtml,name:'empty',sourceUrl:'https://example.com/empty.html',size:Buffer.byteLength(diskHtml)};
 const c=chooser({bootstrap:{importUrl:'https://example.com/empty.html'},importResult:result});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(c.imports.length,1);assert.equal(c.imports[0].url,'https://example.com/empty.html');
 assert.equal(c.nodes.createPanel.hidden,false);assert.equal(c.views.at(-1).id,'folders');
 assert.equal(c.created.length+c.opened.length,0);
 c.callbacks.at(-1)({action:'cancel'});assert.equal(c.created.length,0);
 c.callbacks.at(-1)(folderChoice);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(c.created.length,1);assert.equal(c.created[0].data,diskHtml);assert.equal(c.created[0].folderId,folderChoice.docs[0].id);
});
test('a cancelled public launch does not make later imports automatic',async()=>{
 const c=chooser({bootstrap:{importUrl:'https://example.com/empty.html'}});
 c.importRespond({encoding:'plain',data:diskHtml,name:'empty',sourceUrl:'https://example.com/empty.html',size:50});
 await new Promise(resolve=>setImmediate(resolve));
 c.nodes.cancelCreate.click();await selectDisk(c);selectFolder(c);
 assert.equal(c.created.length,0);
});
test('without a launch link nothing is imported on arrival',()=>{
 const c=chooser();assert.equal(c.imports.length+c.templates.length+c.created.length,0);
});
