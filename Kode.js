/**
 * TiddlyDock — universal Drive core (work-in-progress).
 * No permanent file ID. Selected file IDs are explicit inputs to every request.
 * This branch is NOT deployed and does not replace the tested VisTWSite saver.
 */
const TIDDLYDOCK_BUILD = 'universal-drive-prototype-20261209';
const TIDDLYDOCK_MAX_BYTES = 9500000;

function doGet(e) {
  const page = HtmlService.createTemplateFromFile('Filvalg');
  const id = String(e && e.parameter && e.parameter.fileId || '');
  page.initialFileId = /^[a-zA-Z0-9_-]{10,}$/.test(id) ? id : '';
  return page.evaluate().setTitle('TiddlyDock')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function dockDriveRequest_(method, fileId, options) {
  if (!/^[a-zA-Z0-9_-]{10,}$/.test(String(fileId || ''))) {
    throw new Error('Ugyldigt fil-ID.');
  }
  options = options || {};
  const endpoint = options.upload
    ? 'https://www.googleapis.com/upload/drive/v3/files/'
    : 'https://www.googleapis.com/drive/v3/files/';
  const query = options.upload
    ? '?uploadType=media&supportsAllDrives=true'
    : options.metadata
      ? '?fields=id,name,mimeType,capabilities(canModifyContent)&supportsAllDrives=true'
      : '?alt=media&supportsAllDrives=true';
  const req = {
    method: method, muteHttpExceptions: true,
    headers: {'Authorization': 'Bearer ' + ScriptApp.getOAuthToken()}
  };
  if (options.upload) {
    req.contentType = 'text/html; charset=utf-8';
    req.payload = options.bytes;
  }
  const response = UrlFetchApp.fetch(endpoint + encodeURIComponent(fileId) + query, req);
  return {code: response.getResponseCode(), response: response};
}

function dockMetadata_(fileId) {
  const r = dockDriveRequest_('get', fileId, {metadata: true});
  if (r.code === 403 || r.code === 404) {
    throw new Error('Du har ikke givet TiddlyDock adgang til denne fil. Vælg den i Google Picker.');
  }
  if (r.code !== 200) throw new Error('Drev kunne ikke læse filoplysninger (HTTP ' + r.code + ').');
  const info = JSON.parse(r.response.getContentText());
  if (!/^text\/html(?:$|;)/i.test(info.mimeType || '') && !/\.html?$/i.test(info.name || '')) {
    throw new Error('Vælg en HTML-fil (.html eller .htm).');
  }
  return {
    id: info.id, name: info.name || 'Wiki.html',
    canModify: Boolean(info.capabilities && info.capabilities.canModifyContent)
  };
}

function dockHash_(bytes) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

/** User selects file with Picker or opens an authorized ?fileId link. */
function dockLoad(fileId) {
  const info = dockMetadata_(fileId);
  const r = dockDriveRequest_('get', info.id);
  if (r.code !== 200) throw new Error('Drev kunne ikke hente filen (HTTP ' + r.code + ').');
  const bytes = r.response.getContent();
  if (!bytes || bytes.length < 1 || bytes.length > TIDDLYDOCK_MAX_BYTES) {
    throw new Error('Tom eller for stor HTML-fil.');
  }
  const html = Utilities.newBlob(bytes, 'text/html', info.name).getDataAsString('UTF-8');
  return {
    ok: true, fileId: info.id, name: info.name, canModify: info.canModify,
    isTiddlyWiki: /tiddlywiki-tiddler-store/.test(html),
    sha: dockHash_(bytes), html: html
  };
}

/**
 * Prototype save endpoint — NEVER trusts a UI's read-only flag.
 * Require actual Drive capability and compare contents to opened version.
 * Native TiddlyWiki saver integration will be added/tested separately.
 */
function dockSave(fileId, baseSha, html) {
  const info = dockMetadata_(fileId);
  if (!info.canModify) throw new Error('Du har kun læseadgang til filen.');
  if (!/^[a-f0-9]{64}$/.test(String(baseSha || ''))) {
    throw new Error('Ugyldig åbningsversion; genindlæs filen.');
  }
  if (typeof html !== 'string' || html.length < 2000 ||
      !/tiddlywiki-tiddler-store/.test(html) || !/<\/html\s*>/i.test(html)) {
    throw new Error('Ugyldigt TiddlyWiki-HTML; intet er gemt.');
  }
  const newBytes = Utilities.newBlob(html, 'text/html', info.name).getBytes();
  if (newBytes.length > TIDDLYDOCK_MAX_BYTES) throw new Error('Wikien er for stor til denne version.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Gemning er optaget; prøv igen.');
  try {
    const current = dockDriveRequest_('get', info.id);
    if (current.code !== 200) throw new Error('Kunne ikke kontrollere den seneste version.');
    const currentSha = dockHash_(current.response.getContent());
    if (currentSha !== baseSha) {
      return {ok:false, conflict:true, message:'Filen er ændret på Drev; din kopi er ikke overskrevet.'};
    }
    const write = dockDriveRequest_('patch', info.id, {upload:true, bytes:newBytes});
    if (write.code < 200 || write.code >= 300) throw new Error('Drev afviste gemningen (HTTP ' + write.code + ').');
    const check = dockDriveRequest_('get', info.id);
    if (check.code !== 200 || dockHash_(check.response.getContent()) !== dockHash_(newBytes)) {
      throw new Error('Gemningen er endnu ikke verificeret; behold din kopi.');
    }
    return {ok:true, sha:dockHash_(newBytes)};
  } finally {lock.releaseLock();}
}

/** Picker config retains only the existing drive.file permission. */
function dockPickerConfig() {
  const p = PropertiesService.getScriptProperties();
  const projectNumber = String(p.getProperty('TIDDLYDOCK_GCP_PROJECT_NUMBER') || '').trim();
  const apiKey = String(p.getProperty('TIDDLYDOCK_PICKER_API_KEY') || '').trim();
  if (!/^\d+$/.test(projectNumber) || !/^AIza[\w-]{25,}$/.test(apiKey)) {
    throw new Error('Google Picker mangler projekt-nummer/API-nøgle i Script Properties.');
  }
  return {projectNumber:projectNumber, apiKey:apiKey,
    oauthToken:ScriptApp.getOAuthToken()};
}
