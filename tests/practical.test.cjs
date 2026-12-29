const assert = require('node:assert/strict');
const {test} = require('node:test');
const {createHash}=require('node:crypto');
const vm=require('node:vm');
const path=require('node:path');
const {loadSite,catalog}=require('../scripts/import-flashcards.cjs');
const root=path.join(__dirname,'..');
test('the 154 practical prompts and original numbering are preserved; answers and links are present',()=>{
 const store=new Map();
 const ctx=loadSite(root,{localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});
 const data=vm.runInContext('practicalData',ctx), sources=vm.runInContext('practicalSources',ctx), ready=catalog(ctx);
 assert.equal(data.skills.length,102);
 assert.equal(data.drawing.length,52);
 for (const [mode,hash] of [['drawing','ba8508dfb65e2f83920ad0f31ef5d5d8fdacf0d96a768118a68ea413a29aee35'],['skills','66405f20a97c0cbe60538b55e6e399a107f2aaf1e185c17e51b3ea2fa28450c0']]){
  assert.equal(createHash('sha256').update(JSON.stringify(data[mode].map(row=>row.question))).digest('hex'),hash);
  data[mode].forEach((row,i)=>{
   assert.equal(row.number,i+1); assert.ok(row.group);
   assert.ok(row.answer.length>=2);
   for(const line of row.answer) assert.ok(line.trim()&&!line.includes('<script'));
   for(const ref of row.references) assert.ok(ready.has(ref.url),ref.url);
   for(const key of row.sources) assert.ok(sources[key]&&sources[key][1].startsWith('https://'),key);
  });
 }
 assert.equal(data.drawing[35].question,data.drawing[36].question);
 assert.equal(data.drawing[39].question,data.drawing[40].question);
 assert.equal(vm.runInContext("practicalSummary('skills').done",ctx),0);
 vm.runInContext("practicalSetMarked('skills',1,true); practicalSetMarked('drawing',1,true)",ctx);
 assert.equal(vm.runInContext("practicalSummary('skills').done",ctx),1);
 assert.equal(vm.runInContext("practicalSummary('drawing').done",ctx),1);
 assert.equal(vm.runInContext("questionStudied(flashcardTheory[Object.keys(flashcardTheory)[0]])",ctx),false);
 vm.runInContext("practicalSetMarked('skills',1,false)",ctx);
 assert.equal(vm.runInContext("practicalSummary('skills').done",ctx),0);
 assert.equal(vm.runInContext("practicalSummary('drawing').done",ctx),1);
});
