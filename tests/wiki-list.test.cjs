const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {harness,fileId}=require('./helpers/drive-harness.cjs');
function setup(pages) {
 const h=harness(),urls=[];
 for(const f of ['src/Browser.js','src/App.js','src/Create.js','src/Companion.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),h.context);
 h.context.UrlFetchApp.fetch=(url,o)=>{
  urls.push(new URL(url));assert.equal(o.method,'get');const page=pages[urls.length-1];
  return {getResponseCode:()=>page?200:500,getContentText:()=>JSON.stringify(page||{})};
 };
 const session=h.context.dockIssueSession_(fileId,true);
 return {h,urls,list:()=>h.context.dockWikiList({session}),remember:(id,name)=>h.context.dockRememberFile_(id,name,'tiddlywiki',false)};
}
const plain=x=>JSON.parse(JSON.stringify(x));
test('the wiki list joins Drive pages with the history, past the 20 remembered files',()=>{
 const many=Array.from({length:30},(_,i)=>({id:'older-wiki-file-'+i,name:'Old '+i+'.html',viewedByMeTime:'2026-01-'+String(i+1).padStart(2,'0')+'T10:00:00.000Z'}));
 const s=setup([{files:many,nextPageToken:'next'},{files:[{id:'recent-file-12345',name:'New name.html'}]}]);
 s.remember('recent-file-12345','Old name.html');s.remember('deleted-file-12345','Gone.html');
 const r=plain(s.list());
 assert.equal(r.complete,true);assert.equal(r.items.length,31);
 assert.equal(r.items[0].name,'New name.html');assert.ok(r.items[0].opened);
 assert.equal(r.items[1].name,'Old 29.html');
 assert.ok(!r.items.some(x=>x.fileId==='deleted-file-12345'));
 assert.match(s.urls[0].searchParams.get('q'),/trashed = false and \(mimeType = 'text\/html'/);assert.equal(s.urls[1].searchParams.get('pageToken'),'next');
 assert.equal(r.items[0].url,'https://example.invalid/exec?fileId=recent-file-12345');assert.doesNotMatch(JSON.stringify(r),/authuser|session|user@/);
});
test('when Drive fails the history is still returned, marked as incomplete',()=>{
 const s=setup([]);s.remember('recent-file-12345','A.html');const r=plain(s.list());
 assert.equal(r.complete,false);assert.deepEqual(r.items.map(x=>x.name),['A.html']);
});
test('the list needs a valid session',()=>{
 const s=setup([{files:[]}]);assert.throws(()=>s.h.context.dockWikiList({session:'x.y'}));assert.throws(()=>s.h.context.dockWikiList());assert.equal(s.urls.length,0);
});
