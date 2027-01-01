const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const root = path.join(__dirname, '../..');
const fileId = 'test-wiki-file-12345';
const html = '<!doctype html><html><head><title>Test</title></head><body>' +
  '<script class="tiddlywiki-tiddler-store">' + 'x'.repeat(2500) + '</script></body></html>';
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
function blob(value) {
  const bytes = typeof value === 'string' ? Buffer.from(value) : Buffer.from(value);
  return {getBytes: () => [...bytes], getDataAsString: () => bytes.toString('utf8')};
}
function harness(options = {}) {
  let current = options.current || html;
  const files={ [fileId]:current,...options.files};
  const calls = [];
  let released = 0;
  let wrote = false;
  const own=new Map(),names={asked:0};
  const store=options.cache||new Map(),cache={get:k=>store.has(k)?store.get(k):null,getAll:l=>Object.fromEntries(l.filter(k=>store.has(k)).map(k=>[k,store.get(k)])),
    put:(k,v)=>{store.set(k,String(v));},remove:k=>{store.delete(k);}};
  const userProperties=options.userProperties||{};
  const properties = {TIDDLYDOCK_FILE_ID: fileId, ...options.properties};
  const context = vm.createContext({
    ScriptApp: {getOAuthToken: () => 'test-only-token', getService: () => ({getUrl: () => 'https://example.invalid/exec'})},
    Session: {getEffectiveUser: () => ({getEmail: () => options.email || 'user@example.invalid'})},
    PropertiesService: {getUserProperties:()=>({getProperties:()=>({...userProperties}),deleteProperty:key=>{delete userProperties[key];},getProperty:key=>userProperties[key]||null,setProperty:(key,value)=>{userProperties[key]=value;}}),getScriptProperties: () => ({getProperty: key => properties[key] || null,setProperty:(key,value)=>{properties[key]=value;}})},
    CacheService:{getUserCache:()=>{if(options.noCache)throw Error('No cache');return {get:k=>own.get(k)??null,put:(k,v)=>{own.set(k,v);}};},getScriptCache:()=>{if(options.noCache)throw Error('No cache');return cache;}},
    LockService: {getUserLock:()=>({tryLock:()=>true,releaseLock(){}}),getScriptLock: () => ({tryLock: () => options.lock !== false, releaseLock: () => released++})},
    Utilities: {
      getUuid:()=>crypto.randomUUID(),sleep(){},
      computeHmacSha256Signature:(body,secret)=>[...crypto.createHmac('sha256',secret).update(body).digest()],
      base64EncodeWebSafe:value=>Buffer.from(value).toString('base64url'),
      base64DecodeWebSafe:value=>[...Buffer.from(value,'base64url')],
      DigestAlgorithm: {SHA_256: 'sha256'},
      Charset: {UTF_8: 'UTF-8'},
      computeDigest: (_, bytes) => [...crypto.createHash('sha256').update(Buffer.from(bytes)).digest()],
      newBlob: blob,
      base64Encode: bytes => Buffer.from(bytes).toString('base64'),
      base64Decode: text => [...Buffer.from(text, 'base64')],
      gzip: b => blob(zlib.gzipSync(Buffer.from(b.getBytes()))),
      ungzip: b => blob(zlib.gunzipSync(Buffer.from(b.getBytes())))
    },
    UrlFetchApp: {fetch(url, opts) {
      const parsed = new URL(url);
      if(parsed.pathname==='/drive/v3/about'){names.asked++;return {getResponseCode:()=>options.userName?200:403,getContentText:()=>JSON.stringify({user:{displayName:options.userName}})};}
      const kind = opts.method === 'patch' ? 'upload' : parsed.searchParams.get('alt') === 'media' ? 'content' : 'metadata';
      const call = {kind, method: opts.method, fileId: parsed.pathname.split('/').pop(),
        sentBytes: opts.payload ? Buffer.byteLength(Buffer.from(opts.payload)) : 0, receivedBytes: 0, url, headers: opts.headers};
      calls.push(call);
      if (options.fetchThrows === kind) throw Error('Simulated network failure');
      current=files[call.fileId];
      const code = options[kind + 'Code'] || (current?200:404);
      if (kind === 'upload' && code === 200) {
        current = options.uploadMismatch ? html : Buffer.from(opts.payload).toString('utf8');
        files[call.fileId]=current;
        wrote = true;
      }
      if (!current) current=html;
      const missingSha = kind === 'upload' ? options.noUploadSha : wrote ? options.noPostSha : options.noPreSha;
      const meta = {id: options.wrongId ? 'wrong-file-12345' : call.fileId,
        name: options.fileName || 'wiki.html',parents:options.parents||[], mimeType: options.mimeType || 'text/html', size: String(Buffer.byteLength(current)),
        version: wrote ? '2' : '1', trashed: options.trashed || false,
        capabilities: {canEdit: !options.readOnly, canModifyContent: !options.contentRestricted},
        ...(missingSha ? {} : {sha256Checksum: hash(current)})};
      if (options.missingCapabilities) delete meta.capabilities;
      const body = kind === 'content' ? current : options.invalidJson ? '{invalid' : JSON.stringify(meta);
      call.receivedBytes = Buffer.byteLength(body);
      return {getResponseCode: () => code, getContent: () => [...Buffer.from(body)], getBlob: () => blob(body), getContentText: () => body};
    }}
  });
  for (const name of ['src/DriveStore.js', 'src/Presence.js', 'src/Backup.js', 'migration/LegacyStatus.js', 'migration/LegacyApi.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, name), 'utf8'), context, {filename: name});
  }
  return {context, calls, store, names, current: (id=fileId) => files[id], released: () => released,
    request: data => ({fileId, baseSha: hash(options.current || html), encoding: 'plain', data})};
}
module.exports = {harness, fileId, html, hash};
