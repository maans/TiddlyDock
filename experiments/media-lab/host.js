const context=window.__TIDDLYDOCK_CONTEXT__;
function call(method,payload){
 return new Promise((ok,fail)=>{
  const runner=google.script.run.withSuccessHandler(ok).withFailureHandler(fail);
  if(payload)runner[method]({...payload,session:context.session});
  else runner[method]();
 });
}
async function chooseFolder(){
 if(!window.gapi)await new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  el.onload=resolve;el.onerror=reject;el.src='https://apis.google.com/js/api.js';document.head.append(el);
 });
 await new Promise((resolve,reject)=>gapi.load('picker',{callback:resolve,onerror:reject,timeout:15000,ontimeout:reject}));
 const config=await call('dockPickerConfig'),api=google.picker;
 return new Promise((resolve,reject)=>{
  const view=new api.DocsView(api.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(api.DocsViewMode.LIST);
  new api.PickerBuilder().addView(view).setAppId(config.projectNumber).setDeveloperKey(config.apiKey)
   .setOAuthToken(config.oauthToken).setOrigin(google.script.host.origin||location.origin)
   .setTitle('Vælg kun mappen TiddlyDock Media Lab '+LAB_SUFFIX)
   .setCallback(data=>{
    if(data.action===api.Action.CANCEL)return resolve(null);
    if(data.action!==api.Action.PICKED)return;
    const docs=data[api.Response.DOCUMENTS];
    if(docs?.length!==1||!docs[0][api.Document.ID])return reject(Error('Vælg én mappe'));
    resolve(docs[0][api.Document.ID]);
   }).build().setVisible(true);
 });
}
const viewer=require('lab-viewer'),drive=require('../media-upload/DirectDrive');
let readRoute=null;
const host=require('../media-upload/LargeMediaBridge')({
 rpc:call,chooseFolder,createHasher:()=>require('hash.js').sha256(),
 createRpc:require('../media-upload/ResumableRpc'),transfer:require('../media-upload/ResumableTransfer'),
 directUpload:drive.upload,origin:location.origin,isRendererReady:viewer.supports
});
const bridge=require('../media-upload/RangeBridge')({rpc:call,createReader:require('../media-upload/RangeReader'),
 wrapReader:fallback=>drive.reader({rpc:call,fallback,onRoute:x=>{readRoute=x;}})});
const timer=setInterval(()=>{
 if(!window.tiddlyDockState||!window.$tw?.wiki)return;
 clearInterval(timer);
 viewer.start($tw,host,bridge,LAB_SUFFIX,()=>readRoute);
},150);
