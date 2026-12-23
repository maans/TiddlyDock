const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {harness,fileId,html,hash}=require('./helpers/drive-harness.cjs');
function app(options={}) {
 const h=harness(options);
 for(const name of ['src/Browser.js','src/App.js','src/Create.js','src/Companion.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),h.context);
 return h;
}
test('generic opening validates requested file and supplies a session-only controller',()=>{
 const h=app(),result=h.context.dockOpenWiki({fileId,plain:true});
 assert.equal(result.ok,true);assert.match(result.data,/__TIDDLYDOCK_CONTEXT__/);assert.doesNotMatch(result.data,/__OLAV_AUTOSAVE_BASE__/);
 assert.match(result.data,/dockSaveSession/);assert.match(result.data,/waitMs/);
 assert.deepEqual(h.calls.map(x=>x.kind),['metadata','content']);assert.equal(h.current(),html);
 const context=JSON.parse(result.data.match(/window.__TIDDLYDOCK_CONTEXT__=(.*?);/)[1]);
 assert.equal(context.waitMs,1000);assert.equal(context.canEdit,true);assert.equal(h.context.dockSessionFile_(context.session),fileId);
});
const jsonStore=records=>'<script class="tiddlywiki-tiddler-store" type="application/json">'+JSON.stringify(records).replace(/</g,'\\u003c')+'</script>';
test('opening carries persistent titles from every JSON store without changing either store',()=>{
 const first=jsonStore([{title:'$:/core',text:'core'},{title:'$:/StoryList',list:''}]);
 const second=jsonStore([{title:'A',text:'first'},{title:'B',text:'second'},{title:'A',text:'later'},{title:'$:/state/example',text:'temporary'}]);
 const source='<!doctype html><html><head></head><body>'+first+second+'</body></html>';
 const h=app({current:source}),result=h.context.dockOpenWiki({fileId,plain:true});
 const context=JSON.parse(result.data.match(/window.__TIDDLYDOCK_CONTEXT__=(.*?);/)[1]);
 assert.deepEqual(context.sourceTiddlerTitles,['$:/core','A','B']);
 assert.ok(result.data.includes(first));assert.ok(result.data.includes(second));
 assert.equal(h.current(),source);assert.equal(h.calls.some(c=>c.kind==='upload'),false);
});
test('a non-string field rejects the whole source before an editable session is issued',()=>{
 for(const bad of [{title:'Stylesheet',tags:['$:/tags/Stylesheet'],text:'body {}'},{title:'Bad',text:4},null]) {
  const source='<html><head></head><body>'+jsonStore([{title:'$:/core',text:'core'}])+jsonStore([{title:'A',text:'keep'},bad])+'</body></html>';
  const h=app({current:source});h.context.dockIssueSession_=()=>{throw Error('Must not issue a session');};
  assert.throws(()=>h.context.dockOpenWiki({fileId,plain:true}),/komplet TiddlyWiki/);
  assert.equal(h.calls.some(c=>c.kind==='upload'),false);assert.equal(h.current(),source);
 }
});
test('source validation ignores inert or non-JSON examples and accepts small valid stores',()=>{
 const h=app(),valid=jsonStore([{title:'A',text:'ok'}]);
 const source='<html><head><style>/* '+jsonStore('invalid')+' */</style></head><body>'+
  '<!-- '+jsonStore('invalid')+' -->'+
  '<template>'+jsonStore('invalid')+'</template><noscript>'+jsonStore('invalid')+'</noscript>'+
  '<script data-example=\'class="tiddlywiki-tiddler-store"\' type="application/json">invalid</script>'+
  '<script class="tiddlywiki-tiddler-store" type="text/plain">not JSON</script>'+valid+'</body></html>';
 assert.deepEqual(Array.from(h.context.dockWikiSourceTitles_(source)),['A']);
 assert.deepEqual(Array.from(h.context.dockWikiSourceTitles_(jsonStore([]))),[]);
 assert.deepEqual(Array.from(h.context.dockWikiSourceTitles_(jsonStore({title:'Only',text:''}))),['Only']);
 assert.equal(h.context.dockWikiSourceTitles_(html),null);
 assert.throws(()=>h.context.dockWikiSourceTitles_('<script class="tiddlywiki-tiddler-store" type="application/json">{</script>'),/komplet TiddlyWiki/);
});
test('session binds two tabs to different files and ignores a substituted save target',()=>{
 const other='second-wiki-file-67890',h=app({files:{[other]:html.replace('xxx','yyy')}});
 const a=h.context.dockIssueSession_(fileId),b=h.context.dockIssueSession_(other);
 assert.notEqual(a,b);assert.equal(h.context.dockSessionFile_(b),other);
 const changed=html.replace('xxx','new');
 h.context.dockSaveSession({session:a,fileId:other,baseSha:hash(html),encoding:'plain',data:changed});
 assert.equal(h.current(fileId),changed);assert.equal(h.current(other),html.replace('xxx','yyy'));
 assert.equal(h.calls.filter(x=>x.kind==='upload')[0].fileId,fileId);
});
test('modified or expired sessions cannot reach Drive',()=>{
 const h=app(),token=h.context.dockIssueSession_(fileId);
 assert.throws(()=>h.context.dockSaveSession({session:token+'x'}),/bekræftes/);
 const data=JSON.parse(Buffer.from(token.split('.')[0],'base64url'));data.expires=1;
 const body=Buffer.from(JSON.stringify(data)).toString('base64url');
 assert.throws(()=>h.context.dockSessionFile_(body+'.'+h.context.dockSign_(body)),/udløbet/);
 assert.equal(h.calls.length,0);
});
test('session belongs to its Google account, not merely the script',()=>{
 const properties={TIDDLYDOCK_SESSION_SECRET:'test-shared-signing-secret'};
 const a=app({properties,email:'first@example.invalid'}),b=app({properties,email:'second@example.invalid'});
 const token=a.context.dockIssueSession_(fileId);
 assert.throws(()=>b.context.dockSessionFile_(token),/anden konto/);assert.equal(b.calls.length,0);
});
test('read-only wiki opens with download mode; server still refuses writes',()=>{
 const h=app({readOnly:true}),result=h.context.dockOpenWiki({fileId,plain:true});
 const c=JSON.parse(result.data.match(/window.__TIDDLYDOCK_CONTEXT__=(.*?);/)[1]);assert.equal(c.canEdit,false);
 assert.throws(()=>h.context.dockSaveSession({session:c.session,baseSha:hash(html),encoding:'plain',data:html.replace('xxx','yyy')}),/skriveadgang/);
 assert.equal(h.calls.some(x=>x.kind==='upload'),false);
});
test('ordinary HTML opens unchanged without a session; unsafe IDs remain rejected',()=>{
 const h=app();assert.throws(()=>h.context.dockOpenWiki({fileId:'../../bad'}),/fil-ID/);assert.equal(h.calls.length,0);
 const bad=app({current:'<!doctype html><html><head></head><body>'+'.'.repeat(2500)+'</body></html>'});
 const result=bad.context.dockOpenWiki({fileId,plain:true});
 assert.equal(result.kind,'html');assert.equal(result.data,bad.current());assert.doesNotMatch(result.data,/__TIDDLYDOCK_CONTEXT__|dockSaveSession/);
});
test('bootstrap uses fileId or Drive open state and safely escapes script delimiters',()=>{
 const h=app();let output;
 h.context.HtmlService={createTemplateFromFile:()=>({evaluate(){output='<script>window.__TIDDLYDOCK_BOOTSTRAP__='+this.bootstrapJson+';</script>';return {addMetaTag(){return this;},setTitle(){return this;},setFaviconUrl(){return this;},setXFrameOptionsMode(){return this;}};}}),
  createHtmlOutput:text=>{output=text;return {addMetaTag(){return this;},setTitle(){return this;},setFaviconUrl(){return this;},setXFrameOptionsMode(){return this;}};},XFrameOptionsMode:{ALLOWALL:1}};
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../migration/Kode.js'),'utf8'),h.context);
 h.context.doGet({parameter:{fileId:'</script><script>bad()'}});assert.equal((output.match(/<script>/g)||[]).length,1);assert.match(output,/\\u003c/);
 h.context.doGet({parameter:{state:JSON.stringify({action:'open',ids:['other-wiki-12345']})}});assert.match(output,/other-wiki-12345/);
 h.context.doGet({parameter:{choose:'1',fileId}});assert.match(output,/"fileId":""/);
 h.context.doGet({parameter:{}});assert.match(output,/"fileId":""/);
 h.context.doGet({parameter:{fileId}});assert.match(output,new RegExp(fileId));
});

test('switch account removes domain and numeric account routing while preserving deployment and intent',()=>{
 const deployment='AKfy-test-deployment-12345',resume='fileId=shared-wiki-12345';
 for(const route of [
  'macros/s/'+deployment+'/exec',
  'macros/u/1/s/'+deployment+'/exec',
  'a/school.example/macros/s/'+deployment+'/exec',
  'a/macros/school.example/s/'+deployment+'/exec'
 ]){
  const h=app();h.context.ScriptApp.getService=()=>({getUrl:()=> 'https://script.google.com/'+route});
  const chooser=new URL(h.context.dockAccountSwitchUrl_(resume));
  assert.equal(chooser.origin,'https://accounts.google.com');
  assert.equal(chooser.searchParams.get('continue'),'https://script.google.com/macros/s/'+deployment+'/exec?'+resume);
  const current=new URL(h.context.dockAccountUrl_());
  assert.equal(current.pathname,'/'+route);assert.equal(current.searchParams.get('authuser'),'user@example.invalid');
 }
 const h=app();h.context.ScriptApp.getService=()=>({getUrl:()=> 'https://script.google.com/a/school.example/macros/s/'+deployment+'/dev'});
 const target=new URL(h.context.dockAccountSwitchUrl_('create=forge&edition=music&lang=en')).searchParams.get('continue');
 assert.equal(target,'https://script.google.com/macros/s/'+deployment+'/dev?create=forge&edition=music&lang=en');
});

test('an inaccessible file asks for Picker rather than manufacturing a session',()=>{
 const h=app(),result=h.context.dockOpenWiki({fileId:'not-authorized-wiki-12345',plain:true});
 assert.equal(result.ok,false);assert.equal(result.needsPicker,true);assert.equal(result.data,undefined);
 assert.deepEqual(h.calls.map(x=>x.kind),['metadata']);
});


test('matching raw Drive SHA opens UTF-8 without materializing content bytes',()=>{
 const h=app();
 h.context.dockReadWikiBlob_=()=>({getDataAsString:()=>html,getBytes:()=>{throw Error('Unexpected byte conversion');}});
 const result=h.context.dockOpenWiki({fileId,plain:true});
 assert.equal(result.ok,true);assert.equal(result.sourceBytes,Buffer.byteLength(html));
});
test('missing or stale metadata SHA hashes response bytes before opening',()=>{
 for(const noPreSha of [true,false]) {
  const h=app({noPreSha});let reads=0;
  const content=noPreSha?html:html.replace('xxx','ÆØÅ🎵');
  h.context.dockReadWikiBlob_=()=>({getDataAsString:()=>content,getBytes:()=>{reads++;return [...Buffer.from(content)];}});
  const result=h.context.dockOpenWiki({fileId,plain:true});
  assert.equal(result.ok,true);assert.equal(reads,1);
  const context=JSON.parse(result.data.match(/window.__TIDDLYDOCK_CONTEXT__=(.*?);/)[1]);
  assert.equal(context.baseSha,hash(content));
 }
});
test('opening rejects a lossy UTF-8 decode instead of silently corrupting bytes',()=>{
 const h=app();
 h.context.dockReadWikiBlob_=()=>({getDataAsString:()=>html.replace('xxx','�'),getBytes:()=>[...Buffer.from(html)]});
 assert.throws(()=>h.context.dockOpenWiki({fileId,plain:true}),/UTF-8/);
 assert.equal(h.calls.some(c=>c.kind==='upload'),false);
});


test('session navigation retains its signed-in account without writing it into tiddlers',()=>{
 const h=app({email:'school@example.invalid'}),result=h.context.dockOpenWiki({fileId,plain:true});
 const context=JSON.parse(result.data.match(/window.__TIDDLYDOCK_CONTEXT__=(.*?);/)[1]);
 assert.equal(context.account,'school@example.invalid');
 assert.equal(context.appUrl,'https://example.invalid/exec?authuser=school%40example.invalid');
 assert.equal(h.current(),html);
});

test('small HTML and misleading wiki mentions stay in HTML viewing mode',()=>{
 for(const source of ['<html><body>Hej ÆØÅ 🎵</body></html>',
  '<!doctype html><html><head></head><body><!-- <script class="tiddlywiki-tiddler-store"></script> --><script>const text=\'<script class="tiddlywiki-tiddler-store">\';</script>tiddlywiki-tiddler-store</body></html>']) {
  const h=app({current:source});h.context.dockIssueSession_=()=>{throw Error('Viewer must not get a session');};
  const result=h.context.dockOpenWiki({fileId,plain:true});assert.equal(result.kind,'html');assert.equal(result.data,source);
 }
});
test('HTML classification recognizes store class tokens and ignores raw style contents',()=>{
 const h=app();
 assert.equal(h.context.dockHtmlKind_('<html><head></head><script class="extra tiddlywiki-tiddler-store" type="application/json">[]</script></html>'),'tiddlywiki');
 assert.equal(h.context.dockHtmlKind_('<html><style>/* <script class="tiddlywiki-tiddler-store"> */</style></html>'),'html');
 assert.throws(()=>h.context.dockCheckHtml_('<html><body>HTML, no wiki</body></html>'),/TiddlyWiki/);
});

test('Forge bootstrap keeps the already selected Edition and does not ask for a file',()=>{
 const h=app();const config=h.context.dockForgeConfig_({create:'forge',edition:'music',lang:'en',url:'https://evil.example'});
 assert.equal(config.editionId,'music');assert.equal(config.language,'en-GB');assert.equal(config.url,undefined);
 assert.equal(h.context.dockForgeConfig_({edition:'music'}),null);
 for(const edition of ['', '../secret', 'https://evil.example'])assert.throws(()=>h.context.dockForgeConfig_({create:'forge',edition}),/Edition/);
});


test('immutable media read uses current Google account and matches exact SHA before returning bytes',()=>{
 const pdf='%PDF-1.7\nSynthetic fixture\n%%EOF',mediaId='test-media-file-123',h=app({current:pdf,mimeType:'application/pdf',files:{[mediaId]:pdf}});
 const token=h.context.dockIssueSession_(fileId);
 const ref={session:token,fileId:mediaId,revision:hash(pdf),mime:'application/pdf',size:Buffer.byteLength(pdf)};
 const r=h.context.dockReadMedia(ref);
 assert.equal(Buffer.from(r.base64,'base64').toString(),pdf);
 assert.equal(r.revision,ref.revision); assert.equal(r.mimeType,ref.mime);
 assert.deepEqual(h.calls.map(x=>x.kind),['metadata','content']);
 assert.ok(h.calls.every(x=>x.fileId===mediaId && x.headers.Authorization==='Bearer test-only-token'));
 for (const patch of [{revision:'a'.repeat(64)},{size:1},{mime:'audio/mpeg'},{session:token+'x'},{fileId:'not-authorized-wiki-12345'},{mime:'text/html'},{size:20000001}]){
  assert.throws(()=>h.context.dockReadMedia({...ref,...patch}));
 }
 assert.equal(h.calls.some(c=>c.kind==='upload'),false);
});
test('media without metadata checksum still verifies downloaded bytes',()=>{
 const pdf='%PDF-1.7\nTest\n%%EOF',mediaId='test-media-file-123',h=app({files:{[mediaId]:pdf},mimeType:'application/pdf',noPreSha:true});
 const request={session:h.context.dockIssueSession_(fileId),fileId:mediaId,revision:hash(pdf),mime:'application/pdf',size:Buffer.byteLength(pdf)};
 assert.equal(h.context.dockReadMedia(request).revision,request.revision);
 assert.throws(()=>h.context.dockReadMedia({...request,revision:'0'.repeat(64)}),/ændret under hentningen/);
});


test('explicit Drive copy works for reader and editor without opening or saving source',()=>{
 for(const args of [{readOnly:true},{}]){
  const h=app(args);
  let sessions=0,remembered=0;
  h.context.dockIssueSession_=()=>{sessions++;throw Error('Must not issue a session for source');};
  h.context.dockRememberFile_=()=>{remembered++;throw Error('Must not remember source as opened');};
  const r=h.context.dockOpenWiki({fileId,plain:true,copy:true});
  assert.equal(r.copyOnly,true);assert.equal(r.fileId,fileId);assert.equal(r.canEdit,!args.readOnly);assert.equal(r.data,html);
  assert.doesNotMatch(r.data,/__TIDDLYDOCK_CONTEXT__/);
  assert.deepEqual(h.calls.map(x=>x.kind),['metadata','content']);
  assert.equal(h.current(),html);assert.equal(sessions,0);assert.equal(remembered,0);
 }
});
test('normal links still open users’ files according to their current permissions',()=>{
 for(const args of [{},{readOnly:true},{readOnly:true,copyRestricted:true},{missingCapabilities:true}]){
  const h=app(args),r=h.context.dockOpenWiki({fileId,plain:true});
  assert.equal(r.copyOnly,false);assert.equal(r.canEdit,!args.readOnly&&!args.missingCapabilities);
  assert.match(r.data,/__TIDDLYDOCK_CONTEXT__/);
  assert.equal(h.calls.some(x=>x.kind==='upload'),false);
 }
});
test('copy restrictions or missing capabilities block an explicit copy before content is read',()=>{
 for(const args of [{copyRestricted:true},{readOnly:true,copyRestricted:true},{missingCapabilities:true}]){
  const h=app(args);
  assert.throws(()=>h.context.dockOpenWiki({fileId,plain:true,copy:true}),/tillader ikke kopiering/);
  assert.deepEqual(h.calls.map(x=>x.kind),['metadata']);
 }
});
