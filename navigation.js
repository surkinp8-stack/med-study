/* One index of real materials, using their existing deep links. No content is copied into storage. */
const navKinds = {subject:'Предметы', topic:'Темы', theory:'Ответы', cards:'Карточки', test:'Тесты', practical:'Практика', simulation:'Симуляции', page:'Разделы'};
const navExtraPages = [
 ['#study','Умное повторение','План на 5, 15 или 30 минут. Карточки к повторению.'],
 ['#cards','Карточки','Интервальное повторение изученных вопросов.'],
 ['#tests','Тесты','Самопроверка по темам и дополнительные тесты.'],
 ['#mistakes','Работа над ошибками','Повторяй вопросы, в которых ошибся.'],
 ['#favorites','Избранное','Сохранённые ответы для быстрого доступа.'],
 ['#knowledge','Карта знаний','70 тем и связи между дисциплинами.'],
 ['#dashboard','Мой прогресс','Статистика учёбы, тестов и повторений.'],
 ['#dentistry/practical','Практические задания','102 навыка и 52 рисунка зубов.'],
 ['#simulations','Все симуляции','Интерактивные лаборатории по предметам.']
];
let navIndexCache;
function navText(text) {
 return String(text??'').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&amp;/gi,'&').replace(/&(?:lt|gt|quot|apos|#39);/gi,' ').replace(/ /g,' ').replace(/\s+/g,' ').trim();
}
function navNormalize(text) {return navText(text).toLocaleLowerCase('ru').replace(/ё/g,'е');}
function navTheoryRows() {
 return [...bioTopics.flatMap(topic=>topic.numbers.filter(n=>bioAnswers[n]).map(n=>({kind:'theory',subject:'biochemistry',route:bioBase+'q'+n,title:bioQuestions[n-1],context:topic.title,number:n,body:bioAnswers[n].html+' '+bioAnswers[n].points.join(' ')}))),
 ...subjects.filter(s=>s.id!=='biochemistry').flatMap(s=>(theoryLessons[s.id]??[]).filter(l=>isExamLesson(s,l)).flatMap(l=>l.sections.filter(q=>q.id&&q.status==='Ответ готов').map(q=>({kind:'theory',subject:s.id,route:theoryQuestionUrl(s,l,q),title:`${q.number}. ${q.title}`,context:l.title,number:q.number,body:q.body}))))];
}
function navSubjectTopics(id) {
 return (examQuizTopics[id]??[]).map((topic,i)=>{
  const alias=topic.id==='t1'?'amino-acids-proteins':topic.id;
  const cards=flashcardData.filter(c=>c.subject===id&&c.topic===alias);
  const questionRoutes=[...new Set(cards.map(c=>flashcardTheory[c.questionId]).filter(Boolean))];
  const quiz=examQuizFor(id,topic.id);
  return {title:topic.title,number:i+1,route:'#'+id+'/theory/'+topic.id,cardLink:cards.length?'#cards/'+id+'/'+alias:null,testLink:quiz?'#'+id+'/tests/'+quiz.id:null,questionRoutes,cardCount:cards.length,testCount:quiz?.questions.length??0};
 });
}
function navSearchIndex() {
 if(navIndexCache)return navIndexCache;
 const rows=[...subjects.map(s=>({kind:'subject',subject:s.id,route:'#'+s.id,title:s.name,body:s.description})),...navTheoryRows()];
 for(const s of subjects){
  for(const t of navSubjectTopics(s.id)){
   rows.push({kind:'topic',subject:s.id,route:t.route,title:t.title,context:`Вопросов: ${t.questionRoutes.length}`});
   if(t.cardLink) rows.push({kind:'cards',subject:s.id,route:t.cardLink,title:t.title,context:`Карточек: ${t.cardCount}`});
  }
  for(const quiz of quizzes[s.id]??[]) rows.push({kind:'test',subject:s.id,route:'#'+s.id+'/tests/'+quiz.id,title:quiz.title,context:`Заданий: ${quiz.questions.length}`,body:quiz.description+' '+quiz.questions.map(q=>q.prompt??q.question??'').join(' ')});
 }
 for(const [mode,items] of Object.entries(practicalData))for(const q of items) rows.push({kind:'practical',subject:'dentistry',route:practicalPath(mode,q.number),title:`${q.number}. ${q.question}`,context:(mode==='drawing'?'Рисунки зубов':'Практические навыки')+' · '+q.group,number:q.number,body:q.answer.join(' ')});
 for(const [id,s] of Object.entries(simulations))rows.push({kind:'simulation',subject:id,route:'#'+id+'/'+s.id,title:s.title,context:s.caption,body:s.description});
 for(const [route,title,body] of navExtraPages)rows.push({kind:'page',route,title,body});
 const unique=new Map(rows.map(row=>[row.kind+'|'+row.route,row]));
 navIndexCache=[...unique.values()].map(row=>({...row,heading:navNormalize(row.title),terms:navNormalize((row.context??'')+' '+(subjects.find(s=>s.id===row.subject)?.name??'')),bodyText:navNormalize(row.body)}));
 return navIndexCache;
}
function navSearch(query,kind='',subject='') {
 const term=navNormalize(query).replace(/^№\s*/,'').trim();
 if(!term)return [];
 const tokens=term.split(/\s+/).filter(Boolean);
 const matches=(text,token)=>text.includes(token)||(/^[а-я]{5,}$/.test(token)&&/[аяеиыуью]$/.test(token)&&text.includes(token.slice(0,-1)));
 const number=/^\d+$/.test(term)?Number(term):null;
 return navSearchIndex().flatMap(row=>{
  if(kind&&row.kind!==kind||subject&&row.subject!==subject)return [];
  let score=0;
  if(number!==null){if(Number(row.number)!==number)return [];score=100;}
  else {
   const hay=row.heading+' '+row.terms+' '+row.bodyText;
   if(!tokens.every(token=>matches(hay,token)))return [];
   score=(row.heading===term?160:row.heading.includes(term)?100:0)+(row.terms.includes(term)?28:0)+tokens.filter(t=>matches(row.heading,t)).length*12+tokens.filter(t=>matches(row.terms,t)).length*3+(row.bodyText.includes(term)?2:0);
  }
  return [{row,score}];
 }).sort((a,b)=>b.score-a.score||a.row.title.localeCompare(b.row.title,'ru')).map(x=>x.row);
}
function navSafeDecode(value) {try{return decodeURIComponent(value??'')}catch{return ''}}
function navState(){return dashboardRead('navigation',{});}
function navRecent(route){
 if(route===undefined){const recent=navState().recent;return typeof recent==='string'?navSearchIndex().find(r=>r.kind==='theory'&&r.route===recent):undefined;}
 if(navSearchIndex().some(r=>r.kind==='theory'&&r.route===route)) dashboardWrite('navigation',{...navState(),recent:route});
}
function navFavorite(row) {
 if(row.subject==='biochemistry')return bioHas('fav'+row.number);
 return Array.isArray(navState().favorites)&&navState().favorites.includes(row.route);
}
function navToggleFavorite(row) {
 const enabled=!navFavorite(row);
 if(row.subject==='biochemistry')bioSet('fav'+row.number,enabled);
 else {
  const state=navState(),favorites=new Set(Array.isArray(state.favorites)?state.favorites:[]);
  if(enabled)favorites.add(row.route);else favorites.delete(row.route);
  dashboardWrite('navigation',{...state,favorites:[...favorites]});
 }
 return enabled;
}
function navResult(row, favorite=false){
 const subject=subjects.find(s=>s.id===row.subject);
 return `<div class="nav-result"><a href="${row.route}"><div class="nav-result-meta"><span class="nav-pill">${navKinds[row.kind]}</span>${subject?`<span>${dashboardEscape(subject.name)}</span>`:''}${row.context?`<span>${dashboardEscape(row.context)}</span>`:''}</div><strong>${dashboardEscape(row.title)}</strong></a>${favorite?`<button class="nav-bookmark" type="button" data-favorite="${row.route}" aria-label="Убрать из избранного" title="Убрать из избранного">★</button>`:'<span class="arrow" aria-hidden="true">→</span>'}</div>`;
}
function renderGlobalSearch(root, initial, initialKind, initialSubject){
 root.innerHTML=`<div class="nav-page-heading"><p class="eyebrow">По всем дисциплинам</p><h1 tabindex="-1">Поиск по MedLab</h1><p>Найди тему, термин, экзаменационный вопрос или задание. Можно искать по номеру.</p></div><form class="nav-search-form" role="search"><label class="search"><input type="search" id="global-query" placeholder="Например: гликолиз, № 42, адгезия" aria-label="Поисковый запрос" value="${dashboardEscape(initial)}"></label><button class="primary-button">Найти</button></form><div class="nav-filters"><label>Тип материала <select id="global-kind"><option value="">Все материалы</option>${Object.entries(navKinds).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label><label>Дисциплина <select id="global-subject"><option value="">Все дисциплины</option>${subjects.map(s=>`<option value="${s.id}">${dashboardEscape(s.name)}</option>`).join('')}</select></label></div><div id="global-results" aria-live="polite"></div>`;
 const input=root.querySelector('#global-query'),kind=root.querySelector('#global-kind'),subject=root.querySelector('#global-subject'),out=root.querySelector('#global-results');
 kind.value=Object.hasOwn(navKinds,initialKind)?initialKind:'';subject.value=subjects.some(s=>s.id===initialSubject)?initialSubject:'';
 let limit=30,timer;
 const render=()=>{const q=input.value.trim(),rows=navSearch(q,kind.value,subject.value);out.innerHTML=!q?'<div class="placeholder">Введи термин, название темы или номер вопроса.</div>':`<p class="nav-results-count">Найдено: ${rows.length}</p>${rows.length?`<div class="nav-results-list">${rows.slice(0,limit).map(r=>navResult(r)).join('')}</div>${rows.length>limit?`<button type="button" id="global-more" class="secondary-button">Показать ещё (${rows.length-limit})</button>`:''}`:'<div class="placeholder">Ничего не найдено. Попробуй более короткий запрос или сними фильтры.</div>'}`;out.querySelector('#global-more')?.addEventListener('click',()=>{limit+=30;render()});};
 const update=()=>{limit=30;render();};
 const persistQuery=()=>{const q=input.value.trim();const filters=kind.value||subject.value?'/'+kind.value+'/'+subject.value:'';history.replaceState(null,'','#search'+(q||filters?'/'+encodeURIComponent(q)+filters:''));document.getElementById('search').value=q;};
 input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(!root.hidden){update();persistQuery()}},120)});
 root.querySelector('form').addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);update();persistQuery();});
 kind.addEventListener('change',()=>{update();persistQuery()});subject.addEventListener('change',()=>{update();persistQuery()});render();
}
function renderPreparation(root){
 const recent=navRecent();
 const cards=[['#study','Умное повторение','5, 15 или 30 минут. План из изученных вопросов.','На сегодня'],['#cards','Карточки','Выбери предмет или тему и повторяй по расписанию.','Повторение'],['#tests','Тесты','Проверь себя по каждой экзаменационной теме.','Самопроверка'],['#mistakes','Работа над ошибками','Повторяй только вопросы с неверными ответами.',`Ошибок: ${mistakeCounts().open}`],['#dentistry/practical','Практика пропедевтики','Клинические навыки и рисунки зубов.','154 задания'],['#favorites','Избранное','Сохрани важные ответы, чтобы не искать заново.','Закладки']];
 root.innerHTML=`<div class="nav-page-heading"><p class="eyebrow">Учёба в твоём ритме</p><h1 tabindex="-1">Подготовка</h1><p>От чтения к практике: выбери, чем хочешь заняться сегодня.</p></div>${recent?`<a class="nav-resume" href="${recent.route}"><span><small>Продолжить изучение</small><strong>${dashboardEscape(recent.title)}</strong></span><span class="arrow">→</span></a>`:''}<div class="nav-hub-grid">${cards.map(([route,title,description,label])=>`<a class="subject-card" href="${route}"><span class="material-type">${label}</span><h3>${title}</h3><p>${description}</p><div class="card-bottom"><span>Открыть</span><span class="arrow">→</span></div></a>`).join('')}</div>`;
}
function renderFavorites(root){
 const rows=navSearchIndex().filter(r=>r.kind==='theory'&&navFavorite(r));
 root.innerHTML=`<a class="back" href="#prepare">← Подготовка</a><div class="nav-page-heading"><h1 tabindex="-1">Избранное</h1><p>Все сохранённые ответы в одном месте, включая прежние закладки по биохимии.</p></div>${rows.length?`<div class="nav-results-list">${rows.map(r=>navResult(r,true)).join('')}</div>`:'<div class="placeholder">Пока нет сохранённых ответов. Открой любой вопрос и нажми «В избранное».</div><a class="primary-button" href="#">К предметам</a>'}`;
 root.querySelectorAll('[data-favorite]').forEach(button=>button.addEventListener('click',()=>{const row=rows.find(r=>r.route===button.dataset.favorite);if(row)navToggleFavorite(row);renderFavorites(root);root.querySelector('h1').focus({preventScroll:true})}));
}
function navMountQuestionBookmark(root,route){
 const row=navSearchIndex().find(r=>r.kind==='theory'&&r.route===route);if(!row)return;
 navRecent(route);
 // Retain the original biochemical favourite control and data; use the same accessible label everywhere.
 const existing=root.querySelector('[data-flag^="fav"]');
 if(existing){const sync=()=>{existing.textContent=navFavorite(row)?'★ В избранном':'☆ В избранное';};sync();existing.addEventListener('click',sync);return;}
 const h=root.querySelector('h1');if(!h)return;
 const button=document.createElement('button');button.type='button';button.className='nav-bookmark-question secondary-button';
 const sync=()=>{const fav=navFavorite(row);button.textContent=fav?'★ В избранном':'☆ В избранное';button.setAttribute('aria-pressed',String(fav));};sync();button.addEventListener('click',()=>{navToggleFavorite(row);sync()});h.after(button);
}
function navRenderResume(){
 const el=document.getElementById('home-resume');if(!el)return;
 const recent=navRecent();el.hidden=!recent;if(recent){el.href=recent.route;el.querySelector('strong').textContent=recent.title;}
}
