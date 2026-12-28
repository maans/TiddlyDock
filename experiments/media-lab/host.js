const context=window.__TIDDLYDOCK_CONTEXT__;
function call(method,payload){
 return new Promise((ok,fail)=>{
  const runner=google.script.run.withSuccessHandler(ok).withFailureHandler(fail);
  if(payload)runner[method]({...payload,session:context.session});
  else runner[method]();
 });
}
async function pick(setup){
 if(!window.gapi)await new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  el.onload=resolve;el.onerror=reject;el.src='https://apis.google.com/js/api.js';document.head.append(el);
 });
 await new Promise((resolve,reject)=>gapi.load('picker',{callback:resolve,onerror:reject,timeout:15000,ontimeout:reject}));
 const config=await call('dockPickerConfig'),api=google.picker;
 return new Promise(resolve=>{
  setup(new api.PickerBuilder(),api).setAppId(config.projectNumber).setDeveloperKey(config.apiKey)
   .setOAuthToken(config.oauthToken).setOrigin(google.script.host.origin||location.origin)
   .setCallback(data=>{
    if(data.action===api.Action.CANCEL)return resolve(null);
    if(data.action!==api.Action.PICKED)return;
    resolve((data[api.Response.DOCUMENTS]||[]).map(d=>({id:d[api.Document.ID],name:d[api.Document.NAME]})));
   }).build().setVisible(true);
 });
}
async function chooseFolder(){
 const docs=await pick((builder,api)=>builder.addView(new api.DocsView(api.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(api.DocsViewMode.LIST))
  .setTitle('Vælg kun mappen TiddlyDock Media Lab '+LAB_SUFFIX));
 if(docs===null)return null;
 if(docs.length!==1||!docs[0].id)throw Error('Vælg én mappe');
 return docs[0].id;
}
const TYPES='image/png,image/jpeg,image/webp,image/gif,image/avif,audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/m4a,audio/wav,audio/x-wav,audio/ogg,audio/webm,audio/flac,video/mp4,video/x-m4v,video/quicktime,video/webm,application/pdf';
const fileView=api=>new api.DocsView(api.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(false).setMimeTypes(TYPES).setMode(api.DocsViewMode.LIST);
const chooseFiles=()=>pick((builder,api)=>builder.enableFeature(api.Feature.MULTISELECT_ENABLED)
 .enableFeature(api.Feature.SUPPORT_DRIVES)
 .addView(fileView(api).setOwnedByMe(true).setLabel('Mine filer')).addView(fileView(api).setOwnedByMe(false).setLabel('Delt med mig')).addView(fileView(api).setEnableDrives(true).setLabel('Fællesdrev'))
 .setTitle('Vælg billeder, lyd, video eller PDF'));
// Exactly the files the wiki lacks. Google leaves out files not shared with the user.
const chooseThese=ids=>pick((builder,api)=>builder.enableFeature(api.Feature.MULTISELECT_ENABLED)
 .addView(new api.DocsView(api.ViewId.DOCS).setMode(api.DocsViewMode.LIST).setFileIds(ids.join(',')))
 .setTitle('Markér alle filerne, og klik på Vælg'));
const viewer=require('lab-viewer'),drive=require('../media-upload/DirectDrive');
let readRoute=null;
const host=require('../media-upload/LargeMediaBridge')({
 rpc:call,chooseFolder,createHasher:()=>require('hash.js').sha256(),
 createRpc:require('../media-upload/ResumableRpc'),transfer:require('../media-upload/ResumableTransfer'),
 directUpload:drive.upload,origin:location.origin,isRendererReady:viewer.supports
});
const link=require('../media-upload/LinkExisting')({rpc:call,chooseFiles});
const access=require('../media-upload/MemberAccess')({rpc:call,chooseThese});
const bridge=require('../media-upload/RangeBridge')({rpc:call,createReader:require('../media-upload/RangeReader'),
 wrapReader:fallback=>drive.reader({rpc:call,fallback,onRoute:x=>{readRoute=x;}})});
const timer=setInterval(()=>{
 if(!window.tiddlyDockState||!window.$tw?.wiki)return;
 clearInterval(timer);
 viewer.start($tw,host,bridge,LAB_SUFFIX,()=>readRoute,link,access);
},150);
