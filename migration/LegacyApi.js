/**
 * Temporary adapter for the existing wiki's autosave RPC names.
 * Do not change the embedded browser controller during the performance migration.
 * TIDDLYDOCK_FILE_ID is private configuration, never committed.
 * Existing OLAV_* Picker properties remain readable for compatibility only.
 */
function dockLegacyFileId_() {
  return dockFileId_(String(PropertiesService.getScriptProperties().getProperty('TIDDLYDOCK_FILE_ID') || ''));
}
/**
 * The active deployment URL must be resolved at runtime.
 * Google returns /dev for the test deployment and /exec for the published one.
 * NEVER hard-code the previous /exec URL here: that takes users back to v1
 * and can reintroduce the full-Drive permission prompt.
 */
function olavWebAppUrl_() {
  const url = ScriptApp.getService().getUrl();
  if (!url || !/\/(?:dev|exec)(?:[?#]|$)/.test(url)) {
    throw new Error('Kan ikke finde den aktuelle webapp-adresse. Åbn TiddlyDock via Implementer.');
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

function olavDriveGetWikiBlob_() {
  olavDriveRequireEditor_();
  try { return dockReadWikiBlob_(dockLegacyFileId_()); }
  catch (error) {
    if (error.dockNeedsPicker) error.olavNeedsPicker = true;
    throw error;
  }
}

function olavAutosavePrepareHtml_(blob) {
  const html = blob.getDataAsString('UTF-8');
  if (!/<\/head\s*>/i.test(html) || html.indexOf('tiddlywiki-tiddler-store') < 0) {
    throw new Error('Det hentede dokument er ikke den forventede TiddlyWiki.');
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
  const projectNumber = String((props.getProperty('TIDDLYDOCK_GCP_PROJECT_NUMBER') || props.getProperty('OLAV_GCP_PROJECT_NUMBER')) || '').trim();
  const apiKey = String((props.getProperty('TIDDLYDOCK_PICKER_API_KEY') || props.getProperty('OLAV_PICKER_API_KEY')) || '').trim();
  if (!/^\d+$/.test(projectNumber) || !/^AIza[\w-]{25,}$/.test(apiKey)) {
    throw new Error('Google Picker er ikke konfigureret endnu. ' +
      'Angiv TIDDLYDOCK_GCP_PROJECT_NUMBER og TIDDLYDOCK_PICKER_API_KEY under Scriptegenskaber.');
  }
  return {projectNumber: projectNumber, apiKey: apiKey,
    oauthToken: ScriptApp.getOAuthToken(), expectedFileId: dockLegacyFileId_(),
    appUrl: olavWebAppUrl_()};
}

/** Kald kun efter Picker har valgt den FASTLAGTE fil. */
function olavDriveCheckAccess(pickedId) {
  if (String(pickedId) !== dockLegacyFileId_()) {
    return {ok: false, message: 'Vælg den konfigurerede wiki i Google Drev.'};
  }
  try {
    olavDriveGetWikiBlob_();
    return {ok: true, url: olavWebAppUrl_()};
  } catch (error) {
    return {ok: false, message: String(error.message || error)};
  }
}

/** Existing browser RPC; optimized storage validates permissions and SHA-256. */
function olavAutosaveSave(request) {
  olavDriveRequireEditor_();
  // Preserve the deployed wiki's RPC contract during the storage migration.
  // The target comes from a private script property, never from a legacy client.
  return dockSaveWiki(Object.assign({}, request, {fileId: dockLegacyFileId_()}));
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
    const gzip = Utilities.gzip(Utilities.newBlob(html, 'text/html', 'wiki.html'), 'wiki.html.gz');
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
