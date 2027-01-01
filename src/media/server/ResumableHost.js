/** Resumable uploads. The session address can only fill one reserved file. It is kept
 * in the user's own properties, expires, and is removed after use. */
const DOCK_RESUME_CHUNK=1024*1024;
const DOCK_RESUME_MAX=1024*1024*1024;
const DOCK_RESUME_UNIT=256*1024;
function dockResumeDescriptor_(r){
 const {name,mime,size,revision}=r||{};
 if(typeof name!=='string'||!name.trim()||name.length>255||/[\x00-\x1f\x7f/\\]/.test(name)||typeof mime!=='string'||!(DOCK_MEDIA_MIME.test(mime)||mime==='application/json'&&DOCK_PACK_NAME.test(name))||!Number.isSafeInteger(size)||size<=0||size>DOCK_RESUME_MAX||typeof revision!=='string'||!/^[a-f0-9]{64}$/.test(revision))throw Error('Invalid large media descriptor');
 return {name,mime,size,revision};
}
function dockResumeHeader_(r,key){
 const headers=r.getAllHeaders();const keys=Object.keys(headers).filter(k=>k.toLowerCase()===key.toLowerCase());
 if(keys.length!==1)return null;
 const value=headers[keys[0]];return typeof value==='string'?value:null;
}
function dockResumeUri_(uri){
 // Strict destination allowlist. Do not follow redirects, forward arbitrary
 // caller headers, or include session URI in error messages.
 const base=(/^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files(?:\/[A-Za-z0-9_-]{10,200})?\?/.exec(String(uri))||['-'])[0];
 if(typeof uri!=='string'||uri.length>2048||!uri.startsWith(base))throw Error('Unexpected Google resumable endpoint (origin or path)');
 const query=uri.slice(base.length).split('&');
 const names=new Set();
 for(const part of query){
  const pair=/^([A-Za-z_]+)=([A-Za-z0-9._~+%=-]+)$/.exec(part);
  if(!pair||names.has(pair[1]))throw Error('Unexpected Google resumable endpoint (query)');
  names.add(pair[1]);
  // Google can add opaque routing parameters to Location. Only the authenticated
  // initiation response supplies this URI; never take a URI from an RPC argument.
  if(['alt','access_token','oauth_token','key'].includes(pair[1].toLowerCase())||
   (pair[1]==='uploadType'&&pair[2]!=='resumable')||/%(?![a-fA-F0-9]{2})/.test(pair[2]))
   throw Error('Unexpected Google resumable endpoint (parameter)');
 }
 if(!names.has('upload_id'))throw Error('Unexpected Google resumable endpoint (missing ID: '+Array.from(names).map(x=>x.length<=18?x:'other').join(',')+')');
 return uri;
}
function dockResumeOrigin_(origin){
 // Google only answers cross-origin uploads from the origin named when the
 // session is created. Accept Apps Script's own sandbox origins, nothing else.
 if(origin===undefined||origin===null)return null;
 if(typeof origin!=='string'||origin.length>200||!/^https:\/\/[a-z0-9-]+\.googleusercontent\.com$/.test(origin))throw Error('Invalid upload origin');
 return origin;
}
function dockResumeFetch_(url,opts){
 opts=opts||{};try{return UrlFetchApp.fetch(url,{...opts,headers:{...(opts.headers||{}),Authorization:'Bearer '+ScriptApp.getOAuthToken()},muteHttpExceptions:true,followRedirects:false});}
 catch(error){
  // Rejected by Apps Script itself before anything was sent, e.g. a header.
  if(/attribute|header/i.test(String(error&&error.message)))throw Error('Request header refused locally');
  throw Error('Drive transfer outcome unknown; probe same operation');
 }
}
function dockResumeProps_(){return PropertiesService.getUserProperties();}
function dockResumeKey_(op){if(typeof op!=='string'||! /^[a-f0-9]{64}$/.test(op))throw Error('Invalid operation');return 'dock.media.upload.'+op;}
function dockResumeLocked_(fn){const lock=LockService.getUserLock();if(!lock.tryLock(5000))throw Error('Another media request is in progress');try{return fn();}finally{lock.releaseLock();}}
function dockResumeSave_(state){dockResumeProps_().setProperty(dockResumeKey_(state.operation),JSON.stringify(state));}
function dockResumeLoad_(request){
 const wikiId=dockMediaWiki_(request&&request.session), raw=dockResumeProps_().getProperty(dockResumeKey_(request.operation));
 if(!raw)throw Error('Unknown upload operation; do not create replacement automatically');
 const state=JSON.parse(raw);
 if(state.wikiId!==wikiId||state.user!==dockMediaUser_()||state.operation!==request.operation||state.expires<=Date.now())throw Error('Expired or unrelated upload operation');
 dockResumeDescriptor_(state);dockFileId_(state.id);if(!state.replaces)dockMediaFolder_(state.folderId);
 return state;
}
// Finished and abandoned uploads would otherwise fill the user's small property store.
function dockResumeSweep_(){
 const props=dockResumeProps_(),all=props.getProperties();
 for(const key of Object.keys(all))if(key.indexOf('dock.media.upload.')===0){
  let old=true;try{old=!(JSON.parse(all[key]).expires>Date.now());}catch(_){}
  if(old)props.deleteProperty(key);
 }
}
function dockResumeStart(request){
 return dockResumeLocked_(()=>{
 const wikiId=dockMediaWiki_(request&&request.session),d=dockResumeDescriptor_(request),old=d.mime==='application/json'&&request.replace?dockPackMeta_(request.replace.id):null,
  folderId=old?'':dockMediaFolder_(dockMediaVerify_(request.destination,'media-folder',wikiId).folderId);
 if(old&&(old.name!==d.name||old.canEdit!==true))throw Error('No write access to the pack [access]');
 if(old&&old.revision!==request.replace.base)throw Error('The pack was changed by somebody else [conflict]');
 // A caller-generated random operation nonce must be kept for retry. Identity
 // includes the user, wiki, folder and complete descriptor, not the file name alone.
 const nonce=request.nonce,origin=dockResumeOrigin_(request.origin);
 if(typeof nonce!=='string'||!/^[a-f0-9]{32,64}$/.test(nonce))throw Error('Invalid upload nonce');
 dockResumeSweep_();
 const user=dockMediaUser_(),operation=dockHash_(Utilities.newBlob(JSON.stringify([user,wikiId,old?old.id+old.revision:folderId,d,nonce])).getBytes()),raw=dockResumeProps_().getProperty(dockResumeKey_(operation));
 if(raw){
  const state=dockResumeLoad_({session:request.session,operation});
  if(!state.uri&&!state.done)throw Error('Upload initiation uncertain; manual recovery required');
  return {operation,chunkSize:DOCK_RESUME_CHUNK};
 }
 const ids=old?[old.id]:dockMediaJson_(dockMediaRequest_('https://www.googleapis.com/drive/v3/files/generateIds?count=1&space=drive&type=files'),[200]).ids;
 if(!Array.isArray(ids)||ids.length!==1)throw Error('No reserved Drive ID');
 const state={operation,wikiId,user,folderId,id:dockFileId_(ids[0]),expires:Date.now()+24*3600000,...d,origin,uri:null,...(old?{replaces:old.revision}:{})};
 // Persist first, so an ambiguous response cannot start a second upload.
 dockResumeSave_(state);
 const initiate=extra=>dockResumeFetch_('https://www.googleapis.com/upload/drive/v3/files'+(old?'/'+encodeURIComponent(old.id)+'?supportsAllDrives=true&':'?')+'uploadType=resumable',{method:old?'patch':'post',contentType:'application/json',headers:{'X-Upload-Content-Type':d.mime,'X-Upload-Content-Length':String(d.size),...extra},payload:JSON.stringify(old?{}:{id:state.id,name:d.name,mimeType:d.mime,parents:[folderId]})});
 let response;
 try{response=initiate(origin?{Origin:origin}:{});}
 catch(error){
  if(!origin||error.message!=='Request header refused locally')throw error;
  state.origin=null;response=initiate({}); // nothing was sent; use server chunks
 }
 if(response.getResponseCode()!==200)throw Error('Upload initialization unconfirmed; manual recovery required');
 const location=dockResumeHeader_(response,'Location');
 if(!location)throw Error('Missing Google session header');
 state.uri=dockResumeUri_(location);dockResumeSave_(state);
 return {operation,chunkSize:DOCK_RESUME_CHUNK};
 });
}
// The session URI can only fill this one reserved file, and expires. It goes to
// the host closure in the page, never into the wiki, a log or an error message.
function dockResumeDirect(request){
 return dockResumeLocked_(()=>{
 const state=dockResumeLoad_(request);
 if(!state.origin||state.origin!==dockResumeOrigin_(request.origin))return {uri:null};
 return {uri:dockResumeUri_(state.uri)};
 });
}
function dockResumeStatus_(response,state){
 const code=response.getResponseCode();
 if(code===200||code===201)return {offset:state.size,complete:true};
 if(code===308){
  const range=dockResumeHeader_(response,'Range');
  if(range===null)return {offset:0,complete:false};
  const match=/^bytes=0-(\d+)$/.exec(range),offset=match?Number(match[1])+1:NaN;
  if(!Number.isSafeInteger(offset)||offset<=0||offset>=state.size)throw Error('Invalid Drive progress response');
  return {offset,complete:false};
 }
 if(code===429||code>=500)return {retryable:true};
 if(code===404||code===410)throw Error('Upload session expired or unavailable; manual recovery required');
 throw Error('Drive upload refused (HTTP '+code+')');
}
function dockResumeProbe_(state){
 // If completion acknowledgment vanished, a completed reserved file can be
 // recognized by metadata; confirm still independently verifies it.
 const existing=dockMediaMetadata_(state.id,true);
 if(state.replaces){
  // A new edition of a pack: the old one stays until the last piece has arrived.
  if(existing&&existing.sha256Checksum===state.revision){dockResumeVerifyMeta_(state,existing);return {offset:state.size,complete:true};}
  if(!existing||existing.trashed||existing.sha256Checksum!==state.replaces)throw Error('The pack was changed by somebody else [conflict]');
 }else if(existing){dockResumeVerifyMeta_(state,existing);return {offset:state.size,complete:true};}
 if(!state.uri)throw Error('Upload initiation uncertain');
 return dockResumeStatus_(dockResumeFetch_(dockResumeUri_(state.uri),{method:'put',headers:{'Content-Range':'bytes */'+state.size},payload:[]}),state);
}
function dockResumeProbe(request){return dockResumeLocked_(()=>dockResumeProbe_(dockResumeLoad_(request)));}
function dockResumeChunk(request){
 return dockResumeLocked_(()=>{
 const state=dockResumeLoad_(request),offset=request.offset,length=request.length,base64=request.base64;
 if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(length)||length<=0||length>DOCK_RESUME_CHUNK||offset+length>state.size||(offset+length<state.size&&length%DOCK_RESUME_UNIT!==0)||typeof base64!=='string'||base64.length!==4*Math.ceil(length/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64))throw Error('Invalid chunk');
 const bytes=Utilities.base64Decode(base64);if(bytes.length!==length)throw Error('Invalid chunk length');
 // Probe before sending; stale retry gets the authoritative offset instead.
 const status=dockResumeProbe_(state);
 if(status.retryable||status.complete||status.offset!==offset)return status;
 let response;try{response=dockResumeFetch_(dockResumeUri_(state.uri),{method:'put',contentType:state.mime,headers:{'Content-Range':'bytes '+offset+'-'+(offset+length-1)+'/'+state.size},payload:bytes});}
 catch(_){return {retryable:true};}
 return dockResumeStatus_(response,state);
 });
}
function dockResumeVerifyMeta_(state,meta){
 // A full SHA-256 from the stored Drive object is required; no large
 // whole-file readback or silent fallback to matching size alone.
 if(!meta||meta.id!==state.id||meta.trashed||meta.mimeType!==state.mime||Number(meta.size)!==state.size||meta.sha256Checksum!==state.revision||(!state.replaces&&(!Array.isArray(meta.parents)||meta.parents.length!==1||meta.parents[0]!==state.folderId||meta.driveId))||!meta.capabilities||meta.capabilities.canDownload!==true)throw Error('Drive large media verification failed');
}
function dockResumeConfirm(request){
 return dockResumeLocked_(()=>{
 const state=dockResumeLoad_(request);
 dockResumeVerifyMeta_(state,dockMediaMetadata_(state.id,false));
 // Authorized range probe, not full download. A range-ignoring response is
 // rejected. A live test must verify actual Google range behavior.
 const response=dockResumeFetch_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(state.id)+'?alt=media&supportsAllDrives=true',{headers:{Range:'bytes=0-0'}});
 if(response.getResponseCode()!==206||dockResumeHeader_(response,'Content-Range')!=='bytes 0-0/'+state.size||response.getBlob().getBytes().length!==1)throw Error('Private range read not confirmed');
 dockResumeVerifyMeta_(state,dockMediaMetadata_(state.id,false));
 const reference={version:1,storage:'tiddlydock',id:state.id,mime:state.mime,size:state.size,revision:state.revision};
 if(state.mime!=='application/json')dockRangeRegister_(state.wikiId,state.user,reference,state.mime);
 // Kept a while without its address, so that a lost answer can be asked for again.
 if(state.uri){state.uri=null;state.done=true;state.expires=Date.now()+600000;dockResumeSave_(state);}
 return {confirmed:true,readable:true,reference,name:state.name,beside:dockMediaBeside_(state.wikiId,[state.folderId])};
 });
}
