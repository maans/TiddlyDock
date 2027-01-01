/**
 * Who has the same wiki open in TiddlyDock, and has a newer version been saved?
 * Lives in the script cache for minutes: nothing in the wiki, on Drive or in a list.
 * A notice, never a lock. Names and email addresses go only between people whose opening
 * of this file was confirmed with edit access, and not from those who have hidden them.
 */
const DOCK_PRESENCE_PLACES=40,DOCK_PRESENCE_SECONDS=150;
function dockPresenceKeys_(fileId) {return Array.from({length:DOCK_PRESENCE_PLACES},(_,i)=>'dock-open:'+fileId+':'+i);}
function dockPresenceHidden_() {
  // Shown unless the user has removed the tick. When in doubt: hidden.
  try {return PropertiesService.getUserProperties().getProperty('dock-presence-hidden')==='yes';}catch(_) {return true;}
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
function dockPresenceSaved_(fileId,sha,hidden) {
  try {
    const email=dockUser_();
    CacheService.getScriptCache().put('dock-saved:'+fileId,JSON.stringify({sha,user:dockHash_(email),name:hidden?'':email,person:hidden?'':dockUserName_()}),21600);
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
  if(mine>=0)cache.put(keys[mine],JSON.stringify({tab,user:me,at:now,edit:session.edit===true,editing,
    name:shown?email:'',person:shown?dockUserName_():'',title:editing?String(request.title||'').slice(0,100):''}),DOCK_PRESENCE_SECONDS);
  // One's own closed tabs disappear a little sooner than other people's.
  // who: the same number for the same person's tabs; says nothing about the account.
  const others=places.filter(x=>x&&x.tab!==tab&&!(x.user===me&&now-x.at>75000)).map(x=>({who:places.findIndex(y=>y&&y.user===x.user),self:x.user===me,canEdit:x.edit,editing:x.editing,
    name:session.edit===true?x.name:'',person:session.edit===true?x.person||'':'',title:session.edit===true||x.user===me?x.title:''}));
  // The note tells who saved; Drive decides whether this page is really behind.
  let saved=read(savedKey),newer=null;
  if(request.check===true||saved&&saved.sha!==baseSha) {
    try {
      const sha=dockMetadataSha_(dockMetadata_(dockDriveRequest_(fileId,'metadata'),fileId));
      if(sha&&sha!==baseSha) {
        if(!saved||saved.sha!==sha)saved={};
        newer={sha,self:saved.user===me,name:session.edit===true?saved.name||'':'',person:session.edit===true?saved.person||'':''};
      } else if(sha&&saved&&saved.sha!==sha)cache.remove(savedKey);
    } catch(_) {}
  }
  return {ok:true,others,newer};
}
