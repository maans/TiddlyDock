/**
 * TiddlyDock – testbar loader. Den lette HTML vises først, derefter Drive.
 * ?diagnostic=1 viser versionsnummer, uden at læse eller skrive Google Drev.
 */
const TIDDLYDOCK_BUILD = 'performance-sha256-20261210';
function doGet(e) {
  const diagnostic = e && e.parameter && e.parameter.diagnostic === '1';
  if (diagnostic) {
    // Ingen læsning af Drive, ingen tredjeparts-scripts og ingen ændring i wikien.
    return HtmlService.createHtmlOutput(
      '<!doctype html><html lang="da"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<style>body{font:16px/1.5 system-ui,sans-serif;background:#f6faf8;color:#184450;' +
      'padding:32px}main{max-width:560px;margin:6vh auto;background:white;' +
      'border:1px solid #d5e0dc;border-radius:12px;padding:24px}</style></head>' +
      '<body><main><h1>TiddlyDock – loader-kontrol</h1>' +
      '<p><strong>Startkoden virker.</strong> Denne side kommer fra doGet() ' +
      'uden at hente TiddlyWiki fra Google Drev.</p>' +
      '<p>Version: ' + TIDDLYDOCK_BUILD + '</p>' +
      '<p>Hvis denne side vises på /dev, er den nye kode pushed. ' +
      'Hvis den også vises på /exec, er den rigtige implementering publiceret.</p>' +
      '</main></body></html>')
      .setTitle('TiddlyDock – loader-kontrol')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  const params=e && e.parameter || {};
  let requested=String(params.fileId || '');
  if (!requested && params.state) {
    try {const state=JSON.parse(params.state);if(state.action==='open' && Array.isArray(state.ids))requested=String(state.ids[0] || '');}catch (_) {}
  }
  const choose=params.choose==='1';
  const initial={fileId:choose?'':requested || String(PropertiesService.getScriptProperties().getProperty('TIDDLYDOCK_FILE_ID') || '')};
  const html=HtmlService.createHtmlOutputFromFile('Filvalg').getContent().replace('/*TIDDLYDOCK_BOOTSTRAP*/',
    'window.__TIDDLYDOCK_BOOTSTRAP__='+JSON.stringify(initial).replace(/</g,'\\u003c')+';');
  return HtmlService.createHtmlOutput(html)
    .setTitle('Åbner TiddlyWiki …')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
