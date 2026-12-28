// node experiments/media-lab/browser-check.cjs <dir with test media> [screenshot dir]
// Real built server + real TiddlyWiki in Chrome against local-host.cjs (no Google).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),dir=path.resolve(process.argv[2]),shots=process.argv[3];
const owner=process.env.LAB_OWNER||'owner@example.org';
const lab=require('./local-host.cjs')({file:root+'/build/media-lab/Lab.js',owner});
const names=fs.readdirSync(dir).sort(),source=n=>fs.readFileSync(path.join(dir,n));
const pick=ext=>names.find(n=>n.endsWith(ext));
const errors=[],done=[];const ok=t=>{done.push(t);console.log('ok',done.length,'-',t);};
(async()=>{
 lab.as('someone@example.org');assert.throws(()=>lab.call('labOpen'),/Owner only/);lab.as();
 ok('another account cannot open the lab');
 const server=http.createServer((_,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(lab.call('labOpen'));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({viewport:{width:1200,height:850},acceptDownloads:true}),outside=[];
 await context.exposeFunction('localRpc',(method,arg)=>{try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
 await context.addInitScript(folder=>{
  const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):
   arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
  class View{setIncludeFolders(){return this;}setSelectFolderEnabled(){return this;}setMode(){return this;}}
  class Builder{constructor(){for(const k of ['addView','setAppId','setDeveloperKey','setOAuthToken','setOrigin','setTitle'])this[k]=()=>this;}
   setCallback(f){this.f=f;return this;}build(){return {setVisible:()=>setTimeout(()=>this.f({action:'picked',docs:[{id:window.localFolder}]}),0)};}}
  window.google={script:{run:make(),host:{origin:location.origin}},picker:{DocsView:View,PickerBuilder:Builder,ViewId:{},DocsViewMode:{},Action:{PICKED:'picked',CANCEL:'cancel'},Response:{DOCUMENTS:'docs'},Document:{ID:'id'}}};
  window.gapi={load:(_,o)=>(o.callback||o)()};
 });
 await context.route('**/*',route=>{const u=route.request().url();if(u.startsWith(url)||/^(?:blob|data):/.test(u))return route.continue();if(u!=='https://raw.githubusercontent.com/maans/TiddlyDock/main/assets/tiddlydock-64.png')outside.push(u);return route.abort();});
 async function open(){
  const page=await context.newPage();
  global.labPage=page;page.on('console',m=>{if(m.type()==='warning'&&/Waveform/.test(m.text()))errors.push(m.text());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.waitForSelector('#media-lab');
  await page.evaluate(id=>{window.localFolder=id;$tw.wiki.addTiddler(new $tw.Tiddler({title:'$:/language',text:'$:/languages/da-DK'}));},lab.folder());
  return page;
 }
 let page=await open();
 const panel=page.locator('#media-lab'),box=page.locator('.forge-lightbox');
 await panel.getByRole('button',{name:'Vælg privat testmappe'}).click();
 await panel.getByText('Testmappen er klar').waitFor();
 for(const name of names){
  await panel.locator('input[type=file]').setInputFiles(path.join(dir,name));
  await panel.getByRole('button',{name:'Upload og tilføj'}).click();
  await panel.getByRole('button',{name:'Vis '+name}).waitFor({timeout:300000});
  assert.equal(Buffer.compare(lab.data(name),source(name)),0);
 }
 assert.deepEqual(await page.evaluate(()=>$tw.wiki.filterTiddlers('[has[forge-media-ref]!has[modified]]')),[]);
 ok(names.length+' files uploaded through the native file input, byte-identical');
 const saved=p=>p.waitForFunction(()=>{const s=tiddlyDockState();return s.status==='saved'&&!s.pending&&!s.busy;},null,{timeout:60000});
 await saved(page);
 const html=()=>lab.data('Media Lab.html').toString('utf8');
 for(const n of names){
  assert(!html().includes(source(n).toString('base64').slice(0,400)),'media bytes in wiki');
  assert(html().includes(crypto.createHash('sha256').update(source(n)).digest('hex')));
 }
 assert(!html().includes('blob:http')&&!html().includes('upload_id')&&!html().includes('local-only'));
 ok('autosave stored references only');
 await page.close();page=await open();
 const p2=page.locator('#media-lab'),dlg=page.locator('.forge-lightbox');
 const show=n=>p2.getByRole('button',{name:'Vis '+n,exact:true}).click();
 const close=async()=>{await dlg.getByRole('button',{name:'Luk'}).click();await dlg.waitFor({state:'detached'});};
 const shot=n=>shots?page.screenshot({path:path.join(shots,n+'.png')}):null;
 const png=pick('.png'),wav=pick('.wav'),mp4=(pick('.mp4')||pick('.m4v')),pdf=pick('.pdf');
 lab.bump(1);await show(png);await dlg.locator('img').waitFor();
 assert(await dlg.locator('img').evaluate(i=>i.naturalWidth>0));assert.equal(lab.stats.bumps,1);
 ok('image opens after reload although Drive bumps the version during the first read');
 await dlg.getByRole('button',{name:'Fuld størrelse'}).click();
 assert(await dlg.locator('img').evaluate(i=>i.clientWidth===i.naturalWidth));await shot('billede');
 await dlg.getByRole('button',{name:'Tilpas til skærm'}).click();
 const at=names.indexOf(png);
 await page.keyboard.press(at<names.length-1?'ArrowRight':'ArrowLeft');
 await dlg.getByText((at<names.length-1?at+2:at)+' / '+names.length).waitFor();
 await page.keyboard.press('Escape');await dlg.waitFor({state:'detached'});
 assert(await page.evaluate(()=>document.activeElement.textContent.startsWith('Vis ')));
 ok('lightbox: full size, arrow keys, Escape and focus return');
 await show(wav);await dlg.locator('.forge-media-waveform').waitFor();
 const audio=dlg.locator('audio');
 await dlg.locator('.forge-media-waveform').click({position:{x:Math.floor((await dlg.locator('.forge-media-waveform').boundingBox()).width/2),y:40}});
 assert(await audio.evaluate(a=>Math.abs(a.currentTime/a.duration-.5)<.02));
 await audio.evaluate(a=>a.play());await page.waitForFunction(()=>{const a=document.querySelector('.forge-lightbox audio');return a.currentTime>a.duration*.55;});
 ok('audio plays and the waveform seeks');
 await dlg.getByRole('button',{name:'Redigér udsnit i AudioSuite'}).click();
 const canvas=dlg.locator('.AudioSuite-waveform-editor__canvas');await canvas.waitFor();
 assert(await audio.evaluate(a=>a.paused));
 await page.waitForFunction(()=>{const c=document.querySelector('.AudioSuite-waveform-editor__canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=4)s.add(d[i]+','+d[i+1]+','+d[i+2]);return s.size>3;});
 await page.waitForTimeout(400);
 const b=await canvas.boundingBox();
 await page.mouse.move(b.x+b.width-3,b.y+b.height*.7);await page.mouse.down();await page.mouse.move(b.x+b.width*.613,b.y+b.height*.7,{steps:8});await page.mouse.up();
 const region=wav+' – udsnit';
 await page.waitForFunction(t=>$tw.wiki.getTiddler(t),region);
 await page.waitForTimeout(500);
 const f=await page.evaluate(t=>({...$tw.wiki.getTiddler(t).fields}),region);
 console.log('  region',f['start-seconds'],f['end-seconds'],f['end-timecode']);
 assert(Number(f['end-seconds'])>0&&!Number.isInteger(Number(f['end-seconds'])));assert.equal(f['audio-source-title'],wav);
 assert(!JSON.stringify(f).includes('blob:'));
 assert(await dlg.getByRole('button',{name:/Transcribe/}).isDisabled());
 await canvas.focus();await page.keyboard.press('t');
 await dlg.getByText('Transskription er slået fra').waitFor();await shot('audiosuite');
 assert.equal(await page.evaluate(()=>$tw.wiki.filterTiddlers('[all[tiddlers+shadows]prefix[$:/plugins/NoteStreams/]]').length),0);
 ok('AudioSuite editor edits a region with millisecond times; transcription blocked');
 await close();await saved(page);assert(html().includes(region));
 await show(wav);await dlg.locator('audio').waitFor();await dlg.getByRole('button',{name:'Redigér udsnit i AudioSuite'}).click();
 assert((await dlg.locator('.AudioSuite-waveform-editor').count())===1);await close();
 ok('region autosaved and reopened');
 await show(mp4);await dlg.locator('video').waitFor();
 await dlg.locator('video').evaluate(async v=>{v.muted=true;v.currentTime=v.duration/2;await new Promise(r=>v.onseeked=r);});
 assert(await dlg.locator('video').evaluate(v=>v.videoWidth>0&&Math.abs(v.currentTime-v.duration/2)<.1));
 await shot('video');await close();ok('video plays metadata and seeks');
 const before=lab.stats.rangeBytes;await show(pdf);await dlg.locator('canvas').waitFor();
 await page.waitForFunction(()=>{const c=document.querySelector('.forge-lightbox canvas');if(!c||!c.width)return false;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let dark=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>0&&d[i]<200)dark++;return dark>20;},null,{timeout:30000});
 const read=lab.stats.rangeBytes-before;await shot('pdf');await close();
 console.log('  pdf bytes read',read,'of',source(pdf).length);
 if(source(pdf).length>8*1024*1024)assert(read<source(pdf).length/4);ok('PDF renders from range reads');
 lab.deny(true);await show(png);await dlg.getByText('Den private fil kunne ikke læses').waitFor();assert.equal(await dlg.locator('img').count(),0);await close();lab.deny(false);
 ok('revoked access shows an error and no image');
 // Closing while a large file is still loading must cancel quietly.
 await show(wav);await dlg.getByRole('button',{name:'Luk'}).click();await dlg.waitFor({state:'detached'});
 const [download]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>$tw.rootWidget.dispatchEvent({type:'tm-save-wiki'}))]);
 const local=fs.readFileSync(await download.path(),'utf8');
 assert(local.includes('tiddlywiki-tiddler-store')&&local.includes(region)&&!local.includes('__TIDDLYDOCK_CONTEXT__='));
 ok('native Save still downloads a clean local HTML file');
 await page.setViewportSize({width:390,height:760});await show(wav);await dlg.locator('.forge-media-waveform').waitFor();
 await dlg.getByRole('button',{name:'Redigér udsnit i AudioSuite'}).click();
 assert(await dlg.evaluate(d=>d.getBoundingClientRect().right<=innerWidth&&d.scrollWidth<=d.clientWidth+1),'dialog overflows on phone width');
 await shot('mobil');await close();ok('fits a 390 px wide screen');
 assert.equal(lab.stats.wholeMediaReads,0);assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
 ok('no whole-file server reads, outside requests or page errors');
 await browser.close();server.close();console.log('PASS',done.length);
})().catch(async e=>{console.error(e.message,errors);if(global.labPage&&shots)await global.labPage.screenshot({path:path.join(shots,'fejl.png')}).catch(()=>{});if(global.labPage)console.error(await global.labPage.evaluate(()=>document.querySelector('.forge-lightbox')?.outerHTML.slice(-1500)).catch(String));process.exit(1);});
