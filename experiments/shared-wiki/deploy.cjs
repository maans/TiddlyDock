// Publishes the shared wiki test at its own address in the test project and puts
// HEAD back, with the same checks as the access test.
const fs=require('node:fs'),path=require('node:path'),{publish}=require('../access-test/deploy.cjs'),{FILES}=require('./assemble.cjs');
const NAME='TiddlyDock shared wiki test (two accounts)';
try{
 const files=Object.fromEntries(FILES.map(x=>[x,fs.readFileSync(path.join(process.env.SHARED_DIR,x),'utf8')]));
 const r=publish({name:NAME,target:JSON.parse(fs.readFileSync(path.join(__dirname,'target.json'),'utf8')),files,manifestFile:path.join(__dirname,'../../migration/appsscript.json')});
 const text='Shared wiki test version '+r.version+': '+r.url;
 console.log(text);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Shared wiki test\n\n'+text+'\n');
}catch(error){console.error(error.message);process.exitCode=1;}
