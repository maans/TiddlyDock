/** Generic per-user, per-tab sessions. Tokens are never part of the saved wiki. */
function dockUser_() {
  const email=String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!email) throw new Error('Log ind med den Google-konto, der skal åbne wikien.');
  return email;
}
function dockAccountUrl_(account) {
  const url=olavWebAppUrl_();
  return url+(url.indexOf('?')<0?'?':'&')+'authuser='+encodeURIComponent(account || dockUser_());
}
function dockAccountSwitchUrl_(resume) {
  // The account chooser must return to the deployment without pinning a domain
  // or a browser-specific numeric account slot. Keep session links unchanged.
  const url=olavWebAppUrl_().replace(/^https:\/\/script\.google\.com\/.*?\/s\/([A-Za-z0-9_-]+)\/(exec|dev)(?:[?#].*)?$/,
    'https://script.google.com/macros/s/$1/$2');
  return 'https://accounts.google.com/AccountChooser?continue='+encodeURIComponent(url+'?'+resume);
}
function dockSessionSecret_() {
  const props=PropertiesService.getScriptProperties();
  let secret=props.getProperty('TIDDLYDOCK_SESSION_SECRET');
  if (secret) return secret;
  const lock=LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error('Forbindelsen er optaget. Prøv igen.');
  try {
    secret=props.getProperty('TIDDLYDOCK_SESSION_SECRET');
    if (!secret) {
      secret=Utilities.getUuid()+Utilities.getUuid();
      props.setProperty('TIDDLYDOCK_SESSION_SECRET',secret);
    }
    return secret;
  } finally {lock.releaseLock();}
}
function dockSign_(body) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body,dockSessionSecret_()));
}
function dockIssueSession_(fileId) {
  const body=Utilities.base64EncodeWebSafe(JSON.stringify({version:1,fileId:dockFileId_(fileId),
    user:dockHash_(Utilities.newBlob(dockUser_()).getBytes()),expires:Date.now()+86400000,nonce:Utilities.getUuid()}));
  return body+'.'+dockSign_(body);
}
function dockSessionFile_(token) {
  if (typeof token!=='string' || token.length>3000) throw new Error('Ugyldig wiki-session. Genindlæs siden.');
  const parts=token.split('.');
  if (parts.length!==2) throw new Error('Ugyldig wiki-session. Genindlæs siden.');
  const expected=dockSign_(parts[0]);
  let different=expected.length^parts[1].length;
  for(let i=0;i<expected.length;i++) different|=expected.charCodeAt(i)^(parts[1].charCodeAt(i)||0);
  if (different) throw new Error('Wiki-sessionen kunne ikke bekræftes. Genindlæs siden.');
  let data;
  try {data=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8'));}
  catch (_) {throw new Error('Ugyldig wiki-session. Genindlæs siden.');}
  if (!data || data.version!==1 || !Number.isSafeInteger(data.expires) || data.expires<=Date.now() ||
      data.user!==dockHash_(Utilities.newBlob(dockUser_()).getBytes())) {
    throw new Error('Wiki-sessionen er udløbet eller tilhører en anden konto. Hent en lokal kopi, og genindlæs siden.');
  }
  return dockFileId_(data.fileId);
}
function dockSaveSession(request) {
  if (!request) throw new Error('Mangler wiki-session.');
  const started=Date.now(),fileId=dockSessionFile_(request.session),sessionMs=Date.now()-started;
  const result=dockSaveWiki(Object.assign({},request,{fileId}));
  if(result.metrics && result.metrics.timings) {result.metrics.timings.sessionMs=sessionMs;result.metrics.timings.applicationMs=Date.now()-started;}
  return result;
}
function dockPickerConfig() {
  dockUser_();
  const props=PropertiesService.getScriptProperties();
  const projectNumber=String(props.getProperty('TIDDLYDOCK_GCP_PROJECT_NUMBER')||props.getProperty('OLAV_GCP_PROJECT_NUMBER')||'').trim();
  const apiKey=String(props.getProperty('TIDDLYDOCK_PICKER_API_KEY')||props.getProperty('OLAV_PICKER_API_KEY')||'').trim();
  if (!/^\d+$/.test(projectNumber)||!/^AIza[\w-]{25,}$/.test(apiKey)) {
    throw new Error('Google-filvælgeren mangler opsætning. Du kan åbne en fil via dens link, hvis TiddlyDock allerede har adgang.');
  }
  return {projectNumber,apiKey,oauthToken:ScriptApp.getOAuthToken()};
}
function dockWikiSourceTitles_(html) {
  // Match standard JSON stores, skipping comments and raw script/style text.
  // Parse each store once. TiddlyWiki rejects a whole store when any record has
  // a non-string field, so accepting only its valid records would hide data loss.
  const tokens=/<!--[\s\S]*?-->|<(script|style|textarea|title|noscript)\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/\1\s*>|<[^>]+>/gi;
  const titles=Object.create(null);
  let found=false,token,templateDepth=0;
  while((token=tokens.exec(html))) {
    if(!token[1]) {
      if(/^<template\b/i.test(token[0]))templateDepth++;
      else if(/^<\/template\s*>/i.test(token[0]))templateDepth=Math.max(0,templateDepth-1);
      continue;
    }
    if(templateDepth || token[1].toLowerCase()!=='script')continue;
    const attrs=Object.create(null),pattern=/([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let attr;
    while((attr=pattern.exec(token[2]))) {
      const name=attr[1].toLowerCase();
      if(!Object.prototype.hasOwnProperty.call(attrs,name))attrs[name]=attr[2]??attr[3]??attr[4]??'';
    }
    if(!/(?:^|\s)tiddlywiki-tiddler-store(?:\s|$)/.test(attrs.class||'') || attrs.type!=='application/json')continue;
    found=true;
    let data;
    try {data=JSON.parse(token[3]);}catch(_) {throw new Error('Dette ligner ikke en komplet TiddlyWiki. Intet er skrevet.');}
    const records=Array.isArray(data)?data:[data];
    for(const record of records) {
      if(!record || typeof record!=='object' || !Object.prototype.hasOwnProperty.call(record,'title') ||
          Object.keys(record).some(field=>typeof record[field]!=='string' || /[\x00-\x1F]/.test(field))) {
        throw new Error('Dette ligner ikke en komplet TiddlyWiki. Intet er skrevet.');
      }
      const title=record.title;
      if(title==='$:/StoryList' || title==='$:/HistoryList' || title==='$:/UploadName' ||
          title.indexOf('$:/state/')===0 || title.indexOf('$:/temp/')===0)continue;
      titles[title]=true;
    }
  }
  // Legacy/non-JSON stores keep their existing opening behavior.
  return found?Object.keys(titles):null;
}
function dockPrepareHtml_(blob,context) {
  const html=blob.getDataAsString('UTF-8');
  dockCheckHtml_(html);
  if (!/<\/head\s*>/i.test(html)) throw new Error('Wikien mangler et afsluttet head-element.');
  const serialized=JSON.stringify(context).replace(/</g,'\\u003c');
  // No legacy opening token: the known embedded controller stays inactive.
  const injected='<script>window.__TIDDLYDOCK_CONTEXT__='+serialized+';'+
    dockBrowserScript_().replace(/<\/script/gi,'<\\/script')+'<\/script>';
  return html.replace(/<\/head\s*>/i,injected+'</head>');
}
function dockOpenWiki(request) {
  dockUser_();
  const fileId=dockFileId_(request && request.fileId),started=Date.now(),timings={};
  try {
    const meta=dockMetadata_(dockDriveRequest_(fileId,'metadata'),fileId);
    timings.metadataMs=Date.now()-started;
    // Explicit copy requests are independent of write permission. Fail closed before reading the file.
    const copyOnly=request.copy===true;
    if(copyOnly && meta.capabilities?.canCopy!==true)throw new Error('Drev tillader ikke kopiering af denne fil.');
    const contentStarted=Date.now(),blob=dockReadWikiBlob_(fileId);
    const source=blob.getDataAsString('UTF-8'),sourceBytes=dockUtf8Size_(source),baseSha=dockHash_(source);
    // Matching Drive SHA proves UTF-8 round-tripping without a full Byte[].
    // Missing/stale metadata falls back to hashing the actual response bytes.
    if(dockMetadataSha_(meta)!==baseSha && dockHash_(blob.getBytes())!==baseSha) {
      throw new Error('HTML-filen er ikke gyldig UTF-8. Hent og konvertér en kopi før redigering.');
    }
    timings.contentMs=Date.now()-contentStarted;
    const prepareStarted=Date.now();
    if (sourceBytes>DOCK_MAX_WIKI_BYTES) throw new Error('HTML-filen er større end TiddlyDocks nuværende grænse på 40 MB.');
    const canEdit=!!(meta.capabilities && meta.capabilities.canEdit===true && meta.capabilities.canModifyContent===true);
    const kind=dockHtmlKind_(source);
    const sourceTiddlerTitles=kind==='tiddlywiki'?dockWikiSourceTitles_(source):null;
    // No original save session or recent-open entry during a copy request.
    if(copyOnly && kind==='tiddlywiki')dockCheckHtml_(source);
    if(!copyOnly)try {dockRememberFile_(fileId,meta.name,kind,false);}catch(_){}
    const context=!copyOnly&&kind==='tiddlywiki'?{session:dockIssueSession_(fileId),baseSha:baseSha,
      fileId,name:String(meta.name || 'wiki.html'),canEdit,waitMs:1000,account:dockUser_(),appUrl:dockAccountUrl_(),sourceTiddlerTitles}:null;
    const html=context?dockPrepareHtml_(blob,context):source;
    timings.prepareMs=Date.now()-prepareStarted;
    const transportStarted=Date.now();
    const plain=request.plain===true;
    const packed=plain?null:Utilities.gzip(Utilities.newBlob(html,'text/html','wiki.html'),'wiki.html.gz').getBytes();
    timings.compressMs=Date.now()-transportStarted;timings.totalMs=Date.now()-started;
    return {ok:true,fileId,kind,canEdit,copyOnly,name:String(meta.name||'fil.html'),timings,encoding:plain?'plain':'gzip-base64',data:plain?html:Utilities.base64Encode(packed),
      sourceBytes:sourceBytes,transportBytes:plain?dockUtf8Size_(html):packed.length};
  } catch(error) {
    if(error.dockNeedsPicker)return {ok:false,needsPicker:true};
    throw error;
  }
}


function dockReadAudio(request) {
  dockSessionFile_(request && request.session);
  const fileId = dockFileId_(request.fileId);
  const metadata = JSON.parse(dockDriveRequest_(fileId, 'metadata').getContentText('UTF-8'));
  const mimeType = String(metadata.mimeType || '');
  const size = Number(metadata.size);
  if (metadata.id !== fileId || metadata.trashed || !/^audio\/[a-z0-9.+-]+$/i.test(mimeType)) {
    throw new Error('Drev-filen er ikke en lydoptagelse.');
  }
  if (!Number.isSafeInteger(size) || size <= 0 || size > 20000000) {
    throw new Error('Lydfilen kan ikke hentes direkte. Brug Drev-afspilleren.');
  }
  const bytes = dockDriveRequest_(fileId, 'content').getBlob().getBytes();
  if (bytes.length !== size) throw new Error('Lydfilen blev ændret under hentningen. Prøv igen.');
  return {mimeType, base64: Utilities.base64Encode(bytes)};
}

// Read-only immutable media reference. Existing drive.file grant is enforced by
// Google; this does not broaden permissions or make the file public.
function dockReadMedia(request) {
  dockSessionFile_(request && request.session);
  const fileId = dockFileId_(request.fileId);
  const expected = String(request.revision || '').toLowerCase();
  const mime = String(request.mime || '');
  const size = Number(request.size);
  if (!DOCK_SHA256_PATTERN.test(expected) ||
      !(mime === 'application/pdf' || /^audio\/[a-z0-9.+-]+$/i.test(mime)) ||
      !Number.isSafeInteger(size) || size <= 0 || size > 20000000) {
    throw new Error('Ugyldig mediereference.');
  }
  const metadata = JSON.parse(dockDriveRequest_(fileId, 'metadata').getContentText('UTF-8'));
  if (metadata.id !== fileId || metadata.trashed || metadata.mimeType !== mime ||
      Number(metadata.size) !== size) throw new Error('Mediefilen matcher ikke den registrerede version.');
  const sha = dockMetadataSha_(metadata);
  if (sha && sha !== expected) throw new Error('Mediefilen er ændret. Vælg den nye version.');
  const bytes = dockDriveRequest_(fileId, 'content').getBlob().getBytes();
  if (bytes.length !== size || dockHash_(bytes) !== expected) {
    throw new Error('Mediefilen blev ændret under hentningen.');
  }
  return {mimeType:mime, revision:expected, size:size, base64:Utilities.base64Encode(bytes)};
}

