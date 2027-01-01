// Starts TiddlyDock's media part around an open wiki. If anything here fails, the wiki,
// its autosave and TiddlyWiki's own Save carry on as if it were not there.
const context=window.__TIDDLYDOCK_CONTEXT__;
const danish=()=>!String(window.$tw?.wiki.getTiddlerText('$:/language','')).includes('/en');
const say=(da,en)=>danish()?da:en;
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
   .setOAuthToken(config.oauthToken).setLocale(danish()?'da':'en').setOrigin(google.script.host.origin||location.origin)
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
  if(suggestion)builder.addView(folderView(api).setFileIds(suggestion).setLabel(say('Wikiens mappe','The wiki\'s folder')));
  return builder.addView(folderView(api).setOwnedByMe(true).setLabel(say('Mine mapper','My folders'))).addView(folderView(api).setOwnedByMe(false).setLabel(say('Delt med mig','Shared with me'))).setTitle(say('Vælg den mappe, filen skal ligge i','Choose the folder for the file'));
 });
 if(docs===null)return null;
 if(docs.length!==1||!docs[0].id)throw Error(say('Vælg én mappe','Choose one folder'));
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
 return builder.addView(fileView(api,false).setOwnedByMe(true).setLabel(say('Mine filer','My files'))).addView(fileView(api,false).setOwnedByMe(false).setLabel(say('Delt med mig','Shared with me')))
 .addView(fileView(api,true).setLabel(say('Mapper','Folders'))).addView(fileView(api,true).setEnableDrives(true).setLabel(say('Fællesdrev','Shared drives')))
 .setTitle(say('Vælg billeder, lyd, video eller PDF','Choose images, audio, video or PDF'));
});
// Exactly the files the wiki lacks. Google leaves out files not shared with the user.
const chooseThese=ids=>pick((builder,api)=>builder.enableFeature(api.Feature.MULTISELECT_ENABLED)
 .addView(new api.DocsView(api.ViewId.DOCS).setMode(api.DocsViewMode.LIST).setFileIds(ids.join(',')))
 .setTitle(say('Markér filerne, og klik på Vælg','Mark the files and click Select')));
const viewer=require('./viewer'),drive=require('./DirectDrive');
const host=require('./LargeMediaBridge')({
 rpc:call,chooseFolder,createHasher:()=>require('hash.js').sha256(),
 createRpc:require('./ResumableRpc'),transfer:require('./ResumableTransfer'),
 directUpload:drive.upload,origin:location.origin,isRendererReady:type=>viewer.supports(type)||type==='application/json'
});
// What InstantWiki can turn into tiddlers.
const DOCUMENTS='application/vnd.google-apps.document,application/vnd.google-apps.spreadsheet,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.oasis.opendocument.text,application/vnd.oasis.opendocument.spreadsheet,text/plain,text/markdown,text/csv,text/tab-separated-values,text/html';
const documentView=(api,folders)=>new api.DocsView(api.ViewId.DOCS).setIncludeFolders(folders).setSelectFolderEnabled(false).setMimeTypes(DOCUMENTS).setMode(api.DocsViewMode.LIST);
const chooseDocument=()=>pick((builder,api)=>builder.enableFeature(api.Feature.SUPPORT_DRIVES)
 .addView(documentView(api,false).setOwnedByMe(true).setLabel(say('Mine filer','My files'))).addView(documentView(api,false).setOwnedByMe(false).setLabel(say('Delt med mig','Shared with me')))
 .addView(documentView(api,true).setLabel(say('Mapper','Folders'))).addView(documentView(api,true).setEnableDrives(true).setLabel(say('Fællesdrev','Shared drives')))
 .setTitle(say('Vælg et dokument','Choose a document')));
const extra=require('./Packs')({rpc:call,host,chooseThese,chooseDocument,createHasher:()=>require('hash.js').sha256(),
 createRpc:require('./ResumableRpc'),transfer:require('./ResumableTransfer'),directUpload:drive.upload,origin:location.origin,canEdit:context.canEdit});
const link=require('./LinkExisting')({rpc:call,chooseFiles});
const access=require('./MemberAccess')({rpc:call,chooseThese});
const bridge=require('./RangeBridge')({rpc:call,createReader:require('./RangeReader'),
 wrapReader:fallback=>drive.reader({rpc:call,fallback})});
// PDF.js is large and only fetched when somebody opens a PDF.
let engine=null;
const pdfEngine=()=>engine=engine||(async()=>{
 const bytes=Uint8Array.from(atob(await call('dockMediaPdf',{})),c=>c.charCodeAt(0));
 const code=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 return new Function('return '+code)();
})().catch(error=>{engine=null;throw error;});
const timer=setInterval(()=>{
 if(!window.tiddlyDockState||!window.$tw?.wiki)return;
 clearInterval(timer);
 try{
  const menu=require('./DockMenu')({closeLabel:()=>say('Luk','Close'),cancelLabel:()=>say('Afbryd','Cancel')});
  window.tiddlyDockPacks=extra.packs;if(extra.documents)window.tiddlyDockDocuments=extra.documents;
  viewer.start($tw,host,bridge,{menu,link,access,pdfEngine,canEdit:context.canEdit,documents:extra.documents});
 }catch(error){console.warn('TiddlyDock media unavailable:',error&&error.message);}
},150);
