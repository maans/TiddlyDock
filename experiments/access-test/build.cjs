// Local build only; no Google requests and no credentials.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'build/access-test');
function build({users,key}){
 assert(Array.isArray(users)&&users.length===2&&new Set(users).size===2&&users.every(x=>/^[a-f0-9]{64}$/.test(x)),'Exactly two allowed accounts');
 assert(/^[a-f0-9]{16}$/.test(key));
 const page=fs.readFileSync(path.join(__dirname,'page.html'),'utf8');
 const code=`const ACCESS_USERS=${JSON.stringify(users)},ACCESS_KEY=${JSON.stringify('dock.access.'+key)};\nconst ACCESS_PAGE=${JSON.stringify(page)};\n`+fs.readFileSync(path.join(__dirname,'access.js'),'utf8');
 new vm.Script(code);
 assert.deepEqual([...code.matchAll(/^function (\w+)\(/gm)].map(m=>m[1]).filter(x=>!x.endsWith('_')).sort(),['accessAddLater','accessMeasure','accessPicker','accessSetup','doGet']);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'migration/appsscript.json'),'utf8'));
 manifest.webapp={executeAs:'USER_ACCESSING',access:'ANYONE'};
 return {'Access.js':code,'appsscript.json':JSON.stringify(manifest,null,2)};
}
if(require.main===module){
 const files=build(JSON.parse(fs.readFileSync(path.join(__dirname,'target.json'),'utf8')));
 fs.mkdirSync(out,{recursive:true});for(const [n,c] of Object.entries(files))fs.writeFileSync(path.join(out,n),c);
 console.log('Access test built');
}
module.exports={build};
