const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
// TiddlyWiki users meet English; only a wiki in Danish gets Danish. So every text a
// person can meet inside an opened wiki must have an English one.
test('every Danish text in an opened wiki has an English one',()=>{
 const source=read('src/Browser.js'),start=source.indexOf('var english='),end=source.indexOf('  function t(text)'),context={};
 vm.runInNewContext(source.slice(start,end).replace('var english','english'),context);const english=context.english,body=source.slice(end);
 const known=x=>x in english||Object.keys(english).some(k=>x.startsWith(k));
 // Whatever is passed to t() or fill(), and any other literal with Danish letters.
 const texts=new Set();for(const m of body.matchAll(/(["'])((?:(?!\1)[^\\\n]|\\.)*)\1/g))if(/[æøåÆØÅ]/.test(m[2]))texts.add(m[2]);
 for(const m of body.matchAll(/\b(?:t|fill)\((["'])((?:(?!\1)[^\\\n]|\\.)*)\1/g))texts.add(m[2]);
 assert(texts.size>60);assert.deepEqual([...texts].filter(x=>!(x in english)),[]);
 // Messages from the calls an opened wiki makes.
 const server=new Set();
 for(const f of ['DriveStore','Presence','Backup'])for(const m of read('src/'+f+'.js').matchAll(/Error\('((?:[^'\\]|\\.)*)'(\s*\+)?/g))server.add(m[1]);
 const inner=new Set(['Cache did not keep the claim.','Google Drev afviste ','Vælg en HTML-fil. Intet er skrevet.']);
 assert.deepEqual([...server].filter(x=>!known(x)&&!inner.has(x)),[]);
 for(const x of ['gemningen','kontrollen'])assert(known('Google Drev afviste '+x+' (HTTP 500).'));
});
