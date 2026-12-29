/* Curated study connections, not prerequisites. Each endpoint is an existing exam topic. */
const knowledgeConnections = [
 ['biochemistry/t3','biochemistry/t4','Коферменты и активность ферментов'],
 ['biochemistry/t3','biochemistry/t5','Ферментативные реакции энергетического обмена'],
 ['biochemistry/t6','biochemistry/t5','Общие продукты катаболизма углеводов'],
 ['biochemistry/t7','biochemistry/t5','β-окисление, ацетил-КоА и получение энергии'],
 ['biochemistry/t9','biochemistry/t5','Вход углеродных скелетов в энергетический обмен'],
 ['biochemistry/t12','physiology/endocrine','Гормональная регуляция органов и обмена'],
 ['biochemistry/t12','physiology/metabolism','Регуляция обмена в разных состояниях организма'],
 ['biochemistry/t8','physiology/neuromuscular','Ионные каналы, мембранный транспорт и возбуждение'],
 ['biochemistry/t10','physiology/blood','Гемоглобин и функции крови'],
 ['biochemistry/t11','physiology/excretion','Мочеобразование и обмен веществ в почке'],
 ['biochemistry/t14','physiology/cns','Нейромедиаторы и работа ЦНС'],
 ['biochemistry/t15','microbiology/exam-oral-microbiology','Биохимия слюны и метаболизм биоплёнки'],
 ['biochemistry/t15','prevention/exam-caries-risk','Кислотность и минеральный баланс эмали'],
 ['biochemistry/t13','dentistry/exam-oral-examination','Минеральные и органические компоненты тканей зуба'],
 ['physiology/blood','physiology/respiratory','Перенос газов кровью'],
 ['physiology/cardio','physiology/respiratory','Кровообращение и газообмен'],
 ['physiology/neuromuscular','physiology/cns','Возбудимость и передача сигналов'],
 ['physiology/cns','physiology/higher-nervous-activity','Нервная регуляция и высшие функции'],
 ['physiology/digestion','biochemistry/t6','Переваривание и обмен углеводов'],
 ['microbiology/exam-cell-methods','microbiology/exam-organism-groups','Структуры клетки и идентификация микроорганизмов'],
 ['microbiology/exam-nutrition-conditions','microbiology/exam-bacterial-physiology','Питание, энергетика и рост бактерий'],
 ['microbiology/exam-human-microbiota','microbiology/exam-oral-microbiology','Микробные сообщества разных биотопов'],
 ['microbiology/exam-ecology-sterilization','dentistry/exam-infection-control','Контроль микробной контаминации в клинике'],
 ['microbiology/exam-infection','microbiology/exam-antimicrobials','Инфекционный процесс и средства борьбы с ним'],
 ['microbiology/exam-oral-microbiology','prevention/exam-deposits-periodontal-indices','Зубная биоплёнка и пародонт'],
 ['microbiology/exam-oral-microbiology','prevention/exam-caries-risk','Кислотообразующая микробиота и кариес'],
 ['dentistry/exam-clinical-office','dentistry/exam-dental-assistant','Организация приёма и работа ассистента'],
 ['dentistry/exam-restorative-materials','dentistry/exam-caries-restoration','Подбор материала и восстановление дефекта'],
 ['dentistry/exam-oral-examination','dentistry/exam-clinical-review','Методы обследования и инструменты'],
 ['dentistry/exam-local-anesthetics','dentistry/exam-anesthesia-safety','Обезболивание и профилактика осложнений'],
 ['dentistry/exam-endodontic-instruments','dentistry/exam-endodontic-treatment','Инструментальная обработка и лечение каналов'],
 ['dentistry/exam-endodontic-treatment','dentistry/exam-endodontic-materials','Обтурация и подбор материалов'],
 ['dentistry/exam-occlusion','prevention/exam-occlusion-development','Соотношение зубных рядов и развитие прикуса'],
 ['prevention/exam-deposits-periodontal-indices','prevention/exam-professional-hygiene','Отложения, оценка и профессиональная очистка'],
 ['prevention/exam-caries-risk','prevention/exam-exogenous-prevention','Риск кариеса и местные профилактические меры'],
 ['prevention/exam-individual-hygiene-techniques','prevention/exam-hygiene-education','Техника гигиены и обучение пациента'],
 ['prevention/exam-primary-prevention','prevention/exam-caries-risk','Управление факторами риска']
].map(([a,b,label])=>({a:a==='physiology/cardio'?'physiology/cardiovascular':a,b,label}));

function knowledgeTopics(now=Date.now(), progress=loadFlashcardProgress()) {
 const attempts=dashboardAttempts(), latest=new Map();
 for(const a of attempts){const k=a.subject+'/'+a.topic;if(!latest.has(k))latest.set(k,a);}
 return Object.entries(examQuizTopics).flatMap(([subject,topics])=>topics.map(topic=>{
   const alias=topic.id==='t1'?'amino-acids-proteins':topic.id;
   const cards=flashcardData.filter(c=>c.subject===subject&&c.topic===alias);
   const routes=[...new Set(cards.map(c=>flashcardTheory[c.questionId]).filter(Boolean))];
   const studied=routes.filter(questionStudied).length;
   const unlocked=studiedFlashcards(cards), due=flashcardQueue(unlocked,progress,now).counts.due;
   const reviewed=cards.filter(c=>(progress.cards[c.id]?.reviews??0)>0).length;
   const quiz=(quizzes[subject]??[]).find(q=>q.examTopic&&q.theoryId===topic.id);
   const attempt=quiz?latest.get(subject+'/'+quiz.id):null;
   const accuracy=attempt?dashboardPercent(attempt.score,attempt.total):null;
   return {id:subject+'/'+topic.id,topic:topic.id,subject,title:topic.title,total:routes.length,studied,
     percent:dashboardPercent(studied,routes.length),cards:cards.length,reviewed,due,accuracy,
     theory:'#'+subject+'/theory/'+topic.id,cardLink:'#cards/'+subject+'/'+alias,testLink:quiz?'#'+subject+'/tests/'+quiz.id:null,
     state:routes.length&&studied===routes.length?'complete':studied?'active':'new'};
 }));
}
function knowledgeLink(topic){return '#knowledge/'+topic.id;}
function knowledgeState(topic) {return topic.state==='complete'?'Вся теория отмечена':topic.state==='active'?'В процессе':'Ещё не изучено';}
function knowledgeRelated(topic,topics){
 const map=new Map(topics.map(t=>[t.id,t]));
 return knowledgeConnections.filter(e=>e.a===topic.id||e.b===topic.id).map(e=>({topic:map.get(e.a===topic.id?e.b:e.a),label:e.label})).filter(x=>x.topic);
}
function knowledgeDetail(row,topics) {
 const subj=subjects.find(s=>s.id===row.subject), related=knowledgeRelated(row,topics);
 return `<section class="knowledge-detail"><a class="knowledge-close" href="#knowledge">← Все темы</a>
 <div class="knowledge-detail-head">${symbol(subj)}<div><p class="eyebrow">${dashboardEscape(subj.name)}</p><h2>${dashboardEscape(row.title)}</h2></div></div>
 <div class="knowledge-detail-stats"><div><strong>${row.studied}/${row.total}</strong><small>теория</small></div><div><strong>${row.reviewed}/${row.cards}</strong><small>карточки с оценкой</small></div><div><strong>${row.due}</strong><small>к повторению</small></div><div><strong>${row.accuracy===null?'—':row.accuracy+'%'}</strong><small>последний тест</small></div></div>
 ${dashboardMeter(row.studied,row.total,'Изученная теория')}
 <div class="knowledge-actions"><a class="primary-button" href="${row.theory}">Теория →</a><a class="secondary-button" href="${row.cardLink}">Карточки</a>${row.testLink?`<a class="secondary-button" href="${row.testLink}">Тест по теме</a>`:''}</div>
 ${related.length?`<div class="knowledge-related"><h3>Связанные темы</h3>${related.map(({topic,label})=>`<a href="${knowledgeLink(topic)}"><div><strong>${dashboardEscape(topic.title)}</strong><small>${dashboardEscape(label)}</small></div><span class="arrow">→</span></a>`).join('')}</div>`:'<p class="knowledge-note">Для этой темы отдельные межпредметные связи ещё не добавлены.</p>'}
 </section>`;
}
function renderKnowledge(root,subjectId,topicId) {
 const rows=knowledgeTopics();
 const selected=rows.find(row=>row.subject===subjectId&&row.topic===topicId);
 const complete=rows.filter(row=>row.state==='complete').length;
 const active=rows.filter(row=>row.state==='active').length;
 const weak=rows.filter(row=>row.accuracy!==null&&row.accuracy<70).length;
 const known=rows.reduce((n,r)=>n+r.studied,0), total=rows.reduce((n,r)=>n+r.total,0);
 root.innerHTML=`
 <a href="#dashboard" class="back">← Мой прогресс</a>
 <div class="knowledge-head"><p class="eyebrow">MEDLAB · АТЛАС ОБУЧЕНИЯ</p><h1 tabindex="-1">Карта знаний</h1><p>Все экзаменационные темы. Открой узел, чтобы увидеть прогресс, материалы и связи с другими дисциплинами.</p></div>
 <div class="knowledge-overview"><div><span>Изучено вопросов</span><strong>${known}<small> / ${total}</small></strong></div><div><span>Тем изучено</span><strong>${complete}<small> / ${rows.length}</small></strong></div><div><span>В процессе</span><strong>${active}</strong></div><div><span>Слабых тем</span><strong>${weak}</strong></div></div>
 ${selected?knowledgeDetail(selected,rows):''}
 <div class="knowledge-controls"><label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/></svg><input id="knowledge-search" type="search" placeholder="Найти тему" aria-label="Найти тему"></label>
 <select id="knowledge-subject" aria-label="Дисциплина"><option value="">Все предметы</option>${subjects.filter(s=>rows.some(r=>r.subject===s.id)).map(s=>`<option value="${s.id}">${dashboardEscape(s.name)}</option>`).join('')}</select>
 <select id="knowledge-filter" aria-label="Статус"><option value="">Все состояния</option><option value="new">Не начато</option><option value="active">В процессе</option><option value="complete">Теория изучена</option><option value="weak">Тест ниже 70%</option><option value="due">Есть карточки к повторению</option></select></div>
 <div class="knowledge-legend"><span>○ Не начато</span><span class="knowledge-in-progress">◐ В процессе</span><span class="knowledge-complete">✓ Теория изучена</span><span class="knowledge-warning">! Тест ниже 70%</span></div>
 <p class="knowledge-count" role="status"></p><div class="knowledge-map-grid"></div>
 <p class="knowledge-note">Цвет показывает отметки изученности, не гарантирует запоминание. Слабая тема определяется по последней завершённой тематической попытке. Связи — учебные рекомендации.</p>`;
 const search=root.querySelector('#knowledge-search'), subject=root.querySelector('#knowledge-subject'), filter=root.querySelector('#knowledge-filter');
 function update() {
   const query=search.value.trim().toLocaleLowerCase('ru'), chosen=subject.value,state=filter.value;
   const match=rows.filter(row=>(!query||row.title.toLocaleLowerCase('ru').includes(query))&&(!chosen||row.subject===chosen)&&(!state||(state==='weak'?row.accuracy!==null&&row.accuracy<70:state==='due'?row.due>0:row.state===state)));
   root.querySelector('.knowledge-count').textContent=match.length+' из '+rows.length+' тем';
   root.querySelector('.knowledge-map-grid').innerHTML=subjects.filter(s=>match.some(row=>row.subject===s.id)).map(s=>{
      const all=rows.filter(r=>r.subject===s.id), filtered=match.filter(r=>r.subject===s.id), sum=all.reduce((a,r)=>a+r.studied,0), n=all.reduce((a,r)=>a+r.total,0);
      return `<section class="knowledge-lane"><div class="knowledge-lane-title">${symbol(s)}<div><h2>${dashboardEscape(s.name)}</h2><small>${sum} / ${n} вопросов</small></div></div>${dashboardMeter(sum,n,s.name)}
        <div class="knowledge-nodes">${filtered.map(r=>`<a class="knowledge-node knowledge-${r.state}${selected?.id===r.id?' is-selected':''}" href="${knowledgeLink(r)}" ${selected?.id===r.id?'aria-current="page"':''}><span class="knowledge-node-dot" aria-hidden="true">${r.state==='complete'?'✓':r.state==='active'?'◐':'○'}</span><div><strong>${dashboardEscape(r.title)}</strong><small>${r.studied}/${r.total} · ${knowledgeState(r)}${r.due?' · '+r.due+' к повторению':''}</small>${r.accuracy!==null?`<span class="knowledge-score ${r.accuracy<70?'knowledge-warning':''}">Тест: ${r.accuracy}%</span>`:''}</div><span class="knowledge-node-end">${r.percent}%</span></a>`).join('')}</div></section>`;
   }).join('') || '<p class="placeholder">Нет тем по выбранным условиям.</p>';
 }
 search.addEventListener('input',update);subject.addEventListener('change',update);filter.addEventListener('change',update);update();
}
