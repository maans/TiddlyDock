/** TiddlyDock Drive storage. Client download savers are deliberately independent. */
const DOCK_MAX_WIKI_BYTES = 40000000;
const DOCK_SHA256_PATTERN = /^[0-9a-f]{64}$/;
const DOCK_METADATA_FIELDS = 'id,name,mimeType,trashed,size,sha256Checksum,version,parents,ownedByMe,capabilities(canEdit,canModifyContent)';

function dockFileId_(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{10,200}$/.test(value)) {
    throw new Error('Ugyldigt Drive-fil-ID.');
  }
  return value;
}

function dockHash_(bytes) {
  return (typeof bytes === 'string' ?
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes, Utilities.Charset.UTF_8) :
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes))
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

// Count UTF-8 bytes without materializing a multi-megabyte Apps Script Byte[].
function dockUtf8Size_(text) {
  let size=0;
  for(let i=0;i<text.length;i++) {
    const code=text.charCodeAt(i);
    if(code<128) size++;
    else if(code<2048) size+=2;
    else if(code>=0xD800 && code<=0xDBFF && i+1<text.length &&
      text.charCodeAt(i+1)>=0xDC00 && text.charCodeAt(i+1)<=0xDFFF) {size+=4;i++;}
    else size+=3;
  }
  return size;
}

function dockDriveRequest_(fileId, kind, payload, metrics) {
  dockFileId_(fileId);
  const upload = kind === 'upload';
  const media = kind === 'content';
  const url = (upload ? 'https://www.googleapis.com/upload/drive/v3/files/' :
    'https://www.googleapis.com/drive/v3/files/') + encodeURIComponent(fileId) +
    '?supportsAllDrives=true' + (upload ? '&uploadType=media' : '') +
    (media ? '&alt=media' : '&fields=' + encodeURIComponent(DOCK_METADATA_FIELDS));
  const options = {
    method: upload ? 'patch' : 'get',
    muteHttpExceptions: true,
    headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}
  };
  if (upload) {
    options.contentType = 'text/html; charset=utf-8';
    options.payload = payload;
  }
  if (metrics) {
    metrics.driveRequests++;
    if (media) metrics.fullReads++;
    if (upload) metrics.uploadedBytes += typeof payload === 'string' ? dockUtf8Size_(payload) : payload.length;
  }
  const response = UrlFetchApp.fetch(url, options);
  const code = response.getResponseCode();
  if (code === 403 || code === 404) {
    const error = new Error('Google Drev afviste adgang til den valgte fil (HTTP ' + code + ').');
    error.dockNeedsPicker = !upload;
    throw error;
  }
  if (code < 200 || code >= 300) {
    throw new Error('Google Drev afviste ' + (upload ? 'gemningen' : 'kontrollen') + ' (HTTP ' + code + ').');
  }
  return response;
}

function dockMetadata_(response, fileId) {
  let meta;
  try { meta = JSON.parse(response.getContentText('UTF-8')); }
  catch (_) { throw new Error('Google Drev returnerede ugyldige filoplysninger.'); }
  if (!meta || meta.id !== fileId || meta.trashed === true ||
      (['text/html', 'application/xhtml+xml'].indexOf(meta.mimeType) === -1 &&
       !(['application/octet-stream','text/plain'].includes(meta.mimeType)&&/\.(?:html?|xhtml)$/i.test(meta.name||'')))) {
    throw new Error('Google Drev bekræftede ikke den valgte HTML-fil.');
  }
  return meta;
}

function dockMetadataSha_(meta) {
  const sha = typeof meta.sha256Checksum === 'string' ? meta.sha256Checksum.toLowerCase() : '';
  return DOCK_SHA256_PATTERN.test(sha) ? sha : null;
}

function dockReadWikiBlob_(fileId, metrics) {
  const response = dockDriveRequest_(fileId, 'content', null, metrics);
  const blob = response.getBlob();
  if (!blob.getDataAsString('UTF-8').trim()) throw new Error('Google Drev returnerede en tom HTML-fil.');
  return blob;
}

function dockUnpack_(request) {
  if (request.encoding === 'gzip-base64' && typeof request.data === 'string' && request.data.length <= 54000000) {
    return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(request.data),
      'application/gzip')).getDataAsString('UTF-8');
  }
  if (request.encoding === 'plain' && typeof request.data === 'string') return request.data;
  throw new Error('Ugyldigt wiki-dataformat.');
}

// Inspect actual start tags, ignoring comments and raw script/style contents.
// A mention of the store name in prose or JavaScript is not a wiki store.
function dockHtmlKind_(html) {
  if(typeof html!=='string'||!/<(?:!doctype\s+html\b|html\b|head\b|body\b)/i.test(html)) {
    throw new Error('Vælg en HTML-fil. Intet er skrevet.');
  }
  const tags=html.match(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<[^>]+>/gi)||[];
  for(const tag of tags) {
    if(!/^<script\b/i.test(tag))continue;
    const start=tag.slice(0,tag.indexOf('>')+1);
    const cls=start.match(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if(cls&&/(?:^|\s)tiddlywiki-tiddler-store(?:\s|$)/.test(cls[1]||cls[2]||cls[3]||''))return 'tiddlywiki';
  }
  return 'html';
}
function dockCheckHtml_(html) {
  if (dockHtmlKind_(html)!=='tiddlywiki'||!/<\/head\s*>/i.test(html)) {
    throw new Error('Dette ligner ikke en komplet TiddlyWiki. Intet er skrevet.');
  }
}

/**
 * One writer at a time per name (a file, a creation), never one for the whole app.
 * The script lock is shared by every TiddlyDock user, so it is held only while
 * the claim is noted in the cache, not during calls to Drive. Without a working
 * cache the script lock is held throughout, as it was before.
 */
function dockClaim_(name, busyMessage) {
  const key = 'dock-busy:' + name, token = Utilities.getUuid(), deadline = Date.now() + 30000;
  for (let attempt = 0; attempt < 60 && Date.now() < deadline; attempt++) {
    const lock = LockService.getScriptLock();
    if (lock.tryLock(Math.max(1, Math.min(10000, deadline - Date.now())))) {
      let keep = false;
      try {
        const cache = CacheService.getScriptCache();
        if (!cache.get(key)) {
          // Longer than Google lets one call run, so a live writer never loses it.
          cache.put(key, token, 400);
          if (cache.get(key) !== token) throw new Error('Cache did not keep the claim.');
          return {
            held: function () { try { return cache.get(key) === token; } catch (_) { return false; } },
            release: function () { try { if (cache.get(key) === token) cache.remove(key); } catch (_) {} }
          };
        }
      } catch (_) {
        keep = true;
        return {held: function () { return true; }, release: function () { lock.releaseLock(); }};
      } finally { if (!keep) lock.releaseLock(); }
    }
    Utilities.sleep(300 + Math.floor(Math.random() * 400));
  }
  throw new Error(busyMessage);
}

/**
 * SHA-256 metadata avoids full-file preflight/readback when Google supplies it.
 * Missing checksum falls back to actual content, never a weaker hash.
 * A claim per file serializes this app's writers of that file. As in the reference, external writes
 * between preflight and PATCH are not atomic; do not claim an If-Match guarantee.
 */
function dockSaveWiki(request) {
  const startedAt = Date.now();
  if (!request || !DOCK_SHA256_PATTERN.test(String(request.baseSha || ''))) {
    throw new Error('Ugyldig eller manglende åbningsversion. Genindlæs siden.');
  }
  const fileId = dockFileId_(request.fileId);
  const html = dockUnpack_(request);
  dockCheckHtml_(html);
  const size = dockUtf8Size_(html);
  if (size > DOCK_MAX_WIKI_BYTES) throw new Error('Wikien er for stor til gemning (maks. 40 MB).');
  const targetSha = dockHash_(html);
  const metrics = {driveRequests: 0, fullReads: 0, uploadedBytes: 0,
    timings: {prepareMs: Date.now() - startedAt}};
  const lockStarted = Date.now();
  const claim = dockClaim_('file:' + fileId, 'Google Drev er optaget. Prøv igen senere.');
  metrics.timings.lockWaitMs = Date.now() - lockStarted;
  try {
    const preflightStarted = Date.now();
    const meta = dockMetadata_(dockDriveRequest_(fileId, 'metadata', null, metrics), fileId);
    if (!meta.capabilities || meta.capabilities.canEdit !== true || meta.capabilities.canModifyContent !== true) {
      throw new Error('Du har ikke skriveadgang til den valgte fil. Hent din egen kopi med Gem-knappen.');
    }
    let currentSha = dockMetadataSha_(meta);
    const preflight = currentSha ? 'metadata-sha256' : 'content-sha256';
    if (!currentSha) currentSha = dockHash_(dockReadWikiBlob_(fileId, metrics).getBytes());
    metrics.timings.preflightMs = Date.now() - preflightStarted;
    if (currentSha === targetSha) {
      metrics.timings.totalMs = Date.now() - startedAt;
      return {ok: true, baseSha: currentSha, size: size, alreadySaved: true,
        savedAt: new Date().toISOString(), preflight: preflight, verification: preflight, metrics: metrics};
    }
    if (currentSha !== request.baseSha) {
      metrics.timings.totalMs = Date.now() - startedAt;
      return {ok: false, error: 'CONFLICT', message: 'Der ligger en nyere wiki på Drev. ' +
        'Intet er overskrevet. Hent din egen kopi med Gem-knappen.', metrics: metrics};
    }
    // Nothing is written if the claim was lost; the page tries again by itself.
    if (!claim.held()) throw new Error('Google Drev er optaget. Prøv igen senere.');
    const uploadStarted = Date.now();
    const uploaded = dockMetadata_(dockDriveRequest_(fileId, 'upload', html, metrics), fileId);
    metrics.timings.uploadMs = Date.now() - uploadStarted;
    const verifyStarted = Date.now();
    let confirmedSha = dockMetadataSha_(uploaded);
    let verification = 'upload-response-sha256';
    if (!confirmedSha) {
      // Some Drive responses omit checksums; first ask for small metadata.
      confirmedSha = dockMetadataSha_(dockMetadata_(dockDriveRequest_(fileId, 'metadata', null, metrics), fileId));
      verification = 'metadata-sha256';
    }
    if (!confirmedSha) {
      confirmedSha = dockHash_(dockReadWikiBlob_(fileId, metrics).getBytes());
      verification = 'content-sha256';
    }
    if (confirmedSha !== targetSha) {
      throw new Error('Google Drev har ikke bekræftet det gemte indhold. Behold siden åben og hent en lokal kopi.');
    }
    metrics.timings.verifyMs = Date.now() - verifyStarted;
    metrics.timings.totalMs = Date.now() - startedAt;
    return {ok: true, baseSha: confirmedSha, size: size, savedAt: new Date().toISOString(),
      preflight: preflight, verification: verification, metrics: metrics};
  } finally {
    claim.release();
  }
}

