const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const version=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex').slice(0,12);
test('all MedLab entry pages block external and inline scripts, object embeds and referrer leakage',()=>{
 for(const name of ['index.html','flow.html']){
  const html=read(name);
  const policy=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i);
  assert.ok(policy,name);
  const directives=Object.fromEntries(policy[1].split(';').map(d=>{const [key,...values]=d.trim().split(/\s+/);return [key,values]}));
  assert.deepEqual(directives['script-src'],["'self'"]);
  assert.deepEqual(directives['object-src'],["'none'"]);
  assert.deepEqual(directives['base-uri'],["'none'"]);
  assert.deepEqual(directives['form-action'],["'none'"]);
  assert.deepEqual(directives['connect-src'],["'self'"]);
  assert.ok(html.includes('<meta name="referrer" content="no-referrer">'));
  assert.equal((html.match(/<script\b(?![^>]*\bsrc\s*=)[^>]*>/gi)||[]).length,0);
  for(const [,src] of html.matchAll(/<script\b[^>]*\bsrc="([^"?]+)[^"]*"/gi)){
   assert.ok(!/^(?:https?:|\/\/|data:|javascript:)/i.test(src));assert.ok(fs.existsSync(path.join(root,src)),src);
  }
  assert.equal((html.match(/<[a-z][^>]*\son[a-z]+\s*=/gi)||[]).length,0);
 }
 assert.ok(read('flow.html').includes('flow.js?v='+version('flow.js')));
 assert.ok(read('app.js').includes('flow.html?v='+version('flow.html')));
 assert.ok(read('index.html').includes('app.js?v='+version('app.js')));
});
