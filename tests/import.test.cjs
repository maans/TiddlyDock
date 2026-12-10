const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const zlib=require('node:zlib');
const {harness,html}=require('./helpers/drive-harness.cjs');
function importer(responses){
 const h=harness(),calls=[];
 for(const name of ['src/Browser.js','src/App.js','src/Create.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),h.context);
 h.context.UrlFetchApp.fetch=(url,options)=>{
  calls.push({url,options});const r=responses[calls.length-1];assert.ok(r,'Unexpected request');
  return {getResponseCode:()=>r.code||200,getAllHeaders:()=>r.headers||{'Content-Type':'text/html; charset=utf-8'},getContentText:()=>r.html||html,
   getBlob:()=>({getBytes:()=>Array.from(r.bytes||Buffer.from(r.html||html))})};
 };
 return {...h,calls,run:(url='https://example.com/wiki',plain=false)=>h.context.dockImportHtml({url,plain})};
}
test('public wiki import preserves exact Unicode HTML and sends no Google credentials',()=>{
 const source=html+'ÆØÅ 🎵',h=importer([{html:source}]),r=h.run();
 assert.equal(r.kind,'tiddlywiki');assert.equal(r.size,Buffer.byteLength(source));
 assert.equal(zlib.gunzipSync(Buffer.from(r.data,'base64')).toString(),source);
 assert.equal(h.calls[0].options.followRedirects,false);
 assert.deepEqual(Object.keys(h.calls[0].options.headers),['Accept']);
 assert.equal(h.calls[0].options.method,'get');
});
test('directory URLs follow server redirects to index without requiring an extension',()=>{
 const h=importer([{code:301,headers:{Location:'/wiki/musik/'}},{html}]),r=h.run('https://example.com/wiki/musik');
 assert.equal(h.calls[1].url,'https://example.com/wiki/musik/');assert.equal(r.name,'musik');assert.equal(r.sourceUrl,h.calls[1].url);
});
test('relative redirects and query-only URLs resolve against the final document',()=>{
 const h=importer([{code:302,headers:{location:'../music/index.html?lang=da'}},{html}]);
 assert.equal(h.run('https://example.com/wiki/old').sourceUrl,'https://example.com/music/index.html?lang=da');
 assert.equal(h.context.dockImportUrl_('https://example.com?lang=da'),'https://example.com/?lang=da');
});
test('ordinary HTML keeps working relative resources through an absolute base',()=>{
 const source='<!doctype html><html><head><title>Test</title></head><body><img src="pic.png"></body></html>';
 const r=importer([{html:source}]).run('https://example.com/wiki/index.html',true);
 assert.equal(r.kind,'html');assert.equal(r.encoding,'plain');assert.match(r.data,/<base href="https:\/\/example.com\/wiki\/index.html">/);
 const h=importer([{html:'<html><head><base href="../assets/"></head><body>Hej</body></html>'}]);
 assert.match(h.run('https://example.com/wiki/index.html',true).data,/<base href="https:\/\/example.com\/assets\/">/);
});
test('comments and script strings cannot be mistaken for the document base or head',()=>{
 const source='<html><head><!-- <base href="bad"> --><script>const text="<base href=bad>";</script></head><body>Hej</body></html>';
 const r=importer([{html:source}]).run('https://example.com/wiki/',true);
 assert.match(r.data,/<head><base href="https:\/\/example.com\/wiki\/">/);
 assert.ok(r.data.includes('const text="<base href=bad>";'));
});
test('non-public destinations are rejected before fetching, including redirects',()=>{
 for(const url of ['file:///tmp/file.html','https://user:password@example.com/','http://127.0.0.1/','http://169.254.169.254/','http://[::1]/','http://localhost/','https://metadata.google.internal/','https://example.com:8080/']){
  const h=importer([]);assert.throws(()=>h.run(url));assert.equal(h.calls.length,0);
 }
 const h=importer([{code:302,headers:{location:'http://127.0.0.1/private'}}]);assert.throws(()=>h.run());assert.equal(h.calls.length,1);
});
test('failed fetches, binary content and non-HTML responses do not produce an import',()=>{
 for(const response of [{code:403},{headers:{'Content-Type':'application/pdf'},html:'%PDF'},{html:'not html'}])assert.throws(()=>importer([response]).run());
 const h=importer(Array.from({length:6},()=>({code:302,headers:{location:'/loop'}})));assert.throws(()=>h.run(),/viderestiller/);assert.equal(h.calls.length,6);
});
test('oversized and invalid UTF-8 documents cannot enter the create flow',()=>{
 assert.throws(()=>importer([{html:html+'x'.repeat(40000000)}]).run(),/40 MB/);
 assert.throws(()=>importer([{html:html+'\uFFFD',bytes:Buffer.from([255])}]).run(),/UTF-8/);
});
