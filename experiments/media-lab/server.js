// Only in the temporary development build. Never accept wiki IDs from the page.
function labOwner_(){
 const user=dockUser_();
 if(dockHash_(user)!==LAB_OWNER || Session.getActiveUser().getEmail().toLowerCase()!==user)throw Error('Owner only');
}
function labIds_(){
 labOwner_();
 return JSON.parse(PropertiesService.getUserProperties().getProperty(LAB_KEY)||'{}');
}
function labWiki_(id){
 if(!id||labIds_().wiki!==id&&!(labIds_().large||[]).some(x=>x.id===id))throw Error('Wrong test wiki');
 const m=dockMediaPrototypeMetadata_(id);
 if(m.trashed||m.shared!==false||m.driveId||m.mimeType!=='text/html'||!m.parents||m.parents[0]!==labIds_().folder)throw Error('Invalid test wiki');
 return id;
}
function labCreate_ (data){
 return dockMediaPrototypeJson_(dockMediaPrototypeRequest_('https://www.googleapis.com/drive/v3/files',{method:'post',contentType:'application/json',payload:JSON.stringify(data)}),[200]).id;
}
function labOpen(){
 labOwner_();
 const lock=LockService.getUserLock();
 if(!lock.tryLock(5000))throw Error('Busy');
 try{
  const ids=labIds_(),save=()=>PropertiesService.getUserProperties().setProperty(LAB_KEY,JSON.stringify(ids));
  if(!ids.folder){
   ids.folder=labCreate_({name:'TiddlyDock Media Lab '+LAB_KEY.slice(-6),mimeType:'application/vnd.google-apps.folder'});
   save();
  }
  dockMediaPrototypeFolder_(ids.folder);
  if(!ids.wiki){
   ids.wiki=labCreate_({name:'Media Lab.html',mimeType:'text/html',parents:[ids.folder]});
   save();
   labWiki_(ids.wiki);
   dockDriveRequest_(ids.wiki,'upload',LAB_SEED);
  }
  const opened=dockOpenWiki_({fileId:labWiki_(ids.wiki),plain:true});
  if(!opened.ok||opened.kind!=='tiddlywiki')throw Error('Cannot load lab');
  return opened.data;
 }finally{lock.releaseLock();}
}
// Large wikis: see experiments/large-wiki. They live in the same private folder.
function labLargeList(){return labIds_().large||[];}
function labLargeRemember_(result){
 if(!result||!result.created)return;
 const lock=LockService.getUserLock();if(!lock.tryLock(5000))throw Error('Busy');
 try{
  const ids=labIds_();ids.large=(ids.large||[]).filter(x=>x.id!==result.fileId).concat({id:result.fileId,name:result.name}).slice(-20);
  PropertiesService.getUserProperties().setProperty(LAB_KEY,JSON.stringify(ids));
 }finally{lock.releaseLock();}
}
function labLargeCreate(request){
 const folder=labIds_().folder;if(!folder)throw Error('Åbn medietesten én gang først.');
 const made=dockLargeCreate_(dockMediaPrototypeFolder_(folder),request);labLargeRemember_(made.result);return made;
}
function labLargeCommit(request){labOwner_();const made=dockLargeCommitPrototype_(request);labLargeRemember_(made.result);return made;}
function labLargeOpen(request){return dockLargeOpen_(labWiki_(dockFileId_(request&&request.fileId)));}
function doGet(){
 labOwner_();
 return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><h2>TiddlyDock Media Lab '+LAB_KEY.slice(-6)+'</h2><button onclick="start(this)">Opret eller genåbn privat testwiki</button><p></p><section id="large"></section><script>'+LAB_START+'</script><script>function start(b){b.disabled=true;google.script.run.withSuccessHandler(function(html){document.open();document.write(html);document.close()}).withFailureHandler(function(e){document.querySelector("p").textContent=e.message}).labOpen()}</script>').setTitle('TiddlyDock Media Lab');
}
