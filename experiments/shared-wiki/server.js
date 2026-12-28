// One shared test wiki for exactly two accounts. LAB_USERS and LAB_PAGE come from
// the build. The owner shares the folder on Drive; this code never changes sharing.
function labUser_(){
 const index=LAB_USERS.indexOf(dockHash_(dockUser_()));
 if(index<0)throw Error('Denne konto er ikke med i testen.');
 return {owner:index===0};
}
function labOwner_(){labUser_();} // called by the shared build steps: both accounts
function labIds_(){labUser_();return JSON.parse(PropertiesService.getScriptProperties().getProperty(LAB_KEY)||'{}');}
function labWiki_(id){
 if(!id||labIds_().wiki!==id)throw Error('Wrong test wiki');
 return id;
}
function sharedCreate_(data){
 return dockMediaPrototypeJson_(dockMediaPrototypeRequest_('https://www.googleapis.com/drive/v3/files',{method:'post',contentType:'application/json',payload:JSON.stringify(data)}),[200]).id;
}
function sharedSetup(){
 if(!labUser_().owner)throw Error('Kun ejeren kan oprette testwikien.');
 const lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw Error('Optaget. Prøv igen.');
 try{
  const ids=labIds_(),save=()=>PropertiesService.getScriptProperties().setProperty(LAB_KEY,JSON.stringify(ids));
  if(!ids.folder){ids.folder=sharedCreate_({name:'TiddlyDock delt wiki '+LAB_KEY.slice(-6),mimeType:'application/vnd.google-apps.folder'});save();}
  if(!ids.wiki){ids.wiki=sharedCreate_({name:'Delt testwiki.html',mimeType:'text/html',parents:[ids.folder]});save();}
  if(!ids.ready){dockDriveRequest_(ids.wiki,'upload',LAB_SEED);ids.ready=true;save();}
 }finally{lock.releaseLock();}
 return sharedState_();
}
function sharedState_(){const ids=labIds_();return {owner:labUser_().owner,ready:ids.ready===true,folder:ids.folder||null,wiki:ids.wiki||null};}
function sharedOpen(){
 const state=sharedState_();if(!state.ready)return state;
 const opened=dockOpenWiki_({fileId:labWiki_(state.wiki),plain:true});
 if(opened.needsPicker)return {...state,needsPicker:true};
 if(!opened.ok||opened.kind!=='tiddlywiki')throw Error('Wikien kunne ikke åbnes.');
 return {...state,html:opened.data};
}
function doGet(){
 try{labUser_();}catch(error){return HtmlService.createHtmlOutput('<p>'+error.message+'</p>').setTitle('Delt wiki');}
 return HtmlService.createHtmlOutput(LAB_PAGE.replace('SHARED_STATE',()=>JSON.stringify(sharedState_()))).setTitle('TiddlyDock delt wiki');
}
