const practicalStoragePrefix = 'medlab.practical.v1/';
const practicalTemporary = new Set();

function practicalMarked(mode, number) {
  const key = practicalStoragePrefix + mode + '/' + number;
  try { return localStorage.getItem(key) === '1'; }
  catch { return practicalTemporary.has(key); }
}

function practicalSetMarked(mode, number, done) {
  const key = practicalStoragePrefix + mode + '/' + number;
  if (done) practicalTemporary.add(key); else practicalTemporary.delete(key);
  try { if (done) localStorage.setItem(key, '1'); else localStorage.removeItem(key); }
  catch { /* Continue without persistent storage. */ }
}

function practicalPath(mode, number) {
  return '#dentistry/practical/' + mode + (number === undefined ? '' : '/' + number);
}
function practicalEscape(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}
function practicalLine(value) {
  return practicalEscape(value).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}
function practicalOriginalLink() {
  return '<a class="source" href="https://s.siteapi.org/fe142e724ead093.ru/docs/e88uvkj307k8cwkcw4cwwgggg48s4s" target="_blank" rel="noopener">Исходный список ЧГУ (2025–2026) ↗</a>';
}
function practicalSummary(mode) {
  const rows = practicalData[mode];
  const done = rows.filter(row => practicalMarked(mode, row.number)).length;
  return {done, total:rows.length};
}
function practicalTabs(mode) {
  return '<div class="practical-tabs" aria-label="Виды практических заданий">'+
    [['skills','Практические навыки'], ['drawing','Рисование зубов']].map(([key,title])=>{
      const {done,total} = practicalSummary(key);
      return `<a href="${practicalPath(key)}" class="practical-tab" ${key===mode?'aria-current="page"':''}><span><strong>${title}</strong><small>${done} / ${total} пройдено</small></span><progress max="${total}" value="${done}" aria-label="Прогресс: ${title}"></progress></a>`;
    }).join('')+'</div>';
}

function renderPractical(root, mode = 'skills', number) {
  if (!Object.hasOwn(practicalData, mode)) mode = 'skills';
  const rows = practicalData[mode];
  const drawing = mode === 'drawing';
  if (number) {
    const row = rows.find(x => x.number === number);
    if (!row) return false;
    const complete = practicalMarked(mode, number);
    root.innerHTML = `
      <a class="back" href="${practicalPath(mode)}">← ${drawing?'Рисование зубов':'Практические навыки'}</a>
      <div class="practical-detail">
        <p class="eyebrow">${drawing?'РИСОВАНИЕ ЗУБОВ':'ПРАКТИЧЕСКИЕ НАВЫКИ'} · ${practicalEscape(row.group)}</p>
        <h1 tabindex="-1">Задание №${number}</h1>
        <p class="practical-prompt">${practicalEscape(row.question)}</p>
        <div class="practical-task-progress"><progress value="${number}" max="${rows.length}" aria-label="Номер задания"></progress><small>${number} / ${rows.length}</small></div>
        <div class="practical-await"><div><strong>Попробуй выполнить самостоятельно</strong><p>${drawing?'Нарисуй три указанные проекции на бумаге или планшете, затем сверь ориентиры.':'Сформулируй ответ или отработай навык на учебном фантоме по правилам кафедры, затем проверь разбор.'}</p></div><button class="primary-button" id="practical-reveal" aria-expanded="false" aria-controls="practical-answer">${drawing?'Показать ориентиры':'Показать разбор'}</button></div>
        <section class="practical-answer" id="practical-answer" hidden>
          <p class="eyebrow">САМОПРОВЕРКА</p><h2 tabindex="-1">${drawing?'Что должно быть на рисунке':'Разбор задания'}</h2>
          <ol class="practical-points">${row.answer.map(line=>'<li>'+practicalLine(line)+'</li>').join('')}</ol>
          <h3>Повторить теорию</h3><div class="practical-references">${row.references.map(ref=>`<a class="secondary-button" href="${practicalEscape(ref.url)}">Вопрос №${ref.number} →</a>`).join('')}</div>
          ${row.sources.length?'<h3>Дополнительные источники</h3><ul class="practical-sources">'+row.sources.map(key=>{const [label,url]=practicalSources[key]; return '<li><a href="'+practicalEscape(url)+'" target="_blank" rel="noopener">'+practicalEscape(label)+' ↗</a></li>'}).join('')+'</ul>':''}
          <p class="practical-note">${drawing?'В исходной методичке нет готовых иллюстраций. Здесь приведены ориентиры типичной анатомии, не замена атласу.':'Учебный разбор, не инструкция для самостоятельного лечения пациентов. Инвазивные навыки — на фантоме и под наблюдением преподавателя; клинические решения — по действующему протоколу.'}</p>
          <button type="button" class="secondary-button practical-done" id="practical-done" aria-pressed="${complete}">${complete?'✓ Пройдено':'Отметить пройденным'}</button>
        </section>
        <div class="practical-next">${number>1?`<a class="secondary-button" href="${practicalPath(mode,number-1)}">← Предыдущее</a>`:'<span></span>'}
          ${number<rows.length?`<a class="primary-button" href="${practicalPath(mode,number+1)}">Следующее →</a>`:`<a class="primary-button" href="${practicalPath(mode)}">К списку →</a>`}
        </div>
      </div>`;
    const reveal = root.querySelector('#practical-reveal');
    const answer = root.querySelector('#practical-answer');
    reveal.addEventListener('click',()=>{
      answer.hidden=!answer.hidden;
      reveal.setAttribute('aria-expanded',String(!answer.hidden));
      reveal.textContent=answer.hidden?(drawing?'Показать ориентиры':'Показать разбор'):'Скрыть ответ';
      if(!answer.hidden) answer.querySelector('h2').focus({preventScroll:true});
    });
    let selected = complete;
    root.querySelector('#practical-done').addEventListener('click',event=>{
      selected = !selected;
      practicalSetMarked(mode,number,selected);
      event.currentTarget.setAttribute('aria-pressed',String(selected));
      event.currentTarget.textContent=selected?'✓ Пройдено':'Отметить пройденным';
    });
    return true;
  }
  root.innerHTML = `
    <a class="back" href="#dentistry">← Пропедевтическая стоматология</a>
    <div class="practical-head"><p class="eyebrow">ЧГУ · ЭКЗАМЕНАЦИОННЫЙ СПИСОК</p><h1 tabindex="-1">Практическая подготовка</h1><p>102 задания на навыки и 52 задания на рисунки. Оригинальные формулировки, учебные разборы и самостоятельный контроль.</p>${practicalOriginalLink()}</div>
    ${practicalTabs(mode)}
    <div class="practical-filters"><label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/></svg><input id="practical-search" type="search" placeholder="Найти по номеру или тексту" aria-label="Поиск практических заданий"></label><label class="practical-select"><span class="practical-sr">Группа</span><select id="practical-group"><option value="">Все группы</option>${[...new Set(rows.map(r=>r.group))].map(group=>`<option value="${practicalEscape(group)}">${practicalEscape(group)}</option>`).join('')}</select></label><label class="practical-check"><input id="practical-unfinished" type="checkbox"> Не пройденные</label></div>
    <div class="practical-count" role="status"></div><div class="practical-list"></div>
    <p class="practical-note">${drawing?'52 задания, включая повторы из оригинального списка; оригинальный PDF не содержит изображений.':'Разборы предназначены для обучения. Инвазивные навыки отрабатываются на фантоме под руководством преподавателя.'} Отметки сохраняются только в этом браузере.</p>
  `;
  const search = root.querySelector('#practical-search'), group=root.querySelector('#practical-group'), unfinished=root.querySelector('#practical-unfinished');
  function list() {
    const input=search.value.trim().toLocaleLowerCase('ru').replace(/^№\s*/,'');
    const found=rows.filter(row=>(!group.value||row.group===group.value)&&(!unfinished.checked||!practicalMarked(mode,row.number))&&(!input||String(row.number)===input||row.question.toLocaleLowerCase('ru').includes(input)));
    root.querySelector('.practical-count').textContent=found.length+' из '+rows.length+' заданий';
    root.querySelector('.practical-list').innerHTML=found.length?found.map(row=>{
      const done=practicalMarked(mode,row.number);
      return `<a class="practical-row" href="${practicalPath(mode,row.number)}"><span class="practical-number ${done?'is-done':''}">${done?'✓':row.number}</span><span class="practical-row-text"><strong>${practicalEscape(row.question)}</strong><small>${practicalEscape(row.group)} · №${row.number}</small></span><span class="arrow" aria-hidden="true">→</span></a>`;
    }).join(''):'<p class="placeholder">Задания не найдены.</p>';
  }
  search.addEventListener('input',list);group.addEventListener('change',list);unfinished.addEventListener('change',list);
  list();
  return true;
}
