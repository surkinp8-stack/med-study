const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {loadSite,catalog}=require('../scripts/import-flashcards.cjs');
const root=path.join(__dirname,'..');
const ctx=loadSite(root,{localStorage:{getItem(){return null},setItem(){},removeItem(){}}});
const ready=catalog(ctx);
ctx.ready=ready;
const summary=vm.runInContext(`({legacy:Object.values(quizzes).flat().filter(q=>!q.examTopic),topics:examQuizTopics,bank:examQuizData,official:Object.entries(quizzes).flatMap(([subject,items])=>items.filter(x=>x.examTopic).map(x=>({...x,subject})))})`,ctx);
// Original quiz data was hashed after all scripts loaded, before the exam-topic extension.
const previous=summary.legacy;
const hash=createHash('sha256').update(JSON.stringify(previous)).digest('hex');
const expected='3d4fc38ecd65602defc131383cd52ffc907916778fc1ec760effd35cec0b1386';
test('original bank remains unchanged',()=>{
 assert.equal(previous.length,21);assert.equal(previous.reduce((n,x)=>n+x.questions.length,0),461);
 assert.equal(hash,expected);
});
test('valid exam topics, new single-answer items and stable source routes',()=>{
 const official=new Map(summary.official.map(q=>[q.subject+'/'+q.theoryId,q]));
 assert.equal(official.size,summary.official.length);
 assert.equal(Object.values(summary.topics).flat().length,70);
 assert.equal(ready.size,598);
 for(const row of summary.bank){
  const topic=official.get(row.subject+'/'+row.theoryId);assert.ok(topic,row.theoryId);
  for(const q of row.questions){
   assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(x=>x.trim().toLowerCase())).size,4);
   assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);
   assert.ok(q.prompt.trim()&&q.explanation.trim());
   const src=ready.get(q.sourceRoute);assert.ok(src,q.sourceRoute);assert.equal(src.subject,row.subject);
   assert.equal(src.topic,row.theoryId==='t1'?'amino-acids-proteins':row.theoryId);
   assert.ok(topic.questions.some(x=>x.prompt===q.prompt&&x.correct===q.correct));
  }
 }
 for(const topic of summary.official){
  assert.ok(topic.questions.length&&new Set(topic.questions.map(q=>q.prompt.trim().toLowerCase())).size===topic.questions.length);
  assert.equal(topic.source,'#'+topic.subject+'/theory/'+topic.theoryId);
 }
});
