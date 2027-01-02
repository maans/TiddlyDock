// Local stand-in for Apps Script and Drive around the real, built release.
// Multiple in-memory files; no network, no credentials. Test use only.
const vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const signed=b=>Array.from(new Int8Array(b.buffer,b.byteOffset,b.length));
const blob=v=>{const b=Buffer.from(v);return {raw:b,getBytes:()=>signed(b),getDataAsString:()=>b.toString('utf8')};};
module.exports=function create({file,owner}){
 const files=new Map(),uploads=new Map(),props={users:new Map([[owner,new Map()]]),get user(){if(!this.users.has(account))this.users.set(account,new Map());return this.users.get(account);},script:new Map([
  ['TIDDLYDOCK_GCP_PROJECT_NUMBER','123456'],['TIDDLYDOCK_PICKER_API_KEY','AIza'+'x'.repeat(35)],['TIDDLYDOCK_MEDIA',process.env.DOCK_MEDIA||'']])};
 const origins={upload:true,read:true};let cutUpload=0,expireToken=false,refuseOrigin=false;
 const stats={directUpload:0,directRead:0,serverChunks:0,rangeBytes:0,wholeMediaReads:0,wikiSaves:0,bumps:0};
 const unpicked=new Set();let saveFails=0,delay=0,beforeCommit=null,beforeRead=null,loseAnswer=false,bumpAfterRange=0,denied=false,next=0,account=owner;
 const newId=()=>'LocalFile'+String(++next).padStart(8,'0');
 // drive.file per account: a file is known to its creator and to those who selected it.
 const picks=new Set(),bearer=who=>who===owner?'local-only':'local-only-'+who,whose=h=>[account,...props.users.keys()].find(who=>h==='Bearer '+bearer(who));
 const knows=(who,id,f)=>!unpicked.has(id)&&((f.by||owner)===who||picks.has(who+' '+id));
 const store=p=>{const v=props[p];return {getProperties:()=>Object.fromEntries(v),deleteProperty:k=>{v.delete(k);},getProperty:k=>v.get(k)??null,setProperty:(k,x)=>{v.set(k,String(x));}};};
 const cached=new Map(),cache={get:k=>cached.get(k)??null,getAll:l=>Object.fromEntries(l.filter(k=>cached.has(k)).map(k=>[k,cached.get(k)])),put:(k,v)=>{cached.set(k,String(v));},remove:k=>{cached.delete(k);}};
 const lock={tryLock:()=>true,releaseLock(){}};
 // Own entries plus those inherited from the folder; 'user' is the owner.
 const people=f=>f?(f.permissions||['user']).map(x=>x==='user'?f.by||owner:x):[];
 const permissions=f=>[...new Set([...people(f),...people(files.get(f.parents?.[0]))])].map(x=>({type:x==='anyone'?'anyone':'user',id:x}));
 function meta(id,f){
  const folder=f.mimeType==='application/vnd.google-apps.folder';
  return {id,name:f.name,mimeType:f.mimeType,parents:f.parents,trashed:false,appProperties:f.appProperties,shared:!!f.shared,ownedByMe:f.ownedByMe!==false&&(f.by||owner)===account,permissions:permissions(f),version:String(f.version),
   ...(folder?{}:{size:String(f.data.length),sha256Checksum:sha(f.data)}),
   capabilities:{canEdit:!(f.readers||[]).includes(account),canModifyContent:true,canAddChildren:folder,canDownload:!folder}};
 }
 function fetch(url,opts={}){
  if(opts.headers.Origin&&refuseOrigin)throw Error('Attribute provided with invalid value: Header:Origin');
  if(whose(opts.headers.Authorization)!==account)throw Error('Missing authorization');
  stats.fetches=(stats.fetches||0)+1;(stats.by=stats.by||{})[account]=(stats.by[account]||0)+1;
  const res=(code,body='',headers={})=>({getResponseCode:()=>code,getAllHeaders:()=>headers,getBlob:()=>blob(body),getContentText:()=>Buffer.from(body).toString('utf8')});
  const json=(code,v,h)=>res(code,JSON.stringify(v),h),u=new URL(url),method=opts.method||'get';
  if(u.origin!=='https://www.googleapis.com')throw Error('Unexpected host');
  if(u.pathname==='/drive/v3/about')return account.startsWith('anna')?json(200,{user:{displayName:'Anna Andersen'}}):json(403,{});
  if(u.pathname.endsWith('/files/generateIds'))return json(200,{ids:[newId()]});
  if(u.pathname.startsWith('/upload/drive/v3/files')&&u.searchParams.get('uploadType')==='resumable'){
   const key=u.searchParams.get('upload_id'),target=u.pathname.split('/')[5];
   if(!key){
    if(target&&(!files.has(target)||!knows(account,target,files.get(target))))return res(404);
    const parent=JSON.parse(opts.payload).parents?.[0];if(parent&&!knows(account,parent,files.get(parent)))return res(404);
    const session=crypto.randomUUID();uploads.set(session,{...JSON.parse(opts.payload),target,by:account,origin:opts.headers.Origin||null,size:Number(opts.headers['X-Upload-Content-Length']),got:Buffer.alloc(0)});
    // Parameter order and extra routing field as Google may return them.
    return res(200,'',{Location:'https://www.googleapis.com/upload/drive/v3/files'+(target?'/'+target:'')+'?upload_id='+session+'&upload_protocol=resumable&uploadType=resumable'});
   }
   const up=uploads.get(key),range=(opts.headers||{})['Content-Range'];
   if(method==='delete'){uploads.delete(key);return res(499);}
   if(!up)return res(404);
   if(up.done)return json(200,meta(up.target||up.id,files.get(up.target||up.id)));
   const pending=()=>res(308,'',up.got.length?{Range:'bytes=0-'+(up.got.length-1)}:{});
   if(range.startsWith('bytes */'))return pending();
   stats.serverChunks++;
   const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(range),data=Buffer.from(opts.payload);
   if(Number(m[1])!==up.got.length||data.length!==m[2]-m[1]+1||Number(m[3])!==up.size)return res(400);
   return accept(up,data)?(loseAnswer?(loseAnswer=false,(()=>{throw Error('Connection lost');})()):json(200,meta(up.target||up.id,files.get(up.target||up.id)))):pending();
  }
  if(u.pathname==='/upload/drive/v3/files'&&u.searchParams.get('uploadType')==='multipart'){
   const parts=opts.payload.split('--'+opts.contentType.split('boundary=')[1]),body=x=>x.split('\r\n\r\n').slice(1).join('\r\n\r\n').slice(0,-2),d=JSON.parse(body(parts[1])),id=newId();
   if(d.mimeType!=='application/json')return json(400,{});
   files.set(id,{name:d.name,mimeType:d.mimeType,parents:['LocalRoot0000'],appProperties:d.appProperties,data:Buffer.from(body(parts[2])),version:1,by:account});return json(200,{id});
  }
  if(u.pathname==='/drive/v3/files'&&method==='post'){
   const d=JSON.parse(opts.payload),id=newId();
   files.set(id,{name:d.name,mimeType:d.mimeType,parents:d.parents||['LocalRoot0000'],data:Buffer.alloc(0),version:1,by:account});
   return json(200,{id});
  }
  if(u.pathname.endsWith('/export')){const x=u.pathname.split('/').at(-2),d=files.get(x);return d&&knows(account,x,d)&&d.mimeType.startsWith('application/vnd.google-apps.')&&u.searchParams.get('mimeType')?res(200,d.data):json(404,{});}
  const id=u.pathname.split('/').pop(),f=files.get(id);
  if(!f||!knows(account,id,f))return json(404,{});
  const media=f.mimeType!=='text/html'&&f.data.length>0;
  if(denied&&media)return json(403,{});
  if(method==='patch'&&!u.pathname.startsWith('/upload/')){Object.assign(f,JSON.parse(opts.payload));return json(200,{id});}
  if(method==='patch'&&f.mimeType==='application/json'){f.data=Buffer.from(opts.payload);f.version++;return json(200,{id});}
  if(method==='patch'&&saveFails>0){saveFails--;return json(503,{});}
  if(method==='patch'){f.data=Buffer.from(opts.payload);f.version++;stats.wikiSaves++;return json(200,meta(id,f));}
  if(u.searchParams.get('alt')!=='media')return json(200,meta(id,f));
  const m=/^bytes=(\d+)-(\d+)$/.exec(opts.headers.Range||'');
  if(!m){if(media)stats.wholeMediaReads++;return res(200,f.data);}
  const part=f.data.subarray(Number(m[1]),Number(m[2])+1);stats.rangeBytes+=part.length;
  if(bumpAfterRange>0&&part.length>1){bumpAfterRange--;f.version++;stats.bumps++;}
  return res(206,part,{'Content-Range':'bytes '+m[1]+'-'+m[2]+'/'+f.data.length});
 }
 function accept(up,data){
  up.got=Buffer.concat([up.got,data]);
  if(up.got.length<up.size)return false;
  up.done=true;
  if(up.target){const f=files.get(up.target);f.data=up.got;f.version++;stats.wikiSaves++;return true;}
  files.set(up.id,{name:up.name,mimeType:up.mimeType,parents:up.parents,appProperties:up.appProperties,data:up.got,version:1,by:up.by,shared:!!files.get(up.parents?.[0])?.shared});
  return true;
 }
 // What the browser itself sees at www.googleapis.com, with real CORS rules.
 function browser(req,res){
  const u=new URL(req.url,'https://www.googleapis.com'),from=req.headers.origin,cors={};
  const end=(code,body='',headers={})=>{res.writeHead(code,{...cors,...headers});res.end(body);};
  const session=u.searchParams.get('upload_id'),up=session&&uploads.get(session);
  // Google answers uploads only for the origin named when the session was made.
  if(session?up&&origins.upload&&up.origin===from:origins.read)cors['Access-Control-Allow-Origin']=from;
  if(req.method==='OPTIONS')return end(cors['Access-Control-Allow-Origin']?200:403,'',{'Access-Control-Allow-Methods':'GET,PUT','Access-Control-Allow-Headers':'authorization,range,content-range,content-type'});
  if(session&&req.method==='PUT'){
   if(req.headers.authorization)throw Error('Upload must not carry a token');
   const m=/^bytes (\d+)-/.exec(req.headers['content-range']||'bytes 0-'),parts=[];let n=0,cut=false;
   if(Number(m[1])!==up.got.length)return end(400);
   stats.directUpload++;
   req.on('data',c=>{
    parts.push(c);n+=c.length;
    if(cutUpload&&n>cutUpload&&!cut){
     cut=true;cutUpload=0;stats.cuts=(stats.cuts||0)+1;const all=Buffer.concat(parts);accept(up,all.subarray(0,all.length-all.length%262144));req.destroy();
    }
   });
   req.on('end',()=>{if(!cut)end(accept(up,Buffer.concat(parts))?200:308);});
   return;
  }
  const who=whose(req.headers.authorization);if(!who||expireToken){expireToken=false;return end(401);}
  const id=u.pathname.split('/').pop(),f=files.get(id);
  if(!f||!knows(who,id,f))return end(404);
  if(denied)return end(403);
  if(beforeRead&&u.searchParams.get('alt')==='media'){beforeRead();beforeRead=null;}
  if(u.searchParams.get('alt')!=='media')return end(200,JSON.stringify(meta(id,f)),{'Content-Type':'application/json'});
  const m=/^bytes=(\d+)-(\d+)$/.exec(req.headers.range||''),part=m?f.data.subarray(Number(m[1]),Number(m[2])+1):f.data;
  stats.directRead++;stats.rangeBytes+=part.length;
  end(m?206:200,part,{'Content-Type':f.mimeType});
 }
 const email=()=>({getEmail:()=>account});
 const output=html=>({html,setTitle(){return this;},addMetaTag(){return this;},setFaviconUrl(){return this;},setXFrameOptionsMode(){return this;}});
 const context=vm.createContext({console,HtmlService:{XFrameOptionsMode:{},createHtmlOutput:html=>output(html),createTemplateFromFile:name=>({evaluate(){return output(fs.readFileSync(require('node:path').join(require('node:path').dirname(file),name+'.html'),'utf8').replace('<?!= bootstrapJson ?>',()=>this.bootstrapJson));}})},
  Session:{getEffectiveUser:email,getActiveUser:email},
  ScriptApp:{getOAuthToken:()=>bearer(account),getService:()=>({getUrl:()=>'https://script.google.com/macros/s/local/dev'})},
  PropertiesService:{getUserProperties:()=>store('user'),getScriptProperties:()=>store('script')},
  CacheService:{getUserCache:()=>({get:k=>cached.get(account+k)??null,put:(k,v)=>{cached.set(account+k,String(v));}}),getScriptCache:()=>cache},LockService:{getUserLock:()=>lock,getScriptLock:()=>lock},UrlFetchApp:{fetch,fetchAll:list=>list.map(x=>fetch(x.url,x))},
  Utilities:{getUuid:()=>crypto.randomUUID(),sleep(){},DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},newBlob:blob,
   computeDigest:(_,b)=>signed(crypto.createHash('sha256').update(typeof b==='string'?b:Buffer.from(b)).digest()),
   computeHmacSha256Signature:(b,k)=>signed(crypto.createHmac('sha256',k).update(b).digest()),
   base64Encode:b=>Buffer.from(b).toString('base64'),base64Decode:s=>signed(Buffer.from(s,'base64')),
   base64EncodeWebSafe:b=>Buffer.from(b).toString('base64url'),base64DecodeWebSafe:s=>signed(Buffer.from(s,'base64url')),
   gzip:b=>blob(zlib.gzipSync(b.raw)),ungzip:b=>blob(zlib.gunzipSync(b.raw))}
 });
 // One built file, or the several files of the whole app in a folder.
 const sources=fs.readdirSync(require('node:path').dirname(file)).filter(x=>x.endsWith('.js')).map(x=>require('node:path').join(require('node:path').dirname(file),x));
 for(const x of sources)new vm.Script(fs.readFileSync(x,'utf8'),{filename:x}).runInContext(context);
 const find=name=>[...files].find(([,f])=>f.name===name);
 return {
  call(method,arg){
   if(!/^[A-Za-z]\w*[A-Za-z]$/.test(method)||typeof context[method]!=='function')throw Error('Unknown server method');
   // google.script.run promises no order of the fields in an answer.
   const turned=v=>Array.isArray(v)?v.map(turned):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,turned(x)])):v;
   return turned(JSON.parse(JSON.stringify(context[method](arg===undefined?undefined:JSON.parse(JSON.stringify(arg)))??null)));
  },
  failSaves(n){saveFails=n;},stats,files:()=>[...files.values()],data:name=>find(name)?.[1].data,id:name=>find(name)?.[0],
  folder:()=>[...files].find(([,f])=>f.mimeType.endsWith('folder'))?.[0],
  browser,origins,cut(n){cutUpload=n;},expire(){expireToken=true;},refuse(v){refuseOrigin=v;},tamper(name){const f=find(name)[1];f.data=Buffer.from(f.data);f.data[f.data.length>>1]^=1;f.version++;},
  add(f){const id=newId();files.set(id,{parents:['LocalRoot0000'],version:3,...f});return id;},change(id,x){Object.assign(files.get(id),x);files.get(id).version++;},
  restore(name,data){const f=find(name)[1];f.data=data;f.version++;},
  // As a member under drive.file: media is unknown until selected, and nothing is registered.
  forget(){for(const k of [...props.user.keys()])if(k.startsWith('dock.media.file.'))props.user.delete(k);for(const [id,f] of files)if(f.mimeType!=='text/html'&&!f.mimeType.endsWith('folder'))unpicked.add(id);},
  picked(ids,who=owner){for(const id of ids){unpicked.delete(id);picks.add(who+' '+id);}},
  methods:()=>Object.keys(context).filter(k=>typeof context[k]==='function'&&/^(dock|olav|doGet|media)/.test(k)&&!k.endsWith('_')),slow(ms){delay=ms;},delay:()=>delay,
  page:parameter=>context.doGet({parameter:parameter||{}}).html,beforeCommit(f){beforeCommit=f;},beforeRead(f){beforeRead=f;},
  lose(){loseAnswer=true;},properties:()=>props.user,byId:id=>files.get(id),
  bump(n){bumpAfterRange=n;},deny(v){denied=v;},as(v){account=v||owner;}
 };
};
