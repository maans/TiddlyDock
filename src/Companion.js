/** Native Google Docs launchers. HTML is imported through drive.file, without Docs-wide access. */
const DOCK_COMPANION_FIELDS='id,name,mimeType,trashed,parents,appProperties';
function dockEscapeHtml_(value) {return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function dockCompanionReceipt_(doc,fileId) {
  if(!doc||doc.trashed||doc.mimeType!=='application/vnd.google-apps.document'||doc.appProperties?.tiddlyDockTarget!==fileId)throw Error('Drev har ikke bekræftet Åbn-dokumentet.');
  return {ok:true,id:dockFileId_(doc.id),name:String(doc.name||'Åbn'),url:'https://docs.google.com/document/d/'+encodeURIComponent(doc.id)+'/edit'};
}
function dockCompanionFind_(fileId) {
  const query="trashed = false and mimeType = 'application/vnd.google-apps.document' and appProperties has { key='tiddlyDockTarget' and value='"+fileId+"' }";
  const result=dockCreateFetch_('drive/v3/files?spaces=drive&supportsAllDrives=true&includeItemsFromAllDrives=true&pageSize=100&q='+encodeURIComponent(query)+'&fields='+
    encodeURIComponent('files('+DOCK_COMPANION_FIELDS+'),nextPageToken,incompleteSearch'));
  if(result.status!==200||!Array.isArray(result.data?.files)||result.data.incompleteSearch)throw Error('Drev kunne ikke kontrollere Åbn-dokumentet. Prøv igen.');
  const found=result.data.files.find(doc=>!doc.trashed&&doc.appProperties?.tiddlyDockTarget===fileId);
  if(!found&&result.data.nextPageToken)throw Error('Drev kunne ikke afslutte kontrollen af Åbn-dokumentet.');
  return found||null;
}
function dockCompanionPost_(fileId,name,parent) {
  const target=olavWebAppUrl_()+'?fileId='+encodeURIComponent(fileId);
  const meta={name:'Åbn '+name,mimeType:'application/vnd.google-apps.document',appProperties:{tiddlyDockTarget:fileId}};
  if(parent)meta.parents=[parent];
  const html='<!doctype html><html><head><meta charset="utf-8"></head><body><h1>'+dockEscapeHtml_(meta.name)+
    '</h1><p><a href="'+dockEscapeHtml_(target)+'">Åbn '+dockEscapeHtml_(name)+' i TiddlyDock</a></p>'+
    '<p>Åbner den gemte HTML-fil. Brug en Google-konto med adgang til filen.</p>'+
    // The people who receive the folder open this document first.
    '<h2>Når du deler med andre</h2>'+
    '<p>Læg filen i en mappe på Drev, og del mappen i stedet for kun filen. Så er billeder, lyd og andre filer i mappen delt med de samme personer. Vælg Redaktør til dem, der skal kunne skrive.</p>'+
    '<p>En fil fra et andet sted på dit Drev skal du dele særskilt eller flytte til mappen.</p>'+
    '<p>Første gang en person åbner filen, skal den vælges i Googles vindue. Er den ikke på listen, er den ikke delt med personen.</p></body></html>';
  const boundary='dock_entry_'+Utilities.getUuid();
  const payload='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+
    '\r\n--'+boundary+'\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n'+html+'\r\n--'+boundary+'--';
  return dockCreateFetch_('upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields='+encodeURIComponent(DOCK_COMPANION_FIELDS),
    {method:'post',contentType:'multipart/related; boundary='+boundary,payload});
}
function dockEnsureCompanion(request) {
  const fileId=dockFileId_(request&&request.fileId),props=dockCreateProperties_(),key='dock-entry:'+fileId;
  const claim=dockClaim_('entry:'+fileId,'Drev er optaget. Prøv genvejen igen.');
  try {
    const source=dockMetadata_(dockDriveRequest_(fileId,'metadata'),fileId);
    let saved;try {saved=JSON.parse(props.getProperty(key)||'null');}catch(_){}
    if(saved?.id) {
      const existing=dockCreateFetch_('drive/v3/files/'+encodeURIComponent(dockFileId_(saved.id))+'?supportsAllDrives=true&fields='+encodeURIComponent(DOCK_COMPANION_FIELDS));
      if(existing.status===200&&!existing.data?.trashed)return dockCompanionReceipt_(existing.data,fileId);
      if(existing.status!==404&&!(existing.status===200&&existing.data?.trashed))throw Error('Drev kunne ikke kontrollere Åbn-dokumentet.');
      saved=null;
    }
    const found=dockCompanionFind_(fileId);
    if(found){const receipt=dockCompanionReceipt_(found,fileId);props.setProperty(key,JSON.stringify({id:receipt.id}));return receipt;}
    // Google Docs cannot use pre-generated IDs. After an uncertain POST, search
    // for its app-owned marker rather than risk creating a duplicate document.
    if(saved?.pending)return {ok:false,pending:true,message:'Åbn-dokumentet afventer bekræftelse fra Drev. Prøv genvejen igen.'};
    const name=String(source.name||'HTML-fil').replace(/\.(?:html?|xhtml)$/i,'');
    props.setProperty(key,JSON.stringify({pending:true,at:Date.now()}));
    let result=dockCompanionPost_(fileId,name,source.parents?.[0]);
    // A definite folder denial created nothing. Use this user's My Drive.
    if((result.status===403||result.status===404)&&source.parents?.[0])result=dockCompanionPost_(fileId,name,null);
    if(result.status<200||result.status>=300) {
      if(result.status>=400&&result.status<500){props.setProperty(key,'null');throw Error('Drev kunne ikke oprette Åbn-dokumentet. Prøv genvejen igen.');}
      throw Error('Åbn-dokumentet afventer bekræftelse fra Drev. Prøv genvejen igen.');
    }
    const receipt=dockCompanionReceipt_(result.data,fileId);
    props.setProperty(key,JSON.stringify({id:receipt.id}));return receipt;
  } finally {claim.release();}
}

function dockRecentFiles() {
  const props=dockCreateProperties_();let items=[];
  try {items=JSON.parse(props.getProperty('dock-recent-v1')||'[]');}catch(_){}
  return {account:dockUser_(),items:(Array.isArray(items)?items:[]).filter(x=>x&&/^[A-Za-z0-9_-]{10,200}$/.test(x.fileId||'')).slice(0,20).map(x=>
    Object.assign({},x,{url:dockAccountUrl_()+'&fileId='+encodeURIComponent(x.fileId)}))};
}
function dockRememberFile_(fileId,name,kind,created) {
  const lock=LockService.getUserLock();if(!lock.tryLock(5000))return;
  try {
    const props=dockCreateProperties_();let items=[];
    try {items=JSON.parse(props.getProperty('dock-recent-v1')||'[]');}catch(_){}
    if(!Array.isArray(items))items=[];
    const old=items.find(x=>x.fileId===fileId)||{};
    const entry={fileId,name:String(name||'HTML-fil').slice(0,100),kind:kind||old.kind||'html',created:!!(created||old.created),openedAt:new Date().toISOString()};
    items=[entry,...items.filter(x=>x.fileId!==fileId)].slice(0,20);
    while(dockUtf8Size_(JSON.stringify(items))>8000&&items.length>1)items.pop();
    props.setProperty('dock-recent-v1',JSON.stringify(items));
  } finally {lock.releaseLock();}
}

/** Every HTML file this user has opened or created with TiddlyDock, newest first.
 * The stored history holds only 20; Drive lists the rest through drive.file, which
 * shows an app nothing but the files it was given. Names and links only. */
const DOCK_WIKI_LIST_MAX=1000;
function dockWikiList(request) {
  dockSessionFile_(request&&request.session);
  const found=new Map(),base=olavWebAppUrl_()+'?fileId=';let complete=false,page='';
  for(const x of dockRecentFiles().items)found.set(x.fileId,{name:x.name,opened:x.openedAt||''});
  const query="trashed = false and (mimeType = 'text/html' or mimeType = 'application/xhtml+xml')",listed=new Set();
  for(let i=0;i<10&&listed.size<DOCK_WIKI_LIST_MAX;i++) {
    const result=dockCreateFetch_('drive/v3/files?spaces=drive&supportsAllDrives=true&includeItemsFromAllDrives=true&pageSize=1000&q='+encodeURIComponent(query)+
      '&fields='+encodeURIComponent('files(id,name,viewedByMeTime),nextPageToken,incompleteSearch')+(page?'&pageToken='+encodeURIComponent(page):''));
    if(result.status!==200||!Array.isArray(result.data?.files))break;
    for(const file of result.data.files) {
      if(!/^[A-Za-z0-9_-]{10,200}$/.test(file.id||''))continue;
      listed.add(file.id);
      // Drive has the current name; the history knows when TiddlyDock opened it.
      found.set(file.id,{name:String(file.name||'HTML-fil'),opened:found.get(file.id)?.opened||file.viewedByMeTime||''});
    }
    page=result.data.nextPageToken||'';
    if(!page){complete=!result.data.incompleteSearch;break;}
  }
  // A complete answer also tells which files in the history are gone.
  const items=Array.from(found,([fileId,x])=>({fileId,name:x.name.slice(0,200),opened:x.opened,url:base+encodeURIComponent(fileId)}))
    .filter(x=>!complete||listed.has(x.fileId)).sort((a,b)=>a.opened<b.opened?1:a.opened>b.opened?-1:0);
  return {ok:true,complete:complete&&items.length<=DOCK_WIKI_LIST_MAX,items:items.slice(0,DOCK_WIKI_LIST_MAX)};
}
