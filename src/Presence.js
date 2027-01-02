/**
 * Who has the same wiki open in TiddlyDock, and has a newer version been saved?
 * Lives in the script cache for minutes: nothing in the wiki, on Drive or in a list.
 * A notice, never a lock. Names and email addresses go only between people whose opening
 * of this file was confirmed with edit access, and not from those who have hidden them.
 */
const DOCK_PRESENCE_PLACES=40,DOCK_PRESENCE_SECONDS=150;
function dockPresenceKeys_(fileId) {return Array.from({length:DOCK_PRESENCE_PLACES},(_,i)=>'dock-open:'+fileId+':'+i);}
// One read of the user's own settings when a wiki opens. In doubt: hidden.
function dockUserChoices_(fileId) {
  try {
    const all=PropertiesService.getUserProperties().getProperties();
    return {presenceHidden:all['dock-presence-hidden']==='yes',backups:dockBackupList_(all[dockBackupKey_(fileId)]).map(x=>({tab:x.tab,at:x.at,count:x.count}))};
  } catch(_) {return {presenceHidden:true,backups:[]};}
}
// The user's own name as Drive knows it. drive.file is enough; no profile scope.
function dockUserName_() {
  let cache=null;
  try {
    cache=CacheService.getUserCache();const known=cache.get('dock-user-name');if(known!==null)return known;
    const response=UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/about?fields='+encodeURIComponent('user(displayName)'),
      {method:'get',muteHttpExceptions:true,headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}});
    const name=response.getResponseCode()===200?String(JSON.parse(response.getContentText('UTF-8')).user?.displayName||'').trim().slice(0,80):'';
    cache.put('dock-user-name',name,name?21600:600);return name;
  } catch(_) {try {cache.put('dock-user-name','',600);}catch(_) {}return '';}
}
function dockSetPresenceHidden(request) {
  const fileId=dockSessionFile_(request&&request.session);
  PropertiesService.getUserProperties().setProperty('dock-presence-hidden',request.hidden===true?'yes':'no');
  if(request.hidden===true)try {
    // Also where the address was already noted for this wiki.
    const cache=CacheService.getScriptCache(),me=dockHash_(dockUser_()),places=dockPresenceKeys_(fileId),saved='dock-saved:'+fileId;
    const stored=cache.getAll(places.concat(saved))||{};
    Object.keys(stored).forEach(key=>{
      const note=JSON.parse(stored[key]);
      if(note.user===me&&note.name)cache.put(key,JSON.stringify(Object.assign(note,{name:'',person:''})),key===saved?21600:DOCK_PRESENCE_SECONDS);
    });
  } catch(_) {}
  return {ok:true};
}
// Called after a confirmed save. Must never make that save look failed.
// messages: new comments in that save, so others hear of them before they fetch anything.
function dockPresenceSaved_(fileId,sha,hidden,messages) {
  try {
    const email=dockUser_(),cache=CacheService.getScriptCache(),key='dock-saved:'+fileId;
    const text=x=>String(x||'').slice(0,100),added=(Array.isArray(messages)?messages:[]).slice(-10).map(x=>({id:text(x&&x.id),by:text(x&&x.by),to:text(x&&x.to)})).filter(x=>x.id&&x.to);
    let before=[];try {before=JSON.parse(cache.get(key)||'null')?.messages||[];}catch(_) {}
    cache.put(key,JSON.stringify({sha,messages:before.concat(added).slice(-10),user:dockHash_(email),name:hidden?'':email,person:hidden?'':dockUserName_(),at:Date.now()}),21600);
  } catch(_) {}
}
function dockPresence(request) {
  const session=dockSessionData_(request&&request.session),fileId=dockFileId_(session.fileId),tab=String(request.tab||'');
  const baseSha=String(request.baseSha||'');
  if(!/^[A-Za-z0-9-]{16,40}$/.test(tab)||!DOCK_SHA256_PATTERN.test(baseSha))throw new Error('Ugyldig forespørgsel.');
  const email=dockUser_(),me=dockHash_(email),now=Date.now(),cache=CacheService.getScriptCache();
  const keys=dockPresenceKeys_(fileId),savedKey='dock-saved:'+fileId;
  const stored=cache.getAll(keys.concat(savedKey))||{};
  const read=key=>{try {return JSON.parse(stored[key]||'null');}catch(_) {return null;}};
  const places=keys.map(read).map(x=>x&&now-x.at<DOCK_PRESENCE_SECONDS*1000?x:null);
  // Two arriving at once may take the same place; the next call finds a free one.
  let mine=places.findIndex(x=>x&&x.tab===tab);if(mine<0)mine=places.indexOf(null);
  const editing=session.edit===true&&request.editing===true,shown=session.edit===true&&request.hidden!==true;
  // Which existing tiddlers are open for editing, and since when. The first one there
  // is told apart from those who come later.
  const before=mine>=0&&places[mine]&&places[mine].tab===tab&&places[mine].titles||[];
  const titles=!editing||!Array.isArray(request.titles)?[]:request.titles.slice(0,6).map(x=>{const t=String(x).slice(0,100),old=before.find(y=>y.t===t);return {t,s:old?old.s:now};});
  if(mine>=0)cache.put(keys[mine],JSON.stringify({tab,user:me,at:now,edit:session.edit===true,editing,
    name:shown?email:'',person:shown?dockUserName_():'',title:editing?String(request.title||'').slice(0,100):'',titles}),DOCK_PRESENCE_SECONDS);
  // One's own closed tabs disappear a little sooner than other people's.
  // who: the same number for the same person's tabs; says nothing about the account.
  const first=(x,t)=>{const m=titles.find(y=>y.t===t.t);return !!m&&(t.s<m.s||t.s===m.s&&x.tab<tab);};
  const others=places.filter(x=>x&&x.tab!==tab&&!(x.user===me&&now-x.at>75000)).map(x=>({who:places.findIndex(y=>y&&y.user===x.user),self:x.user===me,canEdit:x.edit,editing:x.editing,
    name:session.edit===true?x.name:'',person:session.edit===true?x.person||'':'',title:session.edit===true||x.user===me?x.title:'',
    titles:session.edit===true?(x.titles||[]).map(t=>({title:t.t,first:first(x,t)})):[]}));
  // A note written after this page got its version means a newer one: no call to Drive.
  // Changes made outside TiddlyDock are only found now and then, and always when saving.
  let saved=read(savedKey),newer=null;
  if(saved&&saved.sha!==baseSha&&saved.at>Number(request.baseAt||Infinity)) {
    newer={sha:saved.sha,messages:saved.messages||[],self:saved.user===me,name:session.edit===true?saved.name||'':'',person:session.edit===true?saved.person||'':''};
  } else if(request.check===true) {
    try {
      const sha=dockMetadataSha_(dockMetadata_(dockDriveRequest_(fileId,'metadata'),fileId));
      if(sha&&sha!==baseSha) {
        if(!saved||saved.sha!==sha)saved={};
        newer={sha,messages:saved.messages||[],self:saved.user===me,name:session.edit===true?saved.name||'':'',person:session.edit===true?saved.person||'':''};
      } else if(sha&&saved&&saved.sha!==sha)cache.remove(savedKey);
    } catch(_) {}
  }
  return {ok:true,others,newer,me:shown?dockUserName_():''};
}
