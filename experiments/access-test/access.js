// Two-account test: what does drive.file let a second person see before and after
// selecting a shared folder or single files in Google Picker? No wiki, no media.
// ACCESS_USERS (SHA-256 of the allowed addresses) and ACCESS_KEY come from the build.
function accessUser_(){
 const user=String(Session.getEffectiveUser().getEmail()||'').trim().toLowerCase();
 const hash=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,user,Utilities.Charset.UTF_8).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
 const index=user?ACCESS_USERS.indexOf(hash):-1;
 if(index<0)throw Error('Denne konto er ikke med i testen.');
 return {owner:index===0};
}
function accessState_(){return JSON.parse(PropertiesService.getScriptProperties().getProperty(ACCESS_KEY)||'{"folder":null,"files":[]}');}
function accessSave_(state){PropertiesService.getScriptProperties().setProperty(ACCESS_KEY,JSON.stringify(state));}
function accessDrive_(url,options){
 return UrlFetchApp.fetch('https://www.googleapis.com/'+url,{...(options||{}),muteHttpExceptions:true,headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}});
}
function accessCreate_(meta,text){
 const made=accessDrive_('drive/v3/files?fields=id',{method:'post',contentType:'application/json',payload:JSON.stringify(meta)});
 if(made.getResponseCode()!==200)throw Error('Drev kunne ikke oprette testfilen (HTTP '+made.getResponseCode()+').');
 const id=JSON.parse(made.getContentText()).id;
 if(text!==undefined){
  const sent=accessDrive_('upload/drive/v3/files/'+id+'?uploadType=media',{method:'patch',contentType:'text/plain; charset=utf-8',payload:text});
  if(sent.getResponseCode()!==200)throw Error('Testfilen blev ikke skrevet (HTTP '+sent.getResponseCode()+').');
 }
 return id;
}
function accessExists_(id){
 const r=accessDrive_('drive/v3/files/'+id+'?fields=id,trashed');
 if(r.getResponseCode()===404)return false;
 if(r.getResponseCode()!==200)throw Error('Drev svarede ikke (HTTP '+r.getResponseCode()+').');
 return JSON.parse(r.getContentText()).trashed!==true;
}
function accessOwner_(change){
 if(!accessUser_().owner)throw Error('Kun ejeren kan oprette testfiler.');
 const lock=LockService.getScriptLock();if(!lock.tryLock(5000))throw Error('Optaget. Prøv igen.');
 try{const state=accessState_();change(state);return accessMeasure();}finally{lock.releaseLock();}
}
function accessSetup(){
 return accessOwner_(state=>{
  // A test folder that was deleted on Drive is replaced by a new one.
  if(state.folder&&!accessExists_(state.folder)){state.folder=null;state.files=[];}
  if(!state.folder){state.folder=accessCreate_({name:'TiddlyDock delingstest '+ACCESS_KEY.slice(-6),mimeType:'application/vnd.google-apps.folder'});accessSave_(state);}
  while(state.files.length<2){
   const name='Lavet af TiddlyDock '+(state.files.length+1)+'.txt';
   state.files.push({id:accessCreate_({name,mimeType:'text/plain',parents:[state.folder]},'Testfil uden personlige oplysninger.'),name});accessSave_(state);
  }
 });
}
function accessAddLater(){
 return accessOwner_(state=>{
  if(!state.folder)throw Error('Opret testmappen først.');
  if(state.files.length>=12)throw Error('Der er testfiler nok.');
  const name='Tilføjet senere '+(state.files.length-1)+'.txt';
  state.files.push({id:accessCreate_({name,mimeType:'text/plain',parents:[state.folder]},'Testfil uden personlige oplysninger.'),name});accessSave_(state);
 });
}
// Read only. Reports HTTP codes for the test's own files and what a listing of the
// test folder returns for this account.
function accessMeasure(){
 const me=accessUser_(),state=accessState_(),out={owner:me.owner,folder:state.folder,folderCode:null,files:[],listed:null};
 if(!state.folder)return out;
 out.folderCode=accessDrive_('drive/v3/files/'+state.folder+'?fields=id').getResponseCode();
 out.files=state.files.map(f=>({id:f.id,name:f.name,info:accessDrive_('drive/v3/files/'+f.id+'?fields=id').getResponseCode(),content:accessDrive_('drive/v3/files/'+f.id+'?alt=media').getResponseCode()}));
 const list=accessDrive_('drive/v3/files?pageSize=50&fields=files(id,name)&q='+encodeURIComponent("'"+state.folder+"' in parents and trashed=false"));
 out.listCode=list.getResponseCode();
 if(out.listCode===200){
  const known=state.files.map(f=>f.id),found=JSON.parse(list.getContentText()).files||[];
  out.listed=found.map(f=>({name:f.name,known:known.includes(f.id),content:known.includes(f.id)?null:accessDrive_('drive/v3/files/'+f.id+'?alt=media').getResponseCode()}));
 }
 return out;
}
function accessPicker(){
 accessUser_();
 const props=PropertiesService.getScriptProperties(),state=accessState_();
 const projectNumber=String(props.getProperty('TIDDLYDOCK_GCP_PROJECT_NUMBER')||props.getProperty('OLAV_GCP_PROJECT_NUMBER')||'').trim();
 const apiKey=String(props.getProperty('TIDDLYDOCK_PICKER_API_KEY')||props.getProperty('OLAV_PICKER_API_KEY')||'').trim();
 if(!projectNumber||!apiKey)throw Error('Filvælgeren er ikke sat op.');
 if(!state.folder)throw Error('Ejeren skal oprette testmappen først.');
 return {projectNumber,apiKey,oauthToken:ScriptApp.getOAuthToken(),folder:state.folder};
}
function doGet(){
 const page=HtmlService.createHtmlOutput;
 try{accessUser_();}catch(error){return page('<p>'+error.message+'</p>').setTitle('Delingstest');}
 return page(ACCESS_PAGE).setTitle('TiddlyDock delingstest').addMetaTag('viewport','width=device-width, initial-scale=1');
}
