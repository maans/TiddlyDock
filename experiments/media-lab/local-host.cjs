// Local stand-in for Apps Script and Drive around the real, built Lab.js.
// Multiple in-memory files; no network, no credentials. Test use only.
const vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const signed=b=>Array.from(new Int8Array(b.buffer,b.byteOffset,b.length));
const blob=v=>{const b=Buffer.from(v);return {raw:b,getBytes:()=>signed(b),getDataAsString:()=>b.toString('utf8')};};
module.exports=function create({file,owner}){
 const files=new Map(),uploads=new Map(),props={user:new Map(),script:new Map([
  ['TIDDLYDOCK_GCP_PROJECT_NUMBER','123456'],['TIDDLYDOCK_PICKER_API_KEY','AIza'+'x'.repeat(35)]])};
 const stats={rangeBytes:0,wholeMediaReads:0,wikiSaves:0,bumps:0};
 let bumpAfterRange=0,denied=false,next=0,account=owner;
 const newId=()=>'LocalFile'+String(++next).padStart(8,'0');
 const store=p=>{const v=props[p];return {getProperty:k=>v.get(k)??null,setProperty:(k,x)=>{v.set(k,String(x));}};};
 const lock={tryLock:()=>true,releaseLock(){}};
 function meta(id,f){
  const folder=f.mimeType==='application/vnd.google-apps.folder';
  return {id,name:f.name,mimeType:f.mimeType,parents:f.parents,trashed:false,shared:false,version:String(f.version),
   ...(folder?{}:{size:String(f.data.length),sha256Checksum:sha(f.data)}),
   capabilities:{canEdit:true,canModifyContent:true,canAddChildren:folder,canDownload:!folder}};
 }
 function fetch(url,opts={}){
  if(opts.headers.Authorization!=='Bearer local-only')throw Error('Missing authorization');
  const res=(code,body='',headers={})=>({getResponseCode:()=>code,getAllHeaders:()=>headers,getBlob:()=>blob(body),getContentText:()=>Buffer.from(body).toString('utf8')});
  const json=(code,v,h)=>res(code,JSON.stringify(v),h),u=new URL(url),method=opts.method||'get';
  if(u.origin!=='https://www.googleapis.com')throw Error('Unexpected host');
  if(u.pathname.endsWith('/files/generateIds'))return json(200,{ids:[newId()]});
  if(u.pathname==='/upload/drive/v3/files'){
   const key=u.searchParams.get('upload_id');
   if(!key){
    const session=crypto.randomUUID();uploads.set(session,{...JSON.parse(opts.payload),size:Number(opts.headers['X-Upload-Content-Length']),got:Buffer.alloc(0)});
    // Parameter order and extra routing field as Google may return them.
    return res(200,'',{Location:'https://www.googleapis.com/upload/drive/v3/files?upload_id='+session+'&upload_protocol=resumable&uploadType=resumable'});
   }
   const up=uploads.get(key),range=opts.headers['Content-Range'];
   const pending=()=>res(308,'',up.got.length?{Range:'bytes=0-'+(up.got.length-1)}:{});
   if(range.startsWith('bytes */'))return pending();
   const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(range),data=Buffer.from(opts.payload);
   if(Number(m[1])!==up.got.length||data.length!==m[2]-m[1]+1||Number(m[3])!==up.size)return res(400);
   up.got=Buffer.concat([up.got,data]);
   if(up.got.length<up.size)return pending();
   files.set(up.id,{name:up.name,mimeType:up.mimeType,parents:up.parents,data:up.got,version:1});
   return json(200,meta(up.id,files.get(up.id)));
  }
  if(u.pathname==='/drive/v3/files'&&method==='post'){
   const d=JSON.parse(opts.payload),id=newId();
   files.set(id,{name:d.name,mimeType:d.mimeType,parents:d.parents||['LocalRoot0000'],data:Buffer.alloc(0),version:1});
   return json(200,{id});
  }
  const id=u.pathname.split('/').pop(),f=files.get(id);
  if(!f)return json(404,{});
  const media=f.mimeType!=='text/html'&&f.data.length>0;
  if(denied&&media)return json(403,{});
  if(method==='patch'){f.data=Buffer.from(opts.payload);f.version++;stats.wikiSaves++;return json(200,meta(id,f));}
  if(u.searchParams.get('alt')!=='media')return json(200,meta(id,f));
  const m=/^bytes=(\d+)-(\d+)$/.exec(opts.headers.Range||'');
  if(!m){if(media)stats.wholeMediaReads++;return res(200,f.data);}
  const part=f.data.subarray(Number(m[1]),Number(m[2])+1);stats.rangeBytes+=part.length;
  if(bumpAfterRange>0&&part.length>1){bumpAfterRange--;f.version++;stats.bumps++;}
  return res(206,part,{'Content-Range':'bytes '+m[1]+'-'+m[2]+'/'+f.data.length});
 }
 const email=()=>({getEmail:()=>account});
 const context=vm.createContext({console,
  Session:{getEffectiveUser:email,getActiveUser:email},
  ScriptApp:{getOAuthToken:()=>'local-only',getService:()=>({getUrl:()=>'https://script.google.com/macros/s/local/dev'})},
  PropertiesService:{getUserProperties:()=>store('user'),getScriptProperties:()=>store('script')},
  LockService:{getUserLock:()=>lock,getScriptLock:()=>lock},UrlFetchApp:{fetch},
  Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},newBlob:blob,
   computeDigest:(_,b)=>signed(crypto.createHash('sha256').update(typeof b==='string'?b:Buffer.from(b)).digest()),
   computeHmacSha256Signature:(b,k)=>signed(crypto.createHmac('sha256',k).update(b).digest()),
   base64Encode:b=>Buffer.from(b).toString('base64'),base64Decode:s=>signed(Buffer.from(s,'base64')),
   base64EncodeWebSafe:b=>Buffer.from(b).toString('base64url'),base64DecodeWebSafe:s=>signed(Buffer.from(s,'base64url')),
   gzip:b=>blob(zlib.gzipSync(b.raw)),ungzip:b=>blob(zlib.gunzipSync(b.raw))}
 });
 new vm.Script(fs.readFileSync(file,'utf8'),{filename:'Lab.js'}).runInContext(context);
 const find=name=>[...files].find(([,f])=>f.name===name);
 return {
  call(method,arg){
   if(!/^[A-Za-z]\w*[A-Za-z]$/.test(method)||typeof context[method]!=='function')throw Error('Unknown server method');
   return JSON.parse(JSON.stringify(context[method](arg===undefined?undefined:JSON.parse(JSON.stringify(arg)))??null));
  },
  stats,files:()=>[...files.values()],data:name=>find(name)?.[1].data,id:name=>find(name)?.[0],
  folder:()=>[...files].find(([,f])=>f.mimeType.endsWith('folder'))?.[0],
  bump(n){bumpAfterRange=n;},deny(v){denied=v;},as(v){account=v||owner;}
 };
};
