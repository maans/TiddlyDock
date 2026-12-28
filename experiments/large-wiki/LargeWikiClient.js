/* Browser part for large wikis: read from Drive, prepare, create and save. Runs
 * in the host page. `tools` holds TiddlyDock's own HTML checks, unchanged. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.createDockLargeWikiPrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,function create(opts){
 'use strict';
 const {rpc,upload,tools,origin,fetch=globalThis.fetch.bind(globalThis),crypto=globalThis.crypto,wait=ms=>new Promise(r=>setTimeout(r,ms))}=opts;
 async function hash(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');}
 function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));return btoa(s);}
 async function transfer(start,bytes,onProgress){
  if(start.result)return start.result;
  const {operation,fileId,uri,tail}=start,blob=new Blob([bytes]),id={operation,fileId};
  const probe=async()=>{
   for(let n=0;;n++){
    const s=await rpc('dockLargeProbePrototype',id);
    if(!s.retryable)return s;
    if(n>=4)throw Error('Google Drev svarede ikke.');
    await wait(1000*2**n);
   }
  };
  for(let n=0;;n++){
   const state=tail?await upload({blob,until:tail,session:async()=>uri,probe,onProgress}):{offset:0};
   if(!state.complete&&state.offset!==tail)throw Error('Overførslen til Drev blev afbrudt.');
   const done=await rpc('dockLargeCommitPrototype',{...id,base64:base64(bytes.subarray(tail))});
   if(done.result){onProgress(blob.size,blob.size);return done.result;}
   if(n>=2)throw Error('Overførslen til Drev blev afbrudt.');
  }
 }
 function encode(html){tools.check(html);return new TextEncoder().encode(html);}
 return Object.freeze({
  async create({html,name,requestId,method,onProgress=()=>{}}){
   const bytes=encode(html);
   return transfer(await rpc(method,{requestId,name,size:bytes.length,sha:await hash(bytes),origin}),bytes,onProgress);
  },
  async save({html,baseSha,onProgress=()=>{}}){
   const bytes=encode(html);
   return transfer(await rpc('dockLargeSavePrototype',{baseSha,size:bytes.length,sha:await hash(bytes),origin}),bytes,onProgress);
  },
  // Returns the page to show. The token stays in this call.
  async open(info,{onProgress=()=>{}}={}){
   const {fileId,size,sha,token,script,context}=info;
   const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fileId)+'?alt=media&supportsAllDrives=true',{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
   if(!r.ok)throw Error('Drev gav ikke adgang til wikien (HTTP '+r.status+').');
   const bytes=new Uint8Array(size),reader=r.body.getReader();let at=0;
   for(;;){
    const {done,value}=await reader.read();if(done)break;
    if(at+value.length>size){await reader.cancel();at=-1;break;}
    bytes.set(value,at);at+=value.length;onProgress(at,size);
   }
   if(at!==size||await hash(bytes)!==sha)throw Error('Wikien blev ændret på Drev, mens den blev hentet. Prøv igen.');
   let html;try{html=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch(_){throw Error('HTML-filen er ikke gyldig UTF-8. Hent og konvertér en kopi før redigering.');}
   tools.check(html);
   const full={...context,sourceTiddlerTitles:tools.titles(html)};
   const injected='<script>window.__TIDDLYDOCK_CONTEXT__='+JSON.stringify(full).replace(/</g,'\\u003c')+';'+script.replace(/<\/script/gi,'<\\/script')+'<\/script>';
   return html.replace(/<\/head\s*>/i,()=>injected+'</head>');
  }
 });
});
