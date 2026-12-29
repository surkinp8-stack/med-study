const smartDurations = {5:6, 15:18, 30:36};
function smartMinutes(value) { const n=Number(value); return Object.hasOwn(smartDurations,n)?n:15; }

function smartPlan(minutes=15, now=Date.now(), progress=loadFlashcardProgress()) {
  minutes=smartMinutes(minutes);
  const today=flashcardDay(now);
  const weak = new Map(), latest=new Map();
  for(const row of dashboardAttempts()){
    const key=row.subject+'/'+row.topic;
    if(latest.has(key)) continue;
    latest.set(key,row);
    const quiz=quizzes[row.subject]?.find(q=>q.id===row.topic);
    if(!quiz?.theoryId || row.score/row.total>=.7)continue;
    const topic=quiz.theoryId==='t1'?'amino-acids-proteins':quiz.theoryId;
    const topicKey=row.subject+'/'+topic;
    if(!weak.has(topicKey)||weak.get(topicKey).score/weak.get(topicKey).total>row.score/row.total) weak.set(topicKey,row);
  }
  const eligible=studiedFlashcards(flashcardData);
  const repeat=[], due=[], fresh=[];
  let waiting=0;
  for(const card of eligible){
    const rec=progress.cards[card.id];
    if(!rec){fresh.push(card);continue;}
    if(rec.dueDay===null){
      if(rec.repeatAt<=now || rec.repeatAfter<=progress.reviews)repeat.push(card);
      else waiting++;
    }else if(rec.dueDay<=today)due.push(card);
  }
  const weakScore=card=>{const row=weak.get(card.subject+'/'+card.topic);return row?row.score/row.total:1;};
  const sortPriority=(a,b)=>weakScore(a)-weakScore(b)
    || ((progress.cards[a.id]?.lastRating==='hard'?0:1)-(progress.cards[b.id]?.lastRating==='hard'?0:1))
    || (progress.cards[a.id]?.lastReviewedAt??0)-(progress.cards[b.id]?.lastReviewedAt??0)
    || a.id.localeCompare(b.id);
  repeat.sort((a,b)=>(progress.cards[a.id].repeatAt??0)-(progress.cards[b.id].repeatAt??0)||sortPriority(a,b));
  due.sort((a,b)=>progress.cards[a.id].dueDay.localeCompare(progress.cards[b.id].dueDay)||sortPriority(a,b));
  // Distribute unseen eligible cards across subjects rather than open one huge deck.
  const pools=new Map();
  for(const c of fresh.sort(sortPriority)){if(!pools.has(c.subject))pools.set(c.subject,[]);pools.get(c.subject).push(c);}
  const balanced=[];
  while([...pools.values()].some(list=>list.length)){
    const order=[...pools.values()].filter(list=>list.length).sort((a,b)=>weakScore(a[0])-weakScore(b[0]));
    for(const pool of order)balanced.push(pool.shift());
  }
  const cap=smartDurations[minutes], cards=[...repeat,...due,...balanced].slice(0,cap);
  const selectedDue=cards.filter(c=>progress.cards[c.id]).length;
  const bySubject=subjects.map(subject=>({subject,count:cards.filter(c=>c.subject===subject.id).length})).filter(row=>row.count);
  const weakRows=[...weak.values()].sort((a,b)=>a.score/a.total-b.score/b.total||b.time-a.time);
  let nextTheory;
  for(const row of weakRows){
    const quiz=quizzes[row.subject].find(q=>q.id===row.topic);
    if(quiz?.source?.startsWith('#')){nextTheory=quiz.source;break;}
  }
  if(!nextTheory)nextTheory=Object.values(flashcardTheory).find(route=>!questionStudied(route));
  return {minutes,cap,cards,selectedDue,selectedFresh:cards.length-selectedDue,allDue:repeat.length+due.length,allFresh:fresh.length,waiting,bySubject,weakRows,nextTheory};
}

function renderSmartStudy(root,minutes=15) {
  const plan=smartPlan(minutes);
  const more=Math.max(0,plan.allDue+plan.allFresh-plan.cards.length);
  root.innerHTML=`
    <a class="back" href="#dashboard">← Мой прогресс</a>
    <div class="smart-head"><p class="eyebrow">MEDLAB · УМНОЕ ПОВТОРЕНИЕ</p><h1 tabindex="-1">План на сегодня</h1><p>Одна очередь по всем предметам. Сначала карточки, которые пора повторить, затем новые из уже изученных вопросов.</p></div>
    <div class="smart-duration" aria-label="Сколько времени есть?">${[5,15,30].map(n=>`<a href="#study/${n}" ${plan.minutes===n?'aria-current="page"':''}><strong>${n} мин</strong><small>до ${smartDurations[n]} карточек</small></a>`).join('')}</div>
    <div class="smart-hero">
      <div><p class="smart-kicker">ПЕРСОНАЛЬНАЯ СЕССИЯ</p><h2>${plan.cards.length} <span>карточек</span></h2>
      <p>${plan.selectedDue} к повторению + ${plan.selectedFresh} новых${more?' · ещё '+more+' доступны вне этой сессии':''}.</p>
      ${plan.cards.length?`<a class="smart-cta" href="#cards/daily/${plan.minutes}">Начать подготовку →</a>`:`<a class="smart-cta" href="${plan.nextTheory||'#dashboard'}">${plan.nextTheory?'Перейти к теории':'Мой прогресс'} →</a>`}</div>
      <div class="smart-clock" aria-label="Ориентировочная длительность ${plan.minutes} минут"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><path d="M50 12V6M50 88v6M12 50H6m82 0h6M50 50V25m0 25 20 12"/></svg><strong>${plan.minutes}<small>мин</small></strong></div>
    </div>
    <div class="smart-layout"><section class="smart-panel"><h2>Очередь карточек</h2>
      ${plan.cards.length?plan.bySubject.map(r=>`<div class="smart-subject">${symbol(r.subject)}<strong>${dashboardEscape(r.subject.name)}</strong><span>${r.count}</span></div>`).join(''):`<p class="smart-empty">Нет карточек, готовых к повторению. Отметь теорию изученной, чтобы открыть новые. ${plan.waiting?'Некоторые оценки «Не помню» вернутся после короткой паузы.':''}</p>`}
      <p class="smart-note">Количество приблизительно соответствует выбранному времени; дополнительные повторения «Не помню» могут увеличить сессию.</p>
    </section>
    <section class="smart-panel"><h2>Следующий фокус</h2>
      ${plan.weakRows.length?plan.weakRows.slice(0,3).map(row=>{const quiz=quizzes[row.subject].find(q=>q.id===row.topic);return `<div class="smart-focus"><strong>${dashboardEscape(quiz.title)}</strong><span class="smart-low">Последний результат: ${Math.round(row.score/row.total*100)}%</span><div><a class="smart-link" href="${dashboardEscape(quiz.source||('#'+row.subject))}">Повторить теорию</a><a class="smart-link" href="#${dashboardEscape(row.subject)}/tests/${dashboardEscape(row.topic)}">Проверить себя →</a></div></div>`}).join(''):'<p class="smart-empty">Слабые темы появятся после завершённых тестов. Пока можно продолжить теорию или выбрать любую тему для самопроверки.</p>'}
      ${plan.nextTheory?`<a class="smart-link" href="${dashboardEscape(plan.nextTheory)}">Рекомендованная теория →</a>`:''}
      <a class="smart-link" href="#tests">Все тесты →</a>
    </section></div><p class="smart-note">Очередь обновляется по твоим ответам и существующему расписанию карточек. Сроки и оценки не сбрасываются. Данные локальные.</p>`;
}
