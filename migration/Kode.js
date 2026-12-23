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
  const hasCopy=Object.prototype.hasOwnProperty.call(params,'copyFileId');
  const copyFileId=hasCopy?String(params.copyFileId||''):'';
  if(hasCopy&&(!/^[A-Za-z0-9_-]{10,200}$/.test(copyFileId)||['fileId','state','choose','create','edition','importUrl'].some(k=>Object.prototype.hasOwnProperty.call(params,k))))throw new Error('Ugyldigt kopilink.');
  let requested=String(params.fileId || '');
  if (!requested && params.state) {
    try {const state=JSON.parse(params.state);if(state.action==='open' && Array.isArray(state.ids))requested=String(state.ids[0] || '');}catch (_) {}
  }
  const choose=params.choose==='1';
  const forge=dockForgeConfig_(params);
  // A launch link may prefill the existing input; it never fetches or creates a file.
  // Explicit Drive opens and Forge launches retain their current precedence.
  const candidate=typeof params.importUrl==='string'?params.importUrl.trim():'';
  const importUrl=!forge&&(!requested||choose)&&candidate.length<=4096&&/^https?:\/\/[^/?#\s]+/i.test(candidate)&&!/[\s\\\u0000-\u001f\u007f]/.test(candidate)?candidate:'';
  const resume=copyFileId?'copyFileId='+encodeURIComponent(copyFileId)+'&lang='+encodeURIComponent(String(params.lang||'da')):forge?'create=forge&edition='+encodeURIComponent(forge.editionId)+'&lang='+(forge.language==='en-GB'?'en':'da'):requested&&!choose?'fileId='+encodeURIComponent(requested):'choose=1'+(importUrl?'&importUrl='+encodeURIComponent(importUrl):'');
  const initial={fileId:copyFileId||forge||choose?'':requested,copyFileId,account:dockUser_(),language:String(params.lang||''),forge,importUrl,accountSwitchUrl:dockAccountSwitchUrl_(resume)};
  const template=HtmlService.createTemplateFromFile('Filvalg');
  template.bootstrapJson=JSON.stringify(initial).replace(/</g,'\\u003c');
  return template.evaluate()
    .addMetaTag('viewport','width=device-width, initial-scale=1')
    .setTitle('TiddlyDock')
    .setFaviconUrl('https://raw.githubusercontent.com/maans/TiddlyDock/main/assets/tiddlydock-256.png')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}


