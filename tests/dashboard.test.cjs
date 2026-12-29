const assert = require('node:assert/strict');
const {test} = require('node:test');
const vm = require('node:vm');
const path = require('node:path');
const {loadSite} = require('../scripts/import-flashcards.cjs');
const root = path.join(__dirname, '..');

test('dashboard reads existing study and card progress, persists completed tests and daily activity', () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
    key: i => [...values.keys()][i] ?? null,
    get length() { return values.size; }
  };
  const ctx = loadSite(root, {localStorage: storage});
  ctx.assert = assert;
  vm.runInContext(`
    const dashboardTestNow = +new Date('2026-03-07T10:00:00');
    const before = dashboardStats(dashboardTestNow);
    assert.equal(before.theoryTotal, 598);
    assert.equal(before.studied, 0);
    assert.equal(before.cardsTotal, 3357);
    assert.equal(before.testsTotal, 70);
    assert.equal(before.accuracy, null);
    assert.equal(before.rows.length, 5);
    assert.equal(before.days.length, 7);
    const first = flashcardData[0];
    const url = flashcardTheory[first.questionId];
    setQuestionStudied(url, true);
    dashboardRecordActivity('study', url, dashboardTestNow);
    dashboardRecordActivity('study', url, dashboardTestNow);
    const progress = rateFlashcard(emptyFlashcardProgress(), first.id, 0, 'again', dashboardTestNow);
    localStorage.setItem(flashcardKey, JSON.stringify(progress));
    dashboardRecordActivity('card', null, dashboardTestNow);
    const subject = subjects.find(x=>x.id==='biochemistry');
    const topic = quizzes[subject.id].find(q=>q.examTopic);
    const attempt = {subject,topic};
    dashboardSaveTest(attempt, 2, topic.questions.length, dashboardTestNow);
    dashboardSaveTest(attempt, 2, topic.questions.length, dashboardTestNow);
    const after = dashboardStats(dashboardTestNow);
    assert.equal(after.studied, 1);
    assert.equal(after.reviewed, 1);
    assert.ok(after.unlocked > 0);
    assert.equal(after.tested, 1);
    assert.equal(after.attempts.length, 1);
    assert.equal(after.totalAnswers, topic.questions.length);
    assert.equal(after.correctAnswers, 2);
    assert.equal(after.weak.length, 1);
    assert.equal(after.days.at(-1).study, 1);
    assert.equal(after.days.at(-1).review, 1);
    assert.equal(after.days.at(-1).tests, 1);
    dashboardSaveTest({subject,topic}, topic.questions.length, topic.questions.length, dashboardTestNow+60000);
    const newer=dashboardStats(dashboardTestNow+60000);
    assert.equal(newer.tested, 1);
    assert.equal(newer.attempts.length, 2);
    assert.equal(newer.weak.length, 0);
    setQuestionStudied(url,false);
    const unmarked=dashboardStats(dashboardTestNow+60000);
    assert.equal(unmarked.studied,0);
    assert.equal(unmarked.unlocked,0);
    assert.equal(unmarked.reviewed,1);
  `, ctx);
  const reopened = loadSite(root, {localStorage:storage});
  const persisted=vm.runInContext('dashboardStats(+new Date("2026-03-07T10:01:00"))', reopened);
  assert.equal(persisted.attempts.length,2);
  assert.equal(persisted.reviewed,1);
  assert.equal(persisted.studied,0);
  assert.equal(persisted.days.at(-1).tests,2);
});
