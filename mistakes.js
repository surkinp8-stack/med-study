/* One record per question, shared between legacy and exam-topic selections. */
const mistakePrefix = 'mistake/';
let mistakeCatalogCache;
function mistakeId(subject, question) {
 return subject+'/'+encodeURIComponent(question.prompt.trim().toLocaleLowerCase('ru'));
}
function mistakeCatalog() {
 if (mistakeCatalogCache) return mistakeCatalogCache;
 const map=new Map();
 for(const [subject,items] of Object.entries(quizzes)){
   for(const topic of items||[]){
     if(!Array.isArray(topic.questions))continue;
     for(const question of topic.questions){
       if(!question||typeof question.prompt!=='string')continue;
       const id=mistakeId(subject,question), old=map.get(id);
       if(!old||(!old.question.sourceRoute&&question.sourceRoute)||(!old.topic.examTopic&&topic.examTopic&&Boolean(old.question.sourceRoute)===Boolean(question.sourceRoute))) {
         map.set(id,{id,subject,topic,question});
       }
     }
   }
 }
 mistakeCatalogCache=map;
 return map;
}
function mistakeRecords() {
 const keys=new Set([...dashboardMemory.keys()].filter(k=>k.startsWith(mistakePrefix)));
 try {
   for(let i=0;i<localStorage.length;i++){
     const storageKey=localStorage.key(i);
     if(storageKey?.startsWith(dashboardPrefix+mistakePrefix))keys.add(storageKey.slice(dashboardPrefix.length));
   }
 } catch {dashboardStorageFailed=true;}
 const catalog=mistakeCatalog(), rows=[];
 for(const key of keys){
   const id=key.slice(mistakePrefix.length), entry=catalog.get(id), rec=dashboardRead(key,null);
   if(!entry||!rec||!Number.isInteger(rec.wrongAttempts)||rec.wrongAttempts<1||!Number.isFinite(rec.lastWrongAt)||rec.lastWrongAt<0||typeof rec.lastWrongAnswer!=='string')continue;
   rows.push({...entry,wrongAttempts:rec.wrongAttempts,lastWrongAt:Math.min(rec.lastWrongAt,8.64e15),lastWrongAnswer:rec.lastWrongAnswer,
     resolvedAt:Number.isFinite(rec.resolvedAt)&&rec.resolvedAt>=rec.lastWrongAt?Math.min(rec.resolvedAt,8.64e15):null});
 }
 return rows.sort((a,b)=>b.lastWrongAt-a.lastWrongAt||b.wrongAttempts-a.wrongAttempts);
}
function mistakeRecordAnswer(subject,question,choice,now=Date.now()) {
 if(!Number.isInteger(choice)||!question.options?.[choice]||!mistakeCatalog().has(mistakeId(subject,question)))return;
 const key=mistakePrefix+mistakeId(subject,question);
 const old=dashboardRead(key,null), count=Number.isInteger(old?.wrongAttempts)&&old.wrongAttempts>0?old.wrongAttempts:0;
 if(choice===question.correct){
   if(count&&old.resolvedAt==null)dashboardWrite(key,{...old,resolvedAt:now});
 }else {
   dashboardWrite(key,{wrongAttempts:count+1,lastWrongAt:now,lastWrongAnswer:String(question.options[choice]),resolvedAt:null});
 }
}
function mistakeOpen(subject='') {
 return mistakeRecords().filter(row=>!row.resolvedAt&&(!subject||row.subject===subject));
}
function mistakeReviewQuestions(subject='') {
 return mistakeOpen(subject).map(row=>({...row.question,mistakeSubject:row.subject,sourceRoute:row.question.sourceRoute||row.topic.source}));
}
function mistakePlain(value) {return String(value??'').replace(/<[^>]*>/g,'');}
function mistakeDate(time){return new Intl.DateTimeFormat('ru',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(time);}
function mistakeCounts(){
 const all=mistakeRecords();
 return {open:all.filter(r=>!r.resolvedAt).length,resolved:all.filter(r=>r.resolvedAt).length,total:all.length};
}
function renderMistakes(root) {
 const records=mistakeRecords(), counts=mistakeCounts();
 root.innerHTML=`
 <a href="#dashboard" class="back">← Мой прогресс</a>
 <div class="mistakes-head"><p class="eyebrow">MEDLAB · САМОПРОВЕРКА</p><h1 tabindex="-1">Работа над ошибками</h1><p>Неверный ответ попадает сюда автоматически. Повтори только вопросы, которые пока вызывают трудности.</p></div>
 <div class="mistakes-hero"><div><p class="mistakes-kicker">ОСТАЛОСЬ ПОВТОРИТЬ</p><h2>${counts.open} <span>вопросов</span></h2><p>${counts.resolved} исправлено · ${counts.total} уникальных вопросов за всё время.</p></div><div class="mistakes-hero-actions"><a class="mistakes-cta" id="mistakes-retry" href="#mistakes/review"${counts.open?'':' hidden'}>Повторить ошибки →</a><a class="mistakes-hero-link" href="#tests">Открыть тесты</a></div></div>
 <div class="mistakes-filters"><label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/></svg><input id="mistakes-search" type="search" placeholder="Поиск вопроса" aria-label="Поиск ошибок"></label>
 <select id="mistakes-subject" aria-label="Дисциплина"><option value="">Все предметы</option>${subjects.filter(s=>quizzes[s.id]?.length).map(s=>`<option value="${s.id}">${dashboardEscape(s.name)}</option>`).join('')}</select>
 <select id="mistakes-state" aria-label="Статус"><option value="open">Нужно повторить</option><option value="resolved">Исправленные</option><option value="all">Все</option></select></div>
 <p class="mistakes-count" role="status"></p><div class="mistakes-list"></div>
 <p class="mistakes-note">История ошибок накапливается с момента добавления этого раздела; старые итоговые баллы не содержали отдельных ответов. Исправленные вопросы сохраняются в истории. Повторение ошибок не изменяет статистику официальных тематических тестов. Данные локальные.</p>`;
 const search=root.querySelector('#mistakes-search'), subject=root.querySelector('#mistakes-subject'), state=root.querySelector('#mistakes-state'), retry=root.querySelector('#mistakes-retry');
 function update(){
   const query=search.value.trim().toLocaleLowerCase('ru'), chosen=subject.value, mode=state.value;
   const filtered=records.filter(r=>(!chosen||r.subject===chosen)&&(!query||mistakePlain(r.question.prompt).toLocaleLowerCase('ru').includes(query))&&(mode==='all'||(mode==='open'?!r.resolvedAt:Boolean(r.resolvedAt))));
   const active=records.filter(r=>!r.resolvedAt&&(!chosen||r.subject===chosen)).length;
   retry.hidden=!active;retry.href='#mistakes/review'+(chosen?'/'+chosen:'');retry.textContent='Повторить '+active+' →';
   root.querySelector('.mistakes-count').textContent=filtered.length+' вопросов'+(query&&active?' · повторение включает все открытые ошибки выбранного предмета':'');
   root.querySelector('.mistakes-list').innerHTML=filtered.length?filtered.map(row=>{
      const subj=subjects.find(s=>s.id===row.subject),source=row.question.sourceRoute||row.topic.source;
      return `<details class="mistakes-item"><summary><span class="mistakes-icon ${row.resolvedAt?'is-corrected':''}" aria-hidden="true">${row.resolvedAt?'✓':'!'}</span><span class="mistakes-summary"><strong>${dashboardEscape(mistakePlain(row.question.prompt))}</strong><small>${dashboardEscape(subj.name)} · ${row.wrongAttempts} неверных · ${dashboardEscape(row.resolvedAt?'исправлен '+mistakeDate(row.resolvedAt):mistakeDate(row.lastWrongAt))}</small></span><span class="arrow" aria-hidden="true">⌄</span></summary>
      <div class="mistakes-answer"><p class="mistakes-wrong">Последний неверный ответ: <strong>${dashboardEscape(mistakePlain(row.lastWrongAnswer))}</strong></p><p class="mistakes-right">Правильный ответ: <strong>${row.question.options[row.question.correct]}</strong></p>
      ${row.question.figure??''}<p>${row.question.explanation||''}</p>
      ${typeof source==='string'&&source.startsWith('#')?`<a class="mistakes-link" href="${dashboardEscape(source)}">К теории →</a>`:''}</div></details>`;
   }).join(''):'<div class="mistakes-empty"><span aria-hidden="true">✦</span><strong>'+(mode==='resolved'?'Пока нет исправленных ошибок':records.length?'По этим условиям ошибок нет':'Чистая тетрадь ошибок')+'</strong><p>'+(records.length?'Измени фильтры или продолжай тренировку.':'Когда ответишь неправильно в любом тесте, вопрос появится здесь.')+'</p><a class="mistakes-link" href="#tests">Перейти к тестам →</a></div>';
 }
 search.addEventListener('input',update);subject.addEventListener('change',update);state.addEventListener('change',update);update();
}
