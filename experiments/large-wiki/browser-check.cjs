// node experiments/large-wiki/browser-check.cjs <forge clone> [edition id] [screenshot dir]
// The real built start page and wiki in Chrome against the local Drive stand-in.
// Forge is served from the clone at its real address. Nothing leaves the machine.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),forge=path.resolve(process.argv[2]),edition=process.argv[3]||'twister',shots=process.argv[4];
const LABEL={'theseus-ship':'Theseus’ skib','animus-harbour':'AniMus Harbour','turn-around':'Turn Around',twister:'Twister'}[edition];
const lab=require('../media-lab/local-host.cjs')({file:root+'/build/media-lab/Lab.js',owner:process.env.LAB_OWNER||'owner@example.org'});
const errors=[],outside=[],rpcSizes=[];let done=0;const ok=t=>console.log('ok',++done,'-',t);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'large-'));
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
 const host='n-local-0lu-script.googleusercontent.com',forgeHost='forge.xn--mns-ula.dk',types={'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.html':'text/html'};
 const server=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(req,res)=>{
  if(req.headers.host==='www.googleapis.com')return lab.browser(req,res);
  if(req.headers.host===forgeHost){
   const file=path.join(forge,decodeURIComponent(new URL(req.url,'https://x').pathname));
   if(!file.startsWith(forge+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404,{'Access-Control-Allow-Origin':'*'});return res.end();}
   res.writeHead(200,{'Access-Control-Allow-Origin':'*','Content-Type':types[path.extname(file)]||'text/plain'});return res.end(fs.readFileSync(file));
  }
  if(req.headers.host!==host||req.url!=='/'){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(lab.page());
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1:'+server.address().port]});
 const context=await browser.newContext({viewport:{width:1200,height:850},acceptDownloads:true,ignoreHTTPSErrors:true});
 await context.exposeFunction('localRpc',(method,arg)=>{rpcSizes.push([method,JSON.stringify(arg||null).length]);try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
 await context.addInitScript(()=>{
  const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
  window.google={script:{run:make(),host:{origin:location.origin}}};
 });
 context.on('request',q=>{const u=q.url();if(/^https?:/.test(u)&&![host,forgeHost,'www.googleapis.com','raw.githubusercontent.com'].includes(new URL(u).host))outside.push(u.slice(0,120));});
 const visit=async()=>{const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('https://'+host+'/');await p.locator('#large h2').waitFor();return p;};
 lab.call('labOpen'); // the private test folder
 let page=await visit();
 lab.cut(2_000_000);
 await page.getByRole('button',{name:'Opret '+LABEL}).click();
 await page.getByText('ligger på Drev').waitFor({timeout:300000});if(shots)await page.screenshot({path:path.join(shots,'start.png')});
 const [file]=lab.call('labLargeList'),drive=()=>lab.byId(file.id),first=drive().data;
 console.log('  size',first.length,await page.locator('[role=status]').last().textContent());
 assert(first.includes('tiddlywiki-tiddler-store'));assert.equal(drive().appProperties.sourceSha256,sha(first));
 assert.equal(lab.stats.cuts,1);
 ok(LABEL+' built by Forge and created on Drive, resumed after a broken connection');
 const open=async(p=page)=>{await p.getByRole('button',{name:'Åbn '+LABEL}).click();await p.waitForFunction(()=>window.tiddlyDockState,null,{timeout:300000});};
 const began=Date.now();await open();console.log('  opened in',Date.now()-began,'ms');
 const state=(p=page)=>p.evaluate(()=>tiddlyDockState());
 assert.equal((await state()).status,'idle');assert.equal(await page.evaluate(()=>typeof window.__DOCK_LARGE_SAVE__),'undefined');
 await page.waitForTimeout(6500);assert.equal((await state()).editSeq,0);assert.equal(lab.stats.wikiSaves-1,0);
 ok('opens with autosave ready and does not save by itself');
 const edit=(text,p=page)=>p.evaluate(t=>$tw.wiki.addTiddler({title:'Prøve',text:t}),text),saved=(p=page)=>p.waitForFunction(()=>{const s=tiddlyDockState();return s.status==='saved'&&!s.pending&&!s.busy;},null,{timeout:300000});
 await edit('Første ændring æøå 🎵');await saved();
 const second=drive().data;assert(second.includes('Første ændring æøå 🎵'));assert(!second.includes('__TIDDLYDOCK_CONTEXT__=')&&!second.includes('local-only')&&!second.includes('upload_id='));
 console.log('  save',JSON.stringify(await page.evaluate(()=>JSON.parse(document.querySelector('#tiddlydock-save-status').dataset.tiddlydockTimings))));
 ok('autosave goes straight to Drive and leaves no session data in the wiki');
 lab.lose();await edit('Anden ændring');await saved();assert(drive().data.includes('Anden ændring'));
 ok('a lost answer after the last piece is recognised as saved');
 lab.origins.upload=false;await edit('Uden forbindelse');await page.waitForFunction(()=>tiddlyDockState().status==='error',null,{timeout:300000});assert(!drive().data.includes('Uden forbindelse'));
 lab.origins.upload=true;await saved();assert(drive().data.includes('Uden forbindelse'));
 ok('a refused transfer is shown as an error, and the change is saved when it works again');
 await edit('Anden ændring');await saved();
 // Two tabs: the later one must not overwrite.
 const other=await visit();await open(other);assert.equal(await other.evaluate(()=>$tw.wiki.getTiddlerText('Prøve')),'Anden ændring');
 await edit('Fra fane 1');await saved();const kept=sha(drive().data);
 await edit('Fra fane 2',other);await other.waitForFunction(()=>tiddlyDockState().blocked,null,{timeout:60000});
 assert.equal(sha(drive().data),kept);assert.match(await other.locator('#tiddlydock-save-status').textContent(),/konflikt|conflict/i);await other.close();
 ok('a second tab with an older version gets a conflict and overwrites nothing');
 // A change on Drive while the bytes are on their way.
 lab.beforeCommit(()=>{const f=drive();f.data=Buffer.concat([f.data,Buffer.from('<!-- fra en anden -->')]);f.version++;});
 await edit('For sent');await page.waitForFunction(()=>tiddlyDockState().blocked,null,{timeout:120000});
 assert(drive().data.toString('utf8').endsWith('<!-- fra en anden -->')&&!drive().data.includes('For sent'));
 ok('a change on Drive during the transfer is found before the last piece is sent');
 const [download]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>$tw.rootWidget.dispatchEvent({type:'tm-save-wiki'}))]);
 const local=fs.readFileSync(await download.path());assert(local.includes('For sent')&&!local.includes('__TIDDLYDOCK_CONTEXT__='));
 ok('native Save still downloads the wiki, also after a conflict');
 await page.close();page=await visit();const damaged=drive();const good=damaged.data;
 lab.beforeRead(()=>{damaged.data=Buffer.from(good);damaged.data[1000]^=1;});
 await page.getByRole('button',{name:'Åbn '+LABEL}).click();await page.getByText('Ikke åbnet: Wikien blev ændret').waitFor();damaged.data=good;
 ok('a file that changes while it is read is not opened');
 const biggest=Math.max(...rpcSizes.map(x=>x[1]));console.log('  largest server call',biggest,'characters');assert(biggest<400000);
 assert.equal([...lab.properties().keys()].filter(k=>k.startsWith('dock.large.create.')).length,0);
 assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
 ok('server calls stay small; no outside requests or page errors');
 await browser.close();server.close();console.log('PASS',done);
})().catch(e=>{console.error(e.stack,errors,outside);process.exit(1);});
