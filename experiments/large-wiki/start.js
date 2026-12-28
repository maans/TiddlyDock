// Start page of the test edition: create a large wiki on Drive and open it again.
const rpc=require('./rpc')(null),large=require('./LargeWikiClient')({rpc,upload:require('../media-upload/DirectDrive').upload,tools:require('wiki-tools'),origin:location.origin});
const FORGE='https://forge.xn--mns-ula.dk/assembler/';
const EDITIONS=[['theseus-ship','Theseus’ skib'],['animus-harbour','AniMus Harbour'],['turn-around','Turn Around'],['twister','Twister']];
const box=document.querySelector('#large'),mb=n=>(n/1e6).toFixed(1).replace('.',',');
const add=(parent,tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;parent.append(e);return e;};
add(box,'style').textContent='body{font:16px/1.5 system-ui;max-width:760px;margin:24px auto;padding:0 16px;color:#123831}button{font:inherit;min-height:44px;background:#15584c;color:#fff;border:0;border-radius:6px;padding:8px 14px;margin:4px 6px 4px 0}button:disabled{opacity:.5}';
add(box,'h2','Store wikier');
add(box,'p','Opret en privat prøve på Drev. Wikien går direkte mellem browseren og Drev.');
const buttons=add(box,'div');
const label=add(box,'label','Eller vælg en TiddlyWiki-fil: '),input=add(label,'input');input.type='file';input.accept='.html,text/html';
const status=add(box,'p');status.setAttribute('role','status');
const list=add(box,'div');
const lock=on=>{for(const b of box.querySelectorAll('button,input'))b.disabled=on;};
// Forge builds the wiki in a frame of its own origin, without access to this page.
function build(editionId){
 return new Promise((ok,no)=>{
  const frame=document.createElement('iframe'),nonce=crypto.randomUUID();frame.hidden=true;frame.setAttribute('sandbox','allow-scripts');
  const end=(f,v)=>{removeEventListener('message',on);clearTimeout(timer);frame.remove();f(v);};
  const on=e=>{if(e.source!==frame.contentWindow||!e.data||e.data.nonce!==nonce)return;if(typeof e.data.html==='string')end(ok,e.data);else end(no,Error('Forge: '+String(e.data.error).slice(0,300)));};
  const timer=setTimeout(()=>end(no,Error('Forge svarede ikke.')),180000);
  addEventListener('message',on);
  frame.srcdoc='<script type="module">const nonce='+JSON.stringify(nonce)+',base='+JSON.stringify(FORGE)+';try{const [a,c]=await Promise.all([import(base+"assemble.mjs"),import(base+"compose.mjs")]);const [choices,core]=await Promise.all([c.loadChoices(base+"compose.mjs"),a.loadOfficialCore(base+"compose.mjs")]);const r=await c.composeWiki({choices,editionId:'+JSON.stringify(editionId)+',language:"da-DK"});parent.postMessage({nonce,html:a.assembleHtml(core.html,r.tiddlers)},"*");}catch(e){parent.postMessage({nonce,error:String(e&&e.message||e)},"*");}<\/script>';
  document.body.append(frame);
 });
}
async function create(name,get){
 lock(true);
 try{
  status.textContent='Henter '+name+' …';const html=await get();
  const size=new Blob([html]).size,began=Date.now();
  status.textContent='Opretter '+name+' ('+mb(size)+' MB) …';
  await large.create({html,name,requestId:crypto.randomUUID(),method:'labLargeCreate',onProgress:(n,all)=>{status.textContent='Sender '+name+': '+Math.floor(100*n/all)+' % af '+mb(all)+' MB';}});
  status.textContent=name+' ligger på Drev ('+mb(size)+' MB på '+Math.round((Date.now()-began)/1000)+' s). Klik på Åbn nedenfor.';
  await refresh();
 }catch(e){status.textContent='Ikke oprettet: '+e.message;}
 lock(false);
}
async function open(file){
 lock(true);const began=Date.now();
 try{
  status.textContent='Åbner '+file.name+' …';
  const html=await large.open(await rpc('labLargeOpen',{fileId:file.id}),{onProgress:(n,all)=>{status.textContent='Henter '+file.name+': '+Math.floor(100*n/all)+' % af '+mb(all)+' MB';}});
  const readMs=Date.now()-began;window.__TIDDLYDOCK_LOAD_TIMINGS__={startedAt:began,bootStartedAt:Date.now(),readMs};
  document.open();document.write(html);document.close();
 }catch(e){status.textContent='Ikke åbnet: '+e.message;lock(false);}
}
async function refresh(){
 const files=await rpc('labLargeList');list.replaceChildren();
 if(files.length)add(list,'h3','Åbn');
 for(const f of files)add(list,'button','Åbn '+f.name).onclick=()=>open(f);
}
for(const [id,name] of EDITIONS)add(buttons,'button','Opret '+name).onclick=()=>create(name+' (stor prøve)',async()=>(await build(id)).html);
input.onchange=()=>{const f=input.files[0];if(f)create(f.name.replace(/\.html?$/i,''),async()=>new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));};
refresh().catch(e=>{status.textContent=e.message;});
