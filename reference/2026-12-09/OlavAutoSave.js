/**
 * Olav MusikWiki — v2: mindst mulige Google Drev-rettighed.
 * DriveApp bruges IKKE. Alle læsninger og skrivninger går via Drive REST API
 * med en token for den bruger, der har åbnet webappen.
 *
 * Projektindstillinger > Scriptegenskaber:
 *   OLAV_GCP_PROJECT_NUMBER  = det NUMERISKE Cloud-projektnummer
 *   OLAV_PICKER_API_KEY      = API key (begrænset til Google Picker / Drive)
 *
 * Appen kan kun redigere ét fast fil-ID; intet fil-ID accepteres fra klienten.
 */
const OLAV_AUTOSAVE_FILE_ID = 'REDACTED_REFERENCE_FILE_ID';
const OLAV_AUTOSAVE_MAX_BYTES = 9500000;
/**
 * The active deployment URL must be resolved at runtime.
 * Google returns /dev for the test deployment and /exec for the published one.
 * NEVER hard-code the previous /exec URL here: that takes users back to v1
 * and can reintroduce the full-Drive permission prompt.
 */
function olavWebAppUrl_() {
  const url = ScriptApp.getService().getUrl();
  if (!url || !/\/(?:dev|exec)(?:[?#]|$)/.test(url)) {
    throw new Error('Kan ikke finde den aktuelle webapp-adresse. Åbn VisTWSite via Implementer.');
  }
  return url;
}

function olavAutosaveHash_(bytes) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function olavDriveRequireEditor_() {
  const email = String(Session.getEffectiveUser().getEmail() || '').trim();
  if (!email) throw new Error('Kan ikke fastslå den aktive Google-bruger. Log ind igen.');
  return email;
}

function olavDriveRequest_(method, payload) {
  const url = (method === 'patch'
    ? 'https://www.googleapis.com/upload/drive/v3/files/'
    : 'https://www.googleapis.com/drive/v3/files/') +
    encodeURIComponent(OLAV_AUTOSAVE_FILE_ID) +
    (method === 'patch' ? '?uploadType=media&supportsAllDrives=true'
      : '?alt=media&supportsAllDrives=true');
  const options = {
    method: method,
    muteHttpExceptions: true,
    headers: {'Authorization': 'Bearer ' + ScriptApp.getOAuthToken()}
  };
  if (method === 'patch') {
    options.contentType = 'text/html; charset=utf-8';
    options.payload = payload;
  }
  const response = UrlFetchApp.fetch(url, options);
  return {code: response.getResponseCode(), response: response};
}

function olavDriveGetWikiBlob_() {
  olavDriveRequireEditor_();
  const r = olavDriveRequest_('get');
  if (r.code === 403 || r.code === 404) {
    const e = new Error('Vælg den fælles MusikWiki.html én gang i Google Picker.');
    e.olavNeedsPicker = true;
    throw e;
  }
  if (r.code !== 200) {
    throw new Error('Google Drev kunne ikke læse wikien (HTTP ' + r.code + ').');
  }
  const bytes = r.response.getContent();
  if (!bytes || bytes.length < 2000) throw new Error('Google Drev returnerede en tom eller ufuldstændig wiki.');
  return Utilities.newBlob(bytes, 'text/html', 'MusikWiki.html');
}

function olavAutosavePrepareHtml_(blob) {
  const html = blob.getDataAsString('UTF-8');
  if (!/<\/head\s*>/i.test(html) || html.indexOf('tiddlywiki-tiddler-store') < 0) {
    throw new Error('Det hentede dokument er ikke den forventede MusikWiki.');
  }
  // Kun browserkopien får et åbningstoken — Drive-filen ændres ikke ved læsning.
  const hash = olavAutosaveHash_(blob.getBytes());
  const injected = olavEtaStyles_() +
    '<script>window.__OLAV_AUTOSAVE_BASE__="' + hash + '";<\/script>' +
    '<script>' + olavEtaScript_().replace(/<\/script/gi, '<\\/script') + '<\/script>';
  const withHead = html.replace(/<\/head\s*>/i, injected + '</head>');
  return withHead.replace(/(<body\b[^>]*>)/i, '$1' + olavEtaMarkup_());
}

/** Google Picker bruger den samme personlige token som Drive REST API. */
function olavDrivePickerConfig() {
  olavDriveRequireEditor_();
  const props = PropertiesService.getScriptProperties();
  const projectNumber = String(props.getProperty('OLAV_GCP_PROJECT_NUMBER') || '').trim();
  const apiKey = String(props.getProperty('OLAV_PICKER_API_KEY') || '').trim();
  if (!/^\d+$/.test(projectNumber) || !/^AIza[\w-]{25,}$/.test(apiKey)) {
    throw new Error('Google Picker er ikke konfigureret endnu. ' +
      'Angiv OLAV_GCP_PROJECT_NUMBER og OLAV_PICKER_API_KEY under Scriptegenskaber.');
  }
  return {projectNumber: projectNumber, apiKey: apiKey,
    oauthToken: ScriptApp.getOAuthToken(), expectedFileId: OLAV_AUTOSAVE_FILE_ID,
    appUrl: olavWebAppUrl_()};
}

/** Kald kun efter Picker har valgt den FASTLAGTE fil. */
function olavDriveCheckAccess(pickedId) {
  if (String(pickedId) !== OLAV_AUTOSAVE_FILE_ID) {
    return {ok: false, message: 'Vælg MusikWiki.html i George Work and the Spokesmen-mappen.'};
  }
  try {
    olavDriveGetWikiBlob_();
    return {ok: true, url: olavWebAppUrl_()};
  } catch (error) {
    return {ok: false, message: String(error.message || error)};
  }
}

function olavAutosaveUnpack_(request) {
  if (request.encoding === 'gzip-base64') {
    if (typeof request.data !== 'string' || request.data.length > 20000000) {
      throw new Error('Ugyldige komprimerede wikidata.');
    }
    return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(request.data),
      'application/gzip')).getDataAsString('UTF-8');
  }
  if (request.encoding === 'plain' && typeof request.data === 'string') {
    return request.data;
  }
  throw new Error('Ukendt wiki-dataformat.');
}

/**
 * Kun den fastlagte Drive-fil opdateres, aldrig brugerens øvrige filer.
 * SHA-test forhindrer overskrivning af nyere versioner; LockService serialiserer
 * webappens egne skrivninger. Manuel ændring i Drive kan i et meget snævert
 * tidsvindue mellem læsning og upload stadig skabe et kapløb.
 */
function olavAutosaveSave(request) {
  olavDriveRequireEditor_();
  if (!request || !/^[0-9a-f]{64}$/.test(String(request.baseSha || ''))) {
    throw new Error('Ugyldig eller manglende åbningsversion. Genindlæs siden.');
  }
  const html = olavAutosaveUnpack_(request);
  const bytes = Utilities.newBlob(html, 'text/html', 'MusikWiki.html').getBytes();
  if (bytes.length > OLAV_AUTOSAVE_MAX_BYTES) {
    throw new Error('Wikien er blevet for stor til gemning (maks. 9,5 MB).');
  }
  if (!/<!doctype html/i.test(html.slice(0,200)) ||
      html.indexOf('tiddlywiki-tiddler-store') < 0 ||
      html.indexOf('George Work and the Spokesmen') < 0) {
    throw new Error('Dette ligner ikke den komplette MusikWiki. Intet er skrevet.');
  }
  const targetSha = olavAutosaveHash_(bytes);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Google Drev er optaget. Prøver igen senere.');
  try {
    const currentBlob = olavDriveGetWikiBlob_();
    const currentSha = olavAutosaveHash_(currentBlob.getBytes());
    if (currentSha === targetSha) {
      return {ok: true, baseSha: currentSha, size: bytes.length,
        savedAt: new Date().toISOString(), alreadySaved: true};
    }
    if (currentSha !== request.baseSha) {
      return {ok: false, error: 'CONFLICT', message: 'Der ligger en nyere wiki på ' +
        'Drev. Din udgave er ikke overskrevet. Hent din egen kopi med Gem-knappen.'};
    }
    const response = olavDriveRequest_('patch', bytes);
    if (response.code < 200 || response.code >= 300) {
      throw new Error('Google Drev afviste gemningen (HTTP ' + response.code + ').');
    }
    let actualSha = olavAutosaveHash_(olavDriveGetWikiBlob_().getBytes());
    if (actualSha !== targetSha) actualSha = olavAutosaveHash_(olavDriveGetWikiBlob_().getBytes());
    if (actualSha !== targetSha) {
      throw new Error('Drev har endnu ikke bekræftet gemningen. Behold siden åben.');
    }
    return {ok: true, baseSha: actualSha, size: bytes.length,
      savedAt: new Date().toISOString()};
  } finally {
    lock.releaseLock();
  }
}

/**
 * Asynkron indlæsning gør det muligt at vise en rigtig loader i browseren.
 * Kun den fastlåste Drive-fil hentes. Filen ændres ikke ved indlæsning.
 * Kompression reducerer overførslen fra typisk ~7 MB til ~2 MB.
 */
function olavDriveLoadWiki() {
  try {
    const blob = olavDriveGetWikiBlob_();
    const html = olavAutosavePrepareHtml_(blob);
    const gzip = Utilities.gzip(Utilities.newBlob(html, 'text/html', 'MusikWiki.html'), 'MusikWiki.html.gz');
    const packed = gzip.getBytes();
    return {
      ok: true,
      encoding: 'gzip-base64',
      data: Utilities.base64Encode(packed),
      sourceBytes: blob.getBytes().length,
      transportBytes: packed.length
    };
  } catch (error) {
    if (error && error.olavNeedsPicker) {
      return {ok: false, needsPicker: true};
    }
    throw error;
  }
}

/** Fallback for ældre browsere uden DecompressionStream. */
function olavDriveLoadWikiPlain() {
  try {
    return {ok: true, encoding: 'plain', data: olavAutosavePrepareHtml_(olavDriveGetWikiBlob_())};
  } catch (error) {
    if (error && error.olavNeedsPicker) {
      return {ok: false, needsPicker: true};
    }
    throw error;
  }
}
