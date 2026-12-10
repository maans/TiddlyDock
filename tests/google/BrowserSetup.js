/** Browser-test fixture: official empty TiddlyWiki plus the verified legacy controller. */
function prepareTiddlyDockBrowserTest() {
  const response = UrlFetchApp.fetch('https://tiddlywiki.com/empty.html');
  if (response.getResponseCode() !== 200) throw new Error('Could not fetch official empty TiddlyWiki.');
  let html = response.getContentText('UTF-8');
  let installed = false;
  let coreVersion = null;
  html = html.replace(/(<script\b[^>]*class="tiddlywiki-tiddler-store"[^>]*>)([\s\S]*?)(<\/script>)/i,
    function (_, open, source, close) {
      const tiddlers = JSON.parse(source);
      const core = tiddlers.filter(function (t) {return t.title === '$:/core';})[0];
      if (!core) throw new Error('Official fixture has no core.');
      coreVersion = core.version;
      const added = [DOCK_TEST_AUTOSAVE_TIDDLER,
        {title: '$:/SiteTitle', text: 'TiddlyDock Browser Test'},
        {title: '$:/SiteSubtitle', text: 'Isoleret test af lokal Gem og Drive-autogemning'},
        {title: '$:/DefaultTiddlers', text: 'BrowserTest'},
        {title: '$:/StoryList', type: 'application/json', text: JSON.stringify({tiddlers:['BrowserTest']})},
        {title: 'BrowserTest', text: 'Isoleret TiddlyDock-test. Denne tekst må ændres under testen.'}];
      const titles = Object.create(null);
      added.forEach(function (t) {titles[t.title] = true;});
      const combined = tiddlers.filter(function (t) {return !titles[t.title];}).concat(added);
      installed = true;
      return open + JSON.stringify(combined).replace(/</g, '\\u003c') + close;
    });
  if (!installed) throw new Error('Could not install browser test fixture.');
  dockCheckHtml_(html);
  const boundary = 'tiddlydock_browser_' + Utilities.getUuid().replace(/-/g, '');
  const metadata = {name: 'TiddlyDock Browser TEST – ' + new Date().toISOString(), mimeType: 'text/html'};
  const body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) + '\r\n--' + boundary + '\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n' +
    html + '\r\n--' + boundary + '--';
  const created = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,sha256Checksum,size', {
    method:'post', contentType:'multipart/related; boundary=' + boundary, payload:body,
    headers:{Authorization:'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions:true
  });
  if (created.getResponseCode() !== 200) throw new Error('Fixture creation failed: HTTP ' + created.getResponseCode());
  const file = JSON.parse(created.getContentText());
  const fileId = dockFileId_(file.id);
  PropertiesService.getScriptProperties().setProperty('TIDDLYDOCK_FILE_ID', fileId);
  console.log('DOCK_BROWSER_FIXTURE ' + JSON.stringify({fileId:fileId, coreVersion:coreVersion,
    bytes:Utilities.newBlob(html).getBytes().length, sha256:file.sha256Checksum}));
}
