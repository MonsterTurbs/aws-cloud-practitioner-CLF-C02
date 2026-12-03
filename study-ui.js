/* Local, reversible lesson completion. No account or network storage. */
(() => {
  'use strict';
  const script = document.currentScript;
  const cssURL = new URL('study-ui.css', script.src).href;
  const material = !!document.querySelector('li[data-file]');
  const tableau = !!document.querySelector('#navLinks');
  document.body.classList.add(material ? 'study-material' : tableau ? 'study-tableau' : 'study-course');
  const nodes = [...document.querySelectorAll(tableau ? '#navLinks a[href^="#"]' : material ? 'li[data-file]' : '.lecture[data-path]')];
  const lessons = nodes.map(node => ({node, id: tableau ? node.hash.slice(1) : material ? node.dataset.file : node.dataset.path})).filter(item => !tableau || document.getElementById(item.id));
  if (!lessons.length) return;
  const storageKey = `study-completed:${script.dataset.course}:v1`;
  function enableCodeScrolling(doc) {
    doc.querySelectorAll('pre').forEach(pre => {
      pre.tabIndex = 0;
      pre.setAttribute('role','region');
      pre.setAttribute('aria-label','Code example; scroll horizontally to read long lines');
    });
  }
  if (tableau) enableCodeScrolling(document);
  let completed = new Set();
  try { const stored = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(stored)) completed = new Set(stored.filter(id => lessons.some(item => item.id === id))); } catch {}
  const progress = document.createElement('div');
  progress.className = 'study-progress';
  progress.innerHTML = '<label for="study-progress-bar"></label><progress id="study-progress-bar"></progress><span class="study-status" role="status"></span>';
  (document.querySelector('.sidebar-header,.sidebar-top') || document.querySelector('#navLinks').parentElement).insertBefore(progress, tableau ? document.querySelector('#navLinks') : null);
  const actions = document.createElement('div');
  actions.className = 'study-actions';
  actions.setAttribute('aria-label', 'Lesson progress and navigation');
  const mark = document.createElement('button');
  mark.type = 'button'; mark.className = 'study-button';
  const position = document.createElement('span'); position.className = 'study-position';
  const host = tableau ? document.body : document.querySelector('.topbar,.footer-right') || document.body;
  host.append(actions);
  let current = 0;
  const prev = tableau ? document.createElement('button') : null;
  const next = tableau ? document.createElement('button') : null;
  const title = tableau ? document.createElement('div') : null;
  if (tableau) {
    title.className = 'study-current'; title.setAttribute('aria-live','polite'); actions.append(title);
    prev.type = next.type = 'button'; prev.className = next.className = 'study-button';
    prev.textContent = '← Previous'; next.textContent = 'Next →';
    actions.append(prev);
  }
  actions.append(mark);
  if (next) actions.append(next);
  actions.append(position);
  function render() {
    const item = lessons[current];
    mark.textContent = completed.has(item.id) ? '✓ Marked as done' : 'Mark as done';
    mark.classList.toggle('study-done',completed.has(item.id));
    mark.setAttribute('aria-pressed',String(completed.has(item.id)));
    mark.setAttribute('aria-label',`${completed.has(item.id) ? 'Undo completion' : 'Mark as done'}: ${item.node.dataset.title || item.node.textContent.trim()}`);
    position.textContent = `${current + 1} / ${lessons.length}`;
    progress.querySelector('label').textContent = `${completed.size} of ${lessons.length} completed · ${Math.round(completed.size / lessons.length * 100)}%`;
    const bar = progress.querySelector('progress'); bar.max = lessons.length; bar.value = completed.size;
    lessons.forEach(({node,id}) => node.classList.toggle('study-complete',completed.has(id)));
    if (tableau) { prev.disabled = current === 0; next.disabled = current === lessons.length - 1; title.textContent = item.node.textContent.trim(); }
  }
  function sync() {
    const index = lessons.findIndex(({node,id}) => tableau ? id === decodeURIComponent(location.hash.slice(1)) : node.classList.contains('active'));
    if (index >= 0) current = index;
    render();
  }
  mark.addEventListener('click', () => {
    const id = lessons[current].id;
    completed.has(id) ? completed.delete(id) : completed.add(id);
    try { localStorage.setItem(storageKey,JSON.stringify([...completed])); }
    catch { progress.querySelector('.study-status').textContent = 'Progress stays in this tab; browser storage is unavailable.'; }
    render();
  });
  window.addEventListener('storage',event => {
    if (event.key !== storageKey) return;
    try { const value = JSON.parse(event.newValue || '[]'); if (Array.isArray(value)) completed = new Set(value.filter(id => lessons.some(item => item.id === id))); render(); } catch {}
  });
  if (material) {
    lessons.forEach(({node}) => {
      node.tabIndex = 0; node.setAttribute('role','button');
      node.addEventListener('keydown',event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); node.click(); } });
    });
    if (!nodes.some(node => node.classList.contains('active'))) lessons[0].node.click();
  }
  if (tableau) {
    const go = index => { current = index; lessons[index].node.click(); sync(); };
    prev.addEventListener('click',() => { if (current > 0) go(current - 1); });
    next.addEventListener('click',() => { if (current < lessons.length - 1) go(current + 1); });
    let scheduled = false;
    window.addEventListener('scroll',() => {
      if (scheduled) return; scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        let index = 0;
        lessons.forEach(({id},i) => { if (document.getElementById(id).getBoundingClientRect().top <= 140) index = i; });
        if (index !== current) { current = index; render(); }
      });
    },{passive:true});
  } else {
    // Existing course navigation remains the single source of the active lesson.
    const activeObserver = new MutationObserver(records => {
      if (records.some(record => /(?:^|\s)active(?:\s|$)/.test(record.oldValue || '') !== record.target.classList.contains('active'))) sync();
    });
    lessons.forEach(({node}) => activeObserver.observe(node,{attributes:true,attributeOldValue:true,attributeFilter:['class']}));
    const frame = document.querySelector('#viewer');
    function styleLesson() {
      try {
        const doc = frame.contentDocument;
        if (!doc || doc.URL === 'about:blank') return;
        doc.documentElement.classList.add('study-lesson');
        enableCodeScrolling(doc);
        if (!doc.querySelector('meta[name=viewport]')) { const meta = doc.createElement('meta'); meta.name = 'viewport'; meta.content = 'width=device-width, initial-scale=1'; doc.head.append(meta); }
        if (!doc.getElementById('study-reading-css')) { const link = doc.createElement('link'); link.id = 'study-reading-css'; link.rel = 'stylesheet'; link.href = cssURL; doc.head.append(link); }
      } catch {}
      sync();
    }
    frame.addEventListener('load',styleLesson); styleLesson();
  }
  window.addEventListener('hashchange',sync);
  sync();
})();
