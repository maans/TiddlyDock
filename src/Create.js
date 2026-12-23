/** New-file creation only. A reserved Drive ID makes retries safe after lost ACKs. */
const DOCK_CREATE_FIELDS='id,name,mimeType,trashed,size,sha256Checksum,parents,appProperties';

/** Fetch a public document without forwarding the signed-in user's credentials. */
function dockImportUrl_(value) {
  if(typeof value!=='string'||value.length>4096||/[\s\\\u0000-\u001f]/.test(value))throw new Error('Indsæt en offentlig HTTP- eller HTTPS-adresse til en HTML-fil.');
  const match=value.match(/^(https?):\/\/([^/?#]+)([^#]*)(?:#.*)?$/i);
  if(!match)throw new Error('Indsæt en offentlig HTTP- eller HTTPS-adresse til en HTML-fil.');
  const authority=match[2].toLowerCase(),host=authority.replace(/:(80|443)$/,'');
  if(authority.includes('@')||authority.includes('[')||host.includes(':')||
    !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(host)||
    /\.(?:localhost|local|internal|test|invalid)$/.test(host))throw new Error('Adressen skal pege på en offentlig hjemmeside.');
  return match[1].toLowerCase()+'://'+authority+(match[3]?.startsWith('?')?'/'+match[3]:(match[3]||'/'));
}
function dockImportResolve_(reference,base) {
  if(reference==='')return dockImportUrl_(base);
  if(/^https?:\/\//i.test(reference))return dockImportUrl_(reference);
  const parts=base.match(/^(https?:)\/\/([^/]+)(\/[^?]*)?(\?.*)?$/i);
  if(reference.startsWith('//'))return dockImportUrl_(parts[1]+reference);
  if(/^[a-z][a-z0-9+.-]*:/i.test(reference))throw new Error('Adressen skal pege på en offentlig hjemmeside.');
  if(reference.startsWith('?'))return dockImportUrl_(parts[1]+'//'+parts[2]+(parts[3]||'/')+reference);
  if(reference.startsWith('#'))return dockImportUrl_(base);
  const path=reference.startsWith('/')?reference:(parts[3]||'/').replace(/[^/]*$/,'')+reference;
  const [pathname,...query]=path.split('?'),segments=[];
  for(const segment of pathname.split('/')){if(segment==='..')segments.pop();else if(segment!=='.')segments.push(segment);}
  return dockImportUrl_(parts[1]+'//'+parts[2]+segments.join('/')+(query.length?'?'+query.join('?'):''));
}
function dockImportBase_(html,url) {
  const escape=value=>value.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  const tags=Array.from(html.matchAll(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<[^>]+>/gi));
  // Use the source document as the base for its existing styles, scripts and images.
  const base=tags.find(tag=>/^<base\s/i.test(tag[0])&&/\shref\s*=/i.test(tag[0]));
  if(base){
    const tag=base[0].replace(/\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i,(_,a,b,c)=>' href="'+escape(dockImportResolve_((a??b??c).replace(/&amp;/g,'&'),url))+'"');
    return html.slice(0,base.index)+tag+html.slice(base.index+base[0].length);
  }
  const head=tags.find(tag=>/^<head(?:\s|>)/i.test(tag[0]));
  if(head){const at=head.index+head[0].length;return html.slice(0,at)+'<base href="'+escape(url)+'">'+html.slice(at);}
  const root=tags.find(tag=>/^<html(?:\s|>)/i.test(tag[0]));
  const doctype=tags.find(tag=>/^<!doctype\s/i.test(tag[0]));
  const at=root?root.index+root[0].length:(doctype?doctype.index+doctype[0].length:0);
  return html.slice(0,at)+'<head><base href="'+escape(url)+'"></head>'+html.slice(at);
}
function dockImportHtml(request) {
  dockUser_();
  let url=dockImportUrl_(request&&request.url),response;
  for(let redirects=0;redirects<=5;redirects++){
    response=UrlFetchApp.fetch(url,{method:'get',followRedirects:false,muteHttpExceptions:true,
      headers:{Accept:'text/html,application/xhtml+xml'}});
    const code=response.getResponseCode(),headers=response.getAllHeaders();
    const header=name=>String(Object.entries(headers).find(([key])=>key.toLowerCase()===name)?.[1]||'');
    if([301,302,303,307,308].includes(code)){
      if(redirects===5||!header('location'))throw new Error('Hjemmesiden viderestiller for mange gange.');
      url=dockImportResolve_(header('location'),url);continue;
    }
    if(code!==200)throw new Error('Hjemmesiden kunne ikke hentes (HTTP '+code+'). Brug en offentlig HTML-adresse uden login.');
    const type=header('content-type').split(';')[0].trim().toLowerCase();
    if(type&&!['text/html','application/xhtml+xml','text/plain','application/octet-stream'].includes(type))throw new Error('Adressen returnerede ikke en HTML-fil.');
    let html=response.getContentText('UTF-8');
    if(html.includes('\uFFFD')&&dockHash_(response.getBlob().getBytes())!==dockHash_(html))throw new Error('HTML-filen er ikke gyldig UTF-8. Hent og konvertér en kopi før redigering.');
    if(dockUtf8Size_(html)>DOCK_MAX_WIKI_BYTES)throw new Error('HTML-filen er større end 40 MB.');
    const kind=dockHtmlKind_(html);
    // Standalone TiddlyWikis retain their exact bytes and native internal links.
    if(kind==='html')html=dockImportBase_(html,url);
    if(dockUtf8Size_(html)>DOCK_MAX_WIKI_BYTES)throw new Error('HTML-filen er større end 40 MB.');
    let name='Min HTML';
    try {const pathname=url.split('?')[0];name=decodeURIComponent(pathname.split('/').filter(Boolean).pop()||'Min HTML').replace(/\.x?html?$/i,'');if(/^index$/i.test(name))name=decodeURIComponent(pathname.split('/').filter(Boolean).at(-2)||name);}catch(_){}
    const plain=request.plain===true;
    const packed=plain?null:Utilities.gzip(Utilities.newBlob(html,'text/html','import.html'),'import.html.gz').getBytes();
    return {ok:true,kind,name,sourceUrl:url,size:dockUtf8Size_(html),encoding:plain?'plain':'gzip-base64',data:plain?html:Utilities.base64Encode(packed)};
  }
}
function dockCreateRequestId_(value) {
  if(typeof value!=='string'||!/^[a-f0-9-]{36}$/i.test(value))throw new Error('Ugyldig oprettelse.');
  return value;
}
function dockCreateProperties_() {dockUser_();return PropertiesService.getUserProperties();}
function dockCreateFetch_(path,options) {
  const result=UrlFetchApp.fetch('https://www.googleapis.com/'+path,Object.assign({method:'get',muteHttpExceptions:true,
    headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}},options||{}));
  const status=result.getResponseCode();let data=null;
  try {data=JSON.parse(result.getContentText('UTF-8'));}catch(_){}
  return {status,data};
}
function dockCreateGet_(id) {
  return dockCreateFetch_('drive/v3/files/'+encodeURIComponent(dockFileId_(id))+'?supportsAllDrives=true&fields='+encodeURIComponent(DOCK_CREATE_FIELDS));
}
/** Metadata only. A template never opens a session or appears in recent files. */
function dockDriveTemplate(request) {
  dockUser_();
  const fileId=dockFileId_(request&&request.fileId);
  const result=dockCreateFetch_('drive/v3/files/'+encodeURIComponent(fileId)+'?supportsAllDrives=true&fields='+
    encodeURIComponent('id,name,mimeType,trashed,size,sha256Checksum,capabilities(canCopy)'));
  if(result.status===403||result.status===404)return {ok:false,needsPicker:true};
  const meta=result.data;
  if(result.status!==200||meta?.id!==fileId||meta.trashed!==false||meta.mimeType!=='text/html') {
    throw new Error('Drev kunne ikke bekræfte en HTML-skabelon.');
  }
  if(meta.capabilities?.canCopy!==true)throw new Error('Du har ikke tilladelse til at kopiere skabelonen.');
  const size=Number(meta.size),sha=dockMetadataSha_(meta);
  if(!/^[1-9]\d*$/.test(String(meta.size))||!Number.isSafeInteger(size)||size>DOCK_MAX_WIKI_BYTES||!sha) {
    throw new Error('Skabelonen skal være på højst 40 MB og have en gyldig kontrolsum på Drev.');
  }
  const name=String(meta.name||'').trim().replace(/\.html?$/i,'').replace(/[\u0000-\u001f/\\]/g,'-').trim()||'Min wiki';
  return {ok:true,fileId,name,size,sha};
}
function dockCreationReceipt_(meta,ticket) {
  if(!meta||meta.id!==ticket.fileId||meta.trashed||meta.mimeType!=='text/html'||
    (ticket.templateId&&(meta.id===ticket.templateId||meta.appProperties?.tiddlyDockTarget!=null))||
    !Array.isArray(meta.parents)||!meta.parents.includes(ticket.folderId)||
    meta.appProperties?.tiddlyDockCreation!==ticket.requestId||meta.appProperties?.sourceSha256!==ticket.sha) {
    throw new Error('Drev har ikke bekræftet den oprettede wiki. Intet eksisterende indhold er overskrevet.');
  }
  if(!ticket.confirmedAt) {
    const confirmedSha=dockMetadataSha_(meta)||(!ticket.templateId&&dockHash_(dockReadWikiBlob_(ticket.fileId).getBytes()));
    if(confirmedSha!==ticket.sha)throw new Error('Drev har ikke bekræftet wikiens indhold. Genoptag oprettelsen.');
    ticket.confirmedAt=Date.now();dockCreateProperties_().setProperty('dock-create:'+ticket.requestId,JSON.stringify(ticket));
  }
  try {dockRememberFile_(meta.id,meta.name||ticket.name,'',true);}catch(_){}
  return {ok:true,fileId:meta.id,name:String(meta.name||ticket.name),url:dockAccountUrl_()+'&fileId='+encodeURIComponent(meta.id)};
}
function dockCreateStatus(request) {
  const requestId=dockCreateRequestId_(request&&request.requestId),properties=dockCreateProperties_();
  const raw=properties.getProperty('dock-create:'+requestId);if(!raw)return {ok:false,state:'not-started'};
  const ticket=JSON.parse(raw),result=dockCreateGet_(ticket.fileId);
  if(result.status===404)return {ok:false,state:'pending'};
  if(result.status!==200)throw new Error('Drev kunne ikke bekræfte oprettelsen. Prøv igen (HTTP '+result.status+').');
  return dockCreationReceipt_(result.data,ticket);
}
function dockCreateWiki(request) {
  const requestId=dockCreateRequestId_(request&&request.requestId),properties=dockCreateProperties_();
  const folderId=dockFileId_(request.folderId);
  let templateId,sha,html;
  if('templateId' in request||'templateSha' in request) {
    templateId=dockFileId_(request.templateId);
    sha=request.templateSha;
    if(typeof sha!=='string'||!DOCK_SHA256_PATTERN.test(sha)||'encoding' in request||'data' in request||'sourceHtml' in request) {
      throw new Error('Ugyldig skabelon. Vælg filen igen.');
    }
  } else {
    html=dockUnpack_(request);dockHtmlKind_(html);
    const size=dockUtf8Size_(html);if(size>DOCK_MAX_WIKI_BYTES)throw new Error('Wikien er for stor til oprettelse (maks. 40 MB).');
    sha=dockHash_(html);
  }
  const name=String(request.name||'Min wiki').trim().replace(/[\u0000-\u001f/\\]/g,'-').slice(0,150).replace(/\.html?$/i,'')+'.html';
  const key='dock-create:'+requestId,lock=LockService.getScriptLock();
  if(!lock.tryLock(30000))throw new Error('Drev er optaget. Prøv igen.');
  try {
    const raw=properties.getProperty(key);let ticket=raw?JSON.parse(raw):null;
    if(ticket) {
      if(ticket.templateId!==templateId||ticket.sha!==sha||ticket.folderId!==folderId||ticket.name!==name)throw new Error('Denne oprettelse har andre valg. Genoptag den oprindelige oprettelse.');
      const existing=dockCreateGet_(ticket.fileId);
      if(existing.status===200)return dockCreationReceipt_(existing.data,ticket);
      if(existing.status!==404)throw new Error('Drev kunne ikke kontrollere oprettelsen (HTTP '+existing.status+').');
      if(templateId&&ticket.confirmedAt)throw new Error('Den tidligere bekræftede kopi er ikke længere tilgængelig.');
    }
    const folder=dockCreateFetch_('drive/v3/files/'+encodeURIComponent(folderId)+'?supportsAllDrives=true&fields='+
      encodeURIComponent('id,mimeType,trashed,capabilities(canAddChildren)'));
    if(folder.status!==200||folder.data?.id!==folderId||folder.data?.trashed||
      folder.data?.mimeType!=='application/vnd.google-apps.folder'||folder.data?.capabilities?.canAddChildren!==true) {
      throw new Error('Du kan ikke oprette filer i den valgte mappe. Vælg en mappe med skriveadgang.');
    }
    // A lost acknowledgement must be recoverable even after access to the
    // template expires. Re-check the source only when a new POST is necessary.
    if(templateId) {
      const source=dockDriveTemplate({fileId:templateId});
      if(!source.ok)throw new Error('Vælg skabelonen igen i Google Drev for at give adgang.');
      if(source.sha!==sha)throw new Error('Skabelonen er ændret. Vælg den igen for at kopiere den nye version.');
    }
    if(!ticket) {
      const generated=dockCreateFetch_('drive/v3/files/generateIds?count=1&space=drive&type=files');
      const id=generated.data?.ids?.[0];
      if(generated.status!==200||!id||id===templateId)throw new Error('Drev kunne ikke reservere en ny fil.');
      ticket={fileId:dockFileId_(id),requestId,folderId,name,sha,createdAt:Date.now()};
      if(templateId)ticket.templateId=templateId;
      // Persist BEFORE sending the create or copy request. Retries reuse this ID.
      properties.setProperty(key,JSON.stringify(ticket));
    }
    const meta={id:ticket.fileId,name,mimeType:'text/html',parents:[folderId],
      appProperties:{tiddlyDockCreation:requestId,sourceSha256:sha}};
    let result;
    if(templateId) {
      // files.copy patches inherited properties. Clear the Docs launcher marker.
      meta.appProperties.tiddlyDockTarget=null;
      result=dockCreateFetch_('drive/v3/files/'+encodeURIComponent(templateId)+'/copy?supportsAllDrives=true&ignoreDefaultVisibility=true&fields='+encodeURIComponent(DOCK_CREATE_FIELDS),
        {method:'post',contentType:'application/json',payload:JSON.stringify(meta)});
    } else {
      const boundary='tiddlydock_'+Utilities.getUuid();
      const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+
        '\r\n--'+boundary+'\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n'+html+'\r\n--'+boundary+'--';
      result=dockCreateFetch_('upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields='+encodeURIComponent(DOCK_CREATE_FIELDS),
        {method:'post',contentType:'multipart/related; boundary='+boundary,payload:body});
    }
    if(result.status===409) {
      const existing=dockCreateGet_(ticket.fileId);
      if(existing.status===200)return dockCreationReceipt_(existing.data,ticket);
    }
    if(result.status<200||result.status>=300)throw new Error('Drev har ikke bekræftet oprettelsen. Genoptag for at kontrollere samme fil (HTTP '+result.status+').');
    let confirmed=result.data;
    if(!confirmed||!dockMetadataSha_(confirmed)) {
      const fetched=dockCreateGet_(ticket.fileId);if(fetched.status===200)confirmed=fetched.data;
    }
    return dockCreationReceipt_(confirmed,ticket);
  } finally {lock.releaseLock();}
}

/** Forge carries an Edition choice, never arbitrary fetch URLs or credentials. */
function dockForgeConfig_(params) {
  if(params.create!=='forge')return null;
  const editionId=String(params.edition||'');
  if(!/^[a-z0-9][a-z0-9-]{0,99}$/.test(editionId))throw new Error('Vælg en Edition på Forge.');
  return {editionId,language:/^da(?:-|$)/i.test(String(params.lang||''))?'da-DK':'en-GB'};
}

