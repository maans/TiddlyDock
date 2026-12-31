// npm run build:release first. The real release and TiddlyWiki in Chrome; no Google.
// node tests/media/browser-check.cjs <dir with test media> <screenshots or ""> <empty TiddlyWiki file> <Forge clone>
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),dir=path.resolve(process.argv[2]),shots=process.argv[3];
const owner=process.env.LAB_OWNER||'owner@example.org';
const lab=require('./local-host.cjs')({file:root+'/build/release/App.js',owner});
const names=fs.readdirSync(dir).sort(),source=n=>fs.readFileSync(path.join(dir,n));
const pick=ext=>names.find(n=>n.endsWith(ext));
const errors=[],done=[];const ok=t=>{done.push(t);console.log('ok',done.length,'-',t);};
(async()=>{
 // An ordinary wiki in a folder, with the wiki's own plugins.
 const plugins=['lightbox','photo-gallery','lightbox-forge','file-uploads-forge'].map(x=>JSON.parse(fs.readFileSync(path.join(process.argv[5],'plugins',x,'dist/plugin.json'),'utf8')));
 const seed=fs.readFileSync(process.argv[4],'utf8').replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,x)=>x+plugins.map(t=>JSON.stringify(t).replace(/</g,'\\u003C')).join(',')+',');
 const folder=lab.add({name:'Min mappe',mimeType:'application/vnd.google-apps.folder',data:Buffer.alloc(0)}),wikiId=lab.add({name:'Media Lab.html',mimeType:'text/html',data:Buffer.from(seed),parents:[folder]});
 // One local HTTPS server plays both the Apps Script page and googleapis.com, so
 // the browser applies its real CORS rules. Every other host ends here as well.
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lab-'));
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
 const host='n-local-0lu-script.googleusercontent.com',url='https://'+host+'/?fileId='+wikiId;
 const server=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(req,res)=>{
  if(req.headers.host==='www.googleapis.com')return lab.browser(req,res);
  if(req.headers.host==='apis.google.com'){res.setHeader('Content-Type','text/javascript');return res.end('');}
  if(req.headers.host!==host||!req.url.startsWith('/?')){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(lab.page(Object.fromEntries(new URL(req.url,'https://x').searchParams)));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1:'+server.address().port]});
 const context=await browser.newContext({viewport:{width:1200,height:850},acceptDownloads:true,ignoreHTTPSErrors:true}),outside=[];
 await context.exposeFunction('localRpc',(method,arg)=>{try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
 let choice=ids=>ids;const offered=[];
 await context.exposeFunction('localChoose',ids=>{offered.push(ids);const l=choice(ids);if(l)lab.picked(l);return l;});
 await context.addInitScript(folder=>{
  const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):
   arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
  class View{setIncludeFolders(){return this;}setSelectFolderEnabled(){return this;}setMode(){return this;}setOwnedByMe(){return this;}setMimeTypes(){this.files=true;return this;}setLabel(){return this;}setParent(id){(window.localParents=window.localParents||[]).push(id);return this;}setEnableDrives(){return this;}setFileIds(ids){this.ids=ids.split(',');return this;}}
  class Builder{constructor(){for(const k of ['enableFeature','setAppId','setDeveloperKey','setOAuthToken','setLocale','setSize','setOrigin','setTitle'])this[k]=()=>this;}
   addView(v){this.files=!!v.files;this.ids=v.ids;return this;}
   setCallback(f){this.f=f;return this;}build(){if(this.ids)return {setVisible:()=>window.localChoose(this.ids).then(l=>this.f(l?{action:'picked',docs:l.map(id=>({id}))}:{action:'cancel'}))};return {setVisible:()=>setTimeout(()=>this.f({action:'picked',docs:this.files?window.localPick:[{id:window.localFolder}]}),0)};}}
  window.google={script:{run:make(),host:{origin:location.origin}},picker:{DocsView:View,PickerBuilder:Builder,ViewId:{},DocsViewMode:{},Action:{PICKED:'picked',CANCEL:'cancel'},Response:{DOCUMENTS:'docs'},Document:{ID:'id',NAME:'name'},Feature:{}}};
  window.gapi={load:(_,o)=>(o.callback||o)()};
 });
 context.on('request',q=>{const u=q.url();if(!u.startsWith('https://'+host+'/')&&!u.startsWith('https://apis.google.com/')&&!/^(?:blob|data):/.test(u)&&!u.startsWith('https://www.googleapis.com/')&&!/^https:\/\/raw\.githubusercontent\.com\/maans\/TiddlyDock\/main\/assets\/tiddlydock-(?:64|256)\.png$/.test(u)&&u!=='https://example.invalid/x.png')outside.push(u);});
 async function open(){
  const page=await context.newPage();
  global.labPage=page;page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.waitForSelector('.dock-media .dock-item',{state:'attached'});
  await page.evaluate(id=>{window.localFolder=id;if($tw.wiki.getTiddlerText('$:/language')!=='$:/languages/da-DK')$tw.wiki.addTiddler(new $tw.Tiddler({title:'$:/language',text:'$:/languages/da-DK'}));},lab.folder());
  return page;
 }
 let page=await open();
 assert.equal(await page.locator('#media-lab').count(),0);
 const toggle=()=>page.locator('#tiddlydock-toolbar button[aria-controls]'),notice=()=>page.locator('.dock-notice'),item=name=>page.locator('.dock-media').getByRole('button',{name});
 const menu=async()=>{if(await toggle().getAttribute('aria-expanded')!=='true')await toggle().click();};
 const exists=(t,ms=300000)=>page.waitForFunction(t=>$tw.wiki.tiddlerExists(t),t,{timeout:ms});
 const upload=async file=>{await menu();const [chooser]=await Promise.all([page.waitForEvent('filechooser'),item('Upload fil').click()]);await chooser.setFiles(file);};
 await menu();await page.locator('.dock-media').getByText('Til Min mappe').waitFor();if(shots)await page.screenshot({path:path.join(shots,'menu.png')});
 lab.cut(Math.floor(Math.max(...names.map(n=>source(n).length))/3));
 for(const name of names){
  await upload(path.join(dir,name));await exists(name);await notice().getByText('ligger nu i Min mappe').waitFor();
  assert.equal(await toggle().getAttribute('aria-expanded'),'false');assert.equal(await page.locator('.tc-tiddler-frame[data-tiddler-title="'+name+'"]').count(),1);
  assert.equal(Buffer.compare(lab.data(name),source(name)),0);
 }
 assert.deepEqual(await page.evaluate(()=>$tw.wiki.filterTiddlers('[has[drive-file-id]!has[modified]]')),[]);
 assert.deepEqual(await page.evaluate(l=>l.map(t=>$tw.wiki.getTiddler(t).fields._canonical_uri),names),names.map(n=>'./'+encodeURIComponent(n)));
 assert.equal(lab.stats.serverChunks,0);assert.equal(lab.stats.directUpload,names.length+1);
 ok(names.length+' files uploaded directly and byte-identical, one resumed after a broken connection');
 const saved=p=>p.waitForFunction(()=>{const s=tiddlyDockState();return s.status==='saved'&&!s.pending&&!s.busy;},null,{timeout:60000});
 await saved(page);
 const html=()=>lab.data('Media Lab.html').toString('utf8');
 for(const n of names){
  assert(!html().includes(source(n).toString('base64').slice(0,400)),'media bytes in wiki');
  assert(html().includes(crypto.createHash('sha256').update(source(n)).digest('hex')));
 }
 assert(!html().includes('blob:http')&&!html().includes('Bearer local')&&!html().includes('upload_id')&&!html().includes('local-only'));
 assert(!html().includes('tiddlydock-media:')&&!html().includes('forge-media-ref'));
 ok('autosave stored ordinary relative addresses and plain fields only');
 await page.close();page=await open();
 // Media is seen where TiddlyWiki shows it; enlarging is the wiki's own lightbox plugin.
 const dlg=page.locator('.tc-lightbox'),frame=t=>page.locator('.tc-tiddler-frame[data-tiddler-title="'+t+'"]'),story=async l=>{await page.evaluate(l=>$tw.wiki.addTiddler({title:'$:/StoryList',list:l}),l);await page.waitForFunction(n=>document.querySelectorAll('.tc-tiddler-frame').length===n,l.length);};
 const body=n=>frame(n).locator('.tc-tiddler-body'),drawn=n=>page.waitForFunction(t=>{const i=document.querySelector('.tc-tiddler-frame[data-tiddler-title="'+t+'"] .tc-tiddler-body img');return i&&i.src.startsWith('blob:')&&i.naturalWidth>0;},n,{timeout:60000});
 const shot=n=>shots?page.screenshot({path:path.join(shots,n+'.png')}):null;
 const png=pick('.png'),wav=pick('.wav'),mp4=(pick('.mp4')||pick('.m4v')),pdf=pick('.pdf');
 const show=async n=>{await story([]);await story([n]);const size=source(n).length;if(!n.endsWith('.png')&&!n.endsWith('.pdf')&&size>12*1048576)await frame(n).getByRole('button',{name:/Hent/}).click();};
 lab.origins.read=false;lab.bump(1);const chunks=lab.stats.directRead;await show(png);await drawn(png);assert.equal(lab.stats.bumps,1);assert.equal(lab.stats.directRead,chunks);lab.origins.read=true;
 ok('direct read blocked by CORS: server path takes over, although Drive bumps the version during the first read');
 await body(png).locator('img').click();await dlg.locator('img').first().waitFor();await page.waitForFunction(()=>{const i=document.querySelector('.tc-lightbox img');return i.src.startsWith('blob:')&&i.naturalWidth>0;});await shot('billede');
 await page.keyboard.press('Escape');await dlg.waitFor({state:'detached'});
 ok('a click opens the image in the wiki\'s own lightbox plugin');
 lab.expire();const direct=lab.stats.directRead;await show(mp4);await body(mp4).locator('video').waitFor({timeout:60000});assert(lab.stats.directRead>direct);
 await body(mp4).locator('video').evaluate(async v=>{if(!(v.duration>0))await new Promise(r=>v.onloadedmetadata=r);v.muted=true;v.currentTime=v.duration/2;await new Promise(r=>v.onseeked=r);});
 assert(await body(mp4).locator('video').evaluate(v=>v.videoWidth>0&&Math.abs(v.currentTime-v.duration/2)<.1));ok('video read directly, with an expired token renewed once; seeks');
 const before=lab.stats.rangeBytes;await show(pdf);await body(pdf).locator('canvas').waitFor();
 await page.waitForFunction(()=>{const c=document.querySelector('.forge-private-media canvas');if(!c||!c.width)return false;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let dark=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>0&&d[i]<200)dark++;return dark>20;},null,{timeout:30000});
 const read=lab.stats.rangeBytes-before;await shot('pdf');console.log('  pdf bytes read',read,'of',source(pdf).length);
 if(source(pdf).length>8*1024*1024)assert(read<source(pdf).length/4);ok('PDF renders from range reads');
 // Plugins such as AudioSuite read a recording through the page, never a file the wiki does not name.
 const got=await page.evaluate(async names=>{const read=f=>tiddlyDockMediaUpload.load(f),out=[];
  for(const n of names){const b=await read($tw.wiki.getTiddler(n).fields),d=await crypto.subtle.digest('SHA-256',await b.arrayBuffer());out.push(b.type+' '+Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join(''));}
  const f={...$tw.wiki.getTiddler(names[0]).fields};for(const x of [{...f,'drive-file-id':'EnHeltAndenFil1'},{...f,_canonical_uri:'./ukendt.wav'}])out.push(await read(x).then(()=>'read',()=>'refused'));return out;},[wav,mp4]);
 assert.deepEqual(got,[...[[wav,'audio/wav'],[mp4,'video/mp4']].map(([n,type])=>type+' '+crypto.createHash('sha256').update(source(n)).digest('hex')),'refused','refused']);
 ok('a plugin can read the wiki\'s own sound and film, and nothing else');
 // In the tiddlers themselves. Files above the limit wait for a click.
 const edits=await page.evaluate(()=>tiddlyDockState().editSeq);
 for(const [n,tag] of [[png,'img'],[wav,'audio'],[mp4,'video']]){
  await show(n);await body(n).locator(tag).waitFor({timeout:60000});
  await page.waitForFunction(([t,tag])=>{const e=document.querySelector('.tc-tiddler-frame[data-tiddler-title="'+t+'"] '+tag);return tag==='img'?e.naturalWidth>0:e.duration>0;},[n,tag]);
  await shot('tiddler-'+tag);
 }
 await story([pdf]);await frame(pdf).locator('canvas').waitFor();
 assert.equal(await page.evaluate(()=>tiddlyDockState().editSeq),edits,'rendering must not look like an edit');
 ok('image, audio, video and PDF show in their own tiddlers without marking the wiki as changed');
 await show(png);await drawn(png);
 const seen=lab.stats.directRead;
 await page.evaluate(n=>$tw.wiki.addTiddler({title:'Side',text:'[img width=120 ['+n+']] {{'+n+'}} [img[https://example.invalid/x.png]]'}),png);
 await story(['Side']);
 await page.waitForFunction(()=>{const l=document.querySelectorAll('.tc-tiddler-frame[data-tiddler-title="Side"] img');return l.length===3&&l[0].naturalWidth>0&&l[0].width===120&&l[1].naturalWidth>0&&l[2].getAttribute('src')==='https://example.invalid/x.png';});
 assert.equal(lab.stats.directRead,seen);
 await page.evaluate(()=>$tw.wiki.addTiddler({title:'Side',text:'tom'}));
 ok('[img[...]] with width and transclusion; reused without a new download; other images untouched');
 const downloads=lab.stats.directRead;lab.deny(true);await story(['Side']);
 for(let n=0;n<2;n++){await show(png);await drawn(png);await body(png).locator('img').click();await dlg.waitFor();await page.waitForFunction(()=>document.querySelector('.tc-lightbox img')?.naturalWidth>0);await page.keyboard.press('Escape');await dlg.waitFor({state:'detached'});}
 assert.equal(lab.stats.directRead,downloads);lab.deny(false);
 ok('an image is shown again at once, also in the lightbox, without fetching or asking');
 const again=async()=>{await page.goto(url);await page.waitForSelector('.dock-media .dock-item',{state:'attached'});await page.evaluate(id=>{window.localFolder=id;},lab.folder());};
 await saved(page);await again();
 const broken=n=>page.waitForFunction(t=>{const i=document.querySelector('.tc-tiddler-frame[data-tiddler-title="'+t+'"] .tc-tiddler-body img');return i&&/kunne ikke læses/.test(i.alt)&&!i.src;},n);
 lab.deny(true);await show(png);await broken(png);await show(wav);await body(wav).getByText('Den private fil kunne ikke læses').waitFor();lab.deny(false);
 ok('revoked access shows an error and no media on a new page');
 const kept=lab.data(png);lab.tamper(png);await show(png);await broken(png);lab.restore(png,kept);
 ok('changed content is refused on both paths');
 // Closing while a large file is still loading must cancel quietly.
 await show(wav);await story(['GettingStarted']);
 const [download]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>$tw.rootWidget.dispatchEvent({type:'tm-save-wiki'}))]);
 const local=fs.readFileSync(await download.path(),'utf8');
 assert(local.includes('tiddlywiki-tiddler-store')&&local.includes('./'+encodeURIComponent(png))&&!local.includes('__TIDDLYDOCK_CONTEXT__='));
 ok('native Save still downloads a clean local HTML file');
 // The point of ordinary addresses: the copy works alone, next to its files, offline.
 {const away=fs.mkdtempSync(path.join(os.tmpdir(),'copy-'));fs.writeFileSync(away+'/Min wiki.html',local);for(const n of [png,wav,mp4])fs.writeFileSync(path.join(away,n),source(n));
  const c=await browser.newContext({offline:true}),q=await c.newPage();q.on('pageerror',e=>errors.push('copy: '+e.message));await q.goto(require('node:url').pathToFileURL(away+'/Min wiki.html').href);await q.waitForFunction(()=>window.$tw?.wiki);
  await q.evaluate(l=>$tw.wiki.addTiddler({title:'$:/StoryList',list:l}),[png,wav,mp4]);await q.waitForFunction(()=>document.querySelector('.tc-tiddler-body img')?.naturalWidth>0&&document.querySelector('.tc-tiddler-body audio')?.duration>0&&document.querySelector('.tc-tiddler-body video')?.duration>0,null,{timeout:60000});
  await q.locator('.tc-tiddler-body img').first().click();await q.locator('.tc-lightbox img').first().waitFor();if(shots)await q.screenshot({path:path.join(shots,'lokal.png')});await c.close();}
 ok('the downloaded wiki shows its files from the same folder, without TiddlyDock and offline');
 await page.setViewportSize({width:390,height:760});await show(wav);await body(wav).locator('audio').waitFor();await menu();const fit=await page.locator('#tiddlydock-toolbar-content').boundingBox();assert(fit.x>=0&&fit.x+fit.width<=390);await shot('menu-mobil');await toggle().click();ok('fits a 390 px wide screen');
 // Files that were on Drive before, chosen in the picker.
 const own={photo:lab.add({name:'Øvelokale.png',mimeType:'image/png',data:source(png)}),tune:lab.add({name:'Band [live].m4a',mimeType:'audio/x-m4a',data:source(wav),shared:true}),
  open:lab.add({name:'Lab åben.png',mimeType:'image/png',data:Buffer.concat([source(png),Buffer.from([1])]),shared:true,permissions:['user','anyone']}),
  other:lab.add({name:'Andens.png',mimeType:'image/png',data:source(png),shared:true,ownedByMe:false}),doc:lab.add({name:'Noter',mimeType:'application/vnd.google-apps.document',data:Buffer.from('x')})};
 const choose=async list=>{await page.evaluate(l=>{window.localPick=l;},list.map(k=>({id:own[k],name:k})));await menu();await item('Tilføj fil fra Drev').click();};
 await choose(['photo','tune','open','other','doc']);
 assert.equal(await page.evaluate(()=>window.localParents.at(-1)),lab.folder());
 await notice().getByText('doc: filtypen kan ikke bruges').waitFor();for(const t of ['Øvelokale.png','Band live .m4a','Lab åben.png','Andens.png'])await exists(t);await notice().getByRole('button',{name:'Luk'}).click();assert.equal(await notice().count(),0);
 const uploadsBefore=lab.files().length;await story(['Øvelokale.png']);await drawn('Øvelokale.png');
 lab.change(own.photo,{name:'Nyt navn.png',parents:['EnAndenMappe1'],shared:true});await story(['GettingStarted']);await story(['Øvelokale.png']);await drawn('Øvelokale.png');
 await choose(['photo']);await notice().getByText('findes allerede i wikien').waitFor();
 await saved(page);lab.change(own.photo,{data:Buffer.concat([source(png),Buffer.from([7])])});await again();await story(['GettingStarted']);await story(['Øvelokale.png']);await broken('Øvelokale.png');
 await choose(['photo']);await drawn('Øvelokale.png');
 assert.equal(lab.files().length,uploadsBefore);await saved(page);assert(html().includes(own.tune)&&html().includes(own.other)&&!html().includes(own.doc));await story(['GettingStarted']);
 ok('existing Drive files are linked without copying; moving is fine, changed content must be chosen again');
 own.film=lab.add({name:'Fra Drev.mp4',mimeType:'video/mp4',data:source(mp4)});own.two=lab.add({name:'Noter to',mimeType:'application/vnd.google-apps.document',data:Buffer.from('x')});
 const beforePick=lab.files().length,viaPlugin=list=>page.evaluate(l=>{window.localPick=l;return tiddlyDockMediaUpload.pickFromDrive();},list.map(k=>({id:own[k],name:k})));
 assert.deepEqual(await viaPlugin(['film']),['Fra Drev.mp4']);assert.equal(await page.evaluate(()=>$tw.wiki.getTiddler('Fra Drev.mp4').fields['drive-file-id']),own.film);assert.equal(await notice().count(),0);
 assert.deepEqual(await viaPlugin(['two']),[]);await notice().getByText('filtypen kan ikke bruges').waitFor();await notice().getByRole('button',{name:'Luk'}).click();assert.equal(lab.files().length,beforePick);
 ok('a plugin can open the same window and gets the titles; nothing is copied');
 // The fallback for uploads: no CORS answer, and Apps Script refusing the header.
 await page.setViewportSize({width:1200,height:850});await page.evaluate(id=>{window.localFolder=id;},lab.folder());
 for(const [title,on,off] of [['Uden CORS',()=>{lab.origins.upload=false;},()=>{lab.origins.upload=true;}],['Uden Origin',()=>lab.refuse(true),()=>lab.refuse(false)]]){
  const before=lab.stats.serverChunks;on();
  await upload({name:title+'.wav',mimeType:'audio/wav',buffer:source(wav)});await exists(title+'.wav',120000);
  assert(lab.stats.serverChunks>before);off();
 }
 const extra=n=>Buffer.concat([source(png),Buffer.from([20,n])]);await upload([{name:'To.png',mimeType:'image/png',buffer:extra(1)},{name:'To.png',mimeType:'image/png',buffer:extra(2)}]);await exists('To.png (2)');await notice().getByText('2 filer ligger nu i').waitFor();
 assert.deepEqual(await page.evaluate(()=>['To.png','To.png (2)'].map(t=>$tw.wiki.getTiddler(t).fields._canonical_uri.replace(/id=[^&]+/,'id='))),['./To.png','https://drive.google.com/thumbnail?id=&sz=w2000']);await story(['To.png (2)']);await drawn('To.png (2)');
 await upload({name:'x.txt',mimeType:'text/plain',buffer:Buffer.from('x')});await notice().getByText('x.txt: filtypen kan ikke bruges').waitFor();
 ok('uploads fall back to server chunks when the direct path is refused');
 // A large file dragged into the wiki goes the same way through Saq's File Uploads.
 const big=crypto.randomBytes(120000).toString('base64'),pngHead=source(png);await page.evaluate(([a,b,c])=>{$tw.wiki.addTiddler({title:'Trukket ind',type:'image/png',text:a});$tw.wiki.addTiddler({title:'Lille',type:'image/png',text:b});$tw.wiki.addTiddler({title:'Font',type:'font/woff',text:c});},[Buffer.concat([pngHead,Buffer.alloc(120000,1)]).toString('base64'),pngHead.toString('base64').slice(0,2000),big]);
 await page.waitForFunction(()=>$tw.wiki.getTiddler('Trukket ind').fields['drive-file-id'],null,{timeout:60000});
 const dragged=await page.evaluate(()=>['Trukket ind','Lille','Font'].map(t=>{const f=$tw.wiki.getTiddler(t).fields;return [f._canonical_uri,f.text.length>0];}));
 assert.deepEqual(dragged,[['./Trukket%20ind.png',false],[undefined,true],[undefined,true]]);assert(lab.data('Trukket ind.png').length>120000);await story(['Trukket ind']);await drawn('Trukket ind');assert.equal((await page.evaluate(()=>$tw.wiki.filterTiddlers('[prefix[$:/temp/alerts/alert]]'))).length,0);
 ok('a large image dragged into the wiki moves to Drive through the File Uploads plugin; small and other files stay');
 await page.evaluate(()=>{for(const t of ['Lille','Font'])$tw.wiki.deleteTiddler(t);});
 // A member of a shared wiki: same wiki, but no file selected yet.
 await saved(page);await page.close();lab.forget();const savesBefore=lab.stats.wikiSaves;
 page=await open();const badge=page.locator('.dock-count');await badge.waitFor();
 const total=await page.evaluate(()=>new Set($tw.wiki.filterTiddlers('[has[drive-file-id]!has[draft.of]]').map(t=>$tw.wiki.getTiddler(t).fields['drive-file-id'])).size);
 assert.equal(await badge.textContent(),String(total));const grant=()=>item(/skal vælges/);
 await story([png]);const inline=frame(png).getByRole('button',{name:'Vælg filen'});await inline.waitFor();await shot('adgang-lukket');
 await menu();await page.getByText(total+' filer skal vælges').waitFor();await shot('adgang');
 choice=()=>null;await grant().click();await page.waitForTimeout(200);assert.equal(await badge.textContent(),String(total));
 const pngId=lab.id(png),wavId=lab.id(wav);
 choice=ids=>ids.filter(x=>x!==wavId);await inline.click();
 await notice().getByText(wav+' blev ikke valgt').waitFor();assert.equal(await badge.textContent(),'1');assert.equal(offered.at(-1).length,total);assert(offered.at(-1).includes(pngId));
 await drawn(png);await shot('adgang-rest');
 choice=ids=>ids;await menu();await grant().click();await badge.waitFor({state:'detached'});assert.deepEqual(offered.at(-1),[wavId]);
 // A file added later by somebody else: only that one is asked for.
 const late=lab.add({name:'Ny node.png',mimeType:'image/png',data:Buffer.concat([source(png),Buffer.from([9])]),shared:true}),lateBytes=Buffer.concat([source(png),Buffer.from([9])]);
 assert.equal(await page.evaluate(()=>tiddlyDockState().editSeq),0,'asking for access must not look like an edit');assert.equal(lab.stats.wikiSaves,savesBefore);
 await page.evaluate(([id,size,revision])=>{$tw.wiki.addTiddler({title:'Ny node',type:'image/png',text:'',_canonical_uri:'https://drive.google.com/thumbnail?id='+id+'&sz=w2000','drive-file-id':id,'drive-file-size':String(size),'drive-file-sha256':revision});},[late,lateBytes.length,crypto.createHash('sha256').update(lateBytes).digest('hex')]);
 await badge.waitFor();lab.change(late,{data:source(png)});await menu();await grant().click();await notice().getByText('Ny node er ændret på Drev').waitFor();
 lab.change(late,{data:lateBytes});await menu();await grant().click();await badge.waitFor({state:'detached'});assert.deepEqual(offered.at(-1),[late]);
 await story(['Ny node']);await drawn('Ny node');
 ok('a member sees a number on the TiddlyDock button and one menu item, or opens access from the tiddler');
 // The token must not be reachable as page state.
 assert.equal(await page.evaluate(()=>{const seen=[];for(const k of Object.getOwnPropertyNames(window)){try{const v=window[k];if(typeof v==='string'&&v.includes('local-only')||v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&JSON.stringify(v).includes('local-only'))seen.push(k);}catch(_){}}return seen.concat(JSON.stringify([{...localStorage},{...sessionStorage}]).includes('local-only')?['storage']:[]).join();}),'');
 ok('no token in window, storage or wiki');
 assert.equal(lab.stats.wholeMediaReads,0);assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
 ok('no whole-file server reads, outside requests or page errors');
 await browser.close();server.close();console.log('PASS',done.length);
})().catch(async e=>{console.error(e.message,errors);if(global.labPage&&shots)await global.labPage.screenshot({path:path.join(shots,'fejl.png')}).catch(()=>{});if(global.labPage)console.error(await global.labPage.evaluate(()=>document.querySelector('.tc-story-river')?.innerText.slice(0,1500)).catch(String));process.exit(1);});
