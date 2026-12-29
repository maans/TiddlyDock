const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const FILES = ['App.js','Browser.js','DriveStore.js','Filvalg.html','Kode.js','LegacyApi.js','LegacyStatus.js','Media.js','MediaPage.js','ReleaseInfo.js','appsscript.json'].sort();
const GENERIC_FILES=FILES.filter(name=>!['Media.js','MediaPage.js'].includes(name));
const LEGACY_FILES=GENERIC_FILES.filter(name=>!['App.js','Browser.js'].includes(name));
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const digestFiles = hashes => sha256(JSON.stringify(Object.keys(hashes).sort().map(name => [name, hashes[name]])));
function verifyArtifact(directory, expectedCommit) {
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'release-manifest.json'), 'utf8'));
  if (![1,2,3].includes(manifest.schema) || !/^[0-9a-f]{40}$/.test(manifest.commit || '')) throw Error('Invalid release manifest.');
  if (expectedCommit && manifest.commit !== expectedCommit) throw Error('Artifact commit differs from approved commit.');
  const allowed=manifest.schema===1?LEGACY_FILES:manifest.schema===2?GENERIC_FILES:FILES;
  const names = fs.readdirSync(directory).sort();
  if (JSON.stringify(names) !== JSON.stringify([...allowed,'release-manifest.json'].sort())) throw Error('Artifact file allowlist mismatch.');
  if (JSON.stringify(Object.keys(manifest.files || {}).sort()) !== JSON.stringify(allowed)) throw Error('Manifest file allowlist mismatch.');
  for (const name of allowed) {
    const file = path.join(directory, name);
    if (!fs.lstatSync(file).isFile() || fs.lstatSync(file).isSymbolicLink()) throw Error('Artifact contains a non-regular file.');
    if (sha256(fs.readFileSync(file)) !== manifest.files[name]) throw Error('Artifact checksum mismatch: ' + name);
  }
  if (digestFiles(manifest.files) !== manifest.digest) throw Error('Artifact digest mismatch.');
  const app = JSON.parse(fs.readFileSync(path.join(directory,'appsscript.json'),'utf8'));
  if (app.webapp || app.executionApi) throw Error('Artifact must not embed environment access settings.');
  return manifest;
}
function environmentFiles(directory, environment, access) {
  if (!['test','production'].includes(environment)) throw Error('Unknown deployment environment.');
  access=access || (environment==='test'?'MYSELF':'ANYONE');
  if(!['MYSELF','ANYONE'].includes(access) || (environment==='production' && access!=='ANYONE')) throw Error('Invalid webapp access setting.');
  const allowed=Object.keys(verifyArtifact(directory).files).sort();
  const files = Object.fromEntries(allowed.map(name => [name, fs.readFileSync(path.join(directory,name),'utf8')]));
  const manifest = JSON.parse(files['appsscript.json']);
  manifest.webapp = {executeAs:'USER_ACCESSING', access:access};
  files['appsscript.json'] = JSON.stringify(manifest,null,2) + '\n';
  return files;
}
function canonicalJson(value) {
  if (Array.isArray(value)) return value.map(canonicalJson);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonicalJson(value[key])]));
  return value;
}
function verifyRemote(directory, files) {
  const names = fs.readdirSync(directory).filter(name => !name.startsWith('.')).sort();
  const allowed=Object.keys(files).sort();
  if (JSON.stringify(names) !== JSON.stringify(allowed)) throw Error('Google version file allowlist mismatch.');
  for (const name of allowed) {
    const actual=fs.readFileSync(path.join(directory,name),'utf8');
    const same=name==='appsscript.json'
      ? JSON.stringify(canonicalJson(JSON.parse(actual)))===JSON.stringify(canonicalJson(JSON.parse(files[name])))
      : actual===files[name];
    if (!same) throw Error('Google version content mismatch: ' + name);
  }
}
function verifyRecord(record, manifest, environment, operation, browserConfirmed) {
  if (!record || record.schema !== 1 || record.state !== 'published-api-verified' ||
      record.commit !== manifest.commit || record.artifactDigest !== manifest.digest ||
      !Number.isSafeInteger(record.version) || record.version < 1 ||
      !/^[0-9a-f]{64}$/.test(record.projectFingerprint || '')) throw Error('Invalid or mismatched deployment receipt.');
  if(record.webappAccess && !['MYSELF','ANYONE'].includes(record.webappAccess)) throw Error('Invalid receipt webapp access.');
  const required = operation === 'rollback' ? environment : 'test';
  if (record.environment !== required) throw Error('Receipt is for the wrong environment.');
  if (operation === 'deploy' && environment === 'production' && browserConfirmed !== true) throw Error('Test browser approval is required.');
}
module.exports = {FILES,sha256,digestFiles,verifyArtifact,environmentFiles,verifyRemote,verifyRecord};
