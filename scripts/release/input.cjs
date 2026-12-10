const fs = require('node:fs');
const path = require('node:path');
const {verifyArtifact,verifyRecord} = require('./artifact.cjs');
function validateRun(run, repository) {
  if (!run || run.repository?.full_name !== repository || run.event !== 'workflow_dispatch' ||
      run.head_branch !== 'main' || run.status !== 'completed' || run.conclusion !== 'success' ||
      run.path !== '.github/workflows/deploy.yml') throw Error('Source run must be a successful manual release from main in this repository.');
  return run;
}
async function main() {
  const env = process.env;
  if (env.GITHUB_REF !== 'refs/heads/main') throw Error('Release workflow must run from main.');
  const operation=env.DEPLOY_OPERATION, environment=env.DEPLOY_ENVIRONMENT;
  if (!['deploy','rollback'].includes(operation) || !['test','production'].includes(environment)) throw Error('Invalid release mode.');
  if (env.RELEASE_STAGE === 'resolve') {
    if (!/^[1-9][0-9]*$/.test(env.VERIFIED_RUN_ID || '')) throw Error('A successful source run ID is required.');
    const response=await fetch('https://api.github.com/repos/'+env.GITHUB_REPOSITORY+'/actions/runs/'+env.VERIFIED_RUN_ID,
      {headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json'}});
    if (!response.ok) throw Error('Cannot read source workflow run.');
    validateRun(await response.json(),env.GITHUB_REPOSITORY);
    fs.appendFileSync(env.GITHUB_OUTPUT,'run-id='+env.VERIFIED_RUN_ID+'\n');
  } else {
    const manifest=verifyArtifact(env.RELEASE_ARTIFACT);
    if (operation==='rollback' || environment==='production') {
      const record=JSON.parse(fs.readFileSync(path.join(env.INPUT_RECORD_DIR,'deployment-record.json'),'utf8'));
      verifyRecord(record,manifest,environment,operation,env.BROWSER_TESTED==='true');
    }
    fs.appendFileSync(env.GITHUB_OUTPUT,'commit='+manifest.commit+'\n');
  }
}
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
module.exports={validateRun};
