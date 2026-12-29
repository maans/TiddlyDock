// DOCK_MEDIA=off node tests/media/off-check.cjs <empty TiddlyWiki file>
// The switch: the same release, with the property set, behaves as before the media part.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
assert.equal(process.env.DOCK_MEDIA,'off');
const lab=require('./local-host.cjs')({file:path.resolve(__dirname,'../../build/release/App.js'),owner:'owner@example.org'}),wiki=lab.add({name:'Wiki.html',mimeType:'text/html',data:fs.readFileSync(process.argv[2])});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']}),page=await browser.newPage(),calls=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('localRpc',(m,a)=>{calls.push(m);try{return {value:lab.call(m,a)};}catch(e){return {error:e.message};}});
 await page.addInitScript(()=>{const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):a=>{window.localRpc(k,a).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});window.google={script:{run:make(),host:{origin:location.origin}}};});
 await page.route('**/*',r=>r.request().url().startsWith('https://dock.test/')?r.fulfill({contentType:'text/html; charset=utf-8',body:lab.page({fileId:wiki})}):r.abort());
 await page.goto('https://dock.test/?fileId='+wiki);await page.waitForFunction(()=>window.tiddlyDockState&&window.$tw?.wiki);await page.waitForTimeout(1500);
 assert.equal(await page.locator('.dock-media,#tiddlydock-media-file').count(),0);assert.equal(await page.evaluate(()=>typeof window.tiddlyDockMediaUpload),'undefined');
 await page.evaluate(()=>$tw.wiki.addTiddler({title:'Prøve',text:'x'}));await page.waitForFunction(()=>tiddlyDockState().status==='saved',null,{timeout:60000});assert(lab.data('Wiki.html').includes('Prøve'));
 assert(!calls.some(x=>/^dock(?:Media|Range|Resume)/.test(x)),calls.join());assert.deepEqual(errors,[]);await browser.close();console.log('PASS switched off: opens, edits and autosaves without the media part');
})().catch(e=>{console.error(e);process.exit(1);});
