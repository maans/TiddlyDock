const context=window.__TIDDLYDOCK_CONTEXT__;
function call(method,payload){
 return new Promise((ok,fail)=>{
  const runner=google.script.run.withSuccessHandler(ok).withFailureHandler(fail);
  if(payload)runner[method]({...payload,session:context.session});
  else runner[method]();
 });
}
// Google places its window from styles that arrive late the first time, so it could
// end up above the top of the page. These rules keep it in view from the start.
function keepPickerInView(){
 if(document.getElementById('tiddlydock-picker-style'))return;
 const style=document.createElement('style');style.id='tiddlydock-picker-style';
 style.textContent='.picker-dialog{position:fixed!important;top:50%!important;left:50%!important;transform:translate(-50%,-50%)!important;margin:0!important;max-height:calc(100vh - 16px)}.picker-dialog-bg{position:fixed!important;inset:0!important;width:100%!important;height:100%!important}';
 document.head.append(style);
}
async function pick(setup){
 keepPickerInView();
 if(!window.gapi)await new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  el.onload=resolve;el.onerror=reject;el.src='https://apis.google.com/js/api.js';document.head.append(el);
 });
 await new Promise((resolve,reject)=>gapi.load('picker',{callback:resolve,onerror:reject,timeout:15000,ontimeout:reject}));
 const config=await call('dockPickerConfig'),api=google.picker;
 return new Promise(resolve=>{
  const width=Math.max(300,Math.min(1000,window.innerWidth-32)),height=Math.max(320,Math.min(640,window.innerHeight-48));
  setup(new api.PickerBuilder(),api).setSize(width,height).setAppId(config.projectNumber).setDeveloperKey(config.apiKey)
   .setOAuthToken(config.oauthToken).setLocale(String(window.$tw?.wiki.getTiddlerText('$:/language','')).includes('/en')?'en':'da').setOrigin(google.script.host.origin||location.origin)
   .setCallback(data=>{
    if(data.action===api.Action.CANCEL)return resolve(null);
    if(data.action!==api.Action.PICKED)return;
    resolve((data[api.Response.DOCUMENTS]||[]).map(d=>({id:d[api.Document.ID],name:d[api.Document.NAME]})));
   }).build().setVisible(true);
 });
}
// First the wiki's own folder, when it is known; then the user's folders.
const folderView=api=>new api.DocsView(api.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(api.DocsViewMode.LIST);
async function chooseFolder(suggestion){
 const docs=await pick((builder,api)=>{
  if(suggestion)builder.addView(folderView(api).setFileIds(suggestion).setLabel('Wikiens mappe'));
  return builder.addView(folderView(api).setOwnedByMe(true).setLabel('Mine mapper')).addView(folderView(api).setOwnedByMe(false).setLabel('Delt med mig')).setTitle(LAB_FOLDER);
 });
 if(docs===null)return null;
 if(docs.length!==1||!docs[0].id)throw Error('Vælg én mappe');
 return docs[0].id;
}
const TYPES='image/png,image/jpeg,image/webp,image/gif,image/avif,audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/m4a,audio/wav,audio/x-wav,audio/ogg,audio/webm,audio/flac,video/mp4,video/x-m4v,video/quicktime,video/webm,application/pdf';
// Without folders Google lists the files themselves, newest first. With folders, all
// folders come first and the files are easily missed, so that is a tab of its own.
const fileView=(api,folders)=>new api.DocsView(api.ViewId.DOCS).setIncludeFolders(folders).setSelectFolderEnabled(false).setMimeTypes(TYPES).setMode(api.DocsViewMode.LIST);
// The wiki's own folder comes first: what lies there is shared like the wiki.
const chooseFiles=()=>pick((builder,api)=>{
 builder.enableFeature(api.Feature.MULTISELECT_ENABLED).enableFeature(api.Feature.SUPPORT_DRIVES);
 const home=host.destination();
 if(home)builder.addView(fileView(api,true).setParent(home.id).setLabel(home.name.length>24?home.name.slice(0,23)+'…':home.name));
 return builder.addView(fileView(api,false).setOwnedByMe(true).setLabel('Mine filer')).addView(fileView(api,false).setOwnedByMe(false).setLabel('Delt med mig'))
 .addView(fileView(api,true).setLabel('Mapper')).addView(fileView(api,true).setEnableDrives(true).setLabel('Fællesdrev'))
 .setTitle('Vælg billeder, lyd, video eller PDF');
});
// Exactly the files the wiki lacks. Google leaves out files not shared with the user.
const chooseThese=ids=>pick((builder,api)=>builder.enableFeature(api.Feature.MULTISELECT_ENABLED)
 .addView(new api.DocsView(api.ViewId.DOCS).setMode(api.DocsViewMode.LIST).setFileIds(ids.join(',')))
 .setTitle('Markér filerne, og klik på Vælg'));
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
 // The test edition has no Open documents, so that entry would never finish.
 const entry=document.getElementById('dockCompanionLink');if(entry)entry.style.display='none';
 const da=()=>!String($tw.wiki.getTiddlerText('$:/language','')).includes('/en');
 const menu=require('../media-upload/DockMenu')({closeLabel:()=>da()?'Luk':'Close',cancelLabel:()=>da()?'Afbryd':'Cancel'});
 viewer.start($tw,host,bridge,{menu,readRoute:()=>readRoute,link,access,canEdit:context.canEdit});
},150);
