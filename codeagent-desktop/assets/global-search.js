function openGlobalSearch() {
  if (document.querySelector('.global-search-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'global-search-dialog';
  dialog.setAttribute('aria-label','全局搜索');
  const groups = ['任务','工作空间','文件'];
  const icons = ['nav-tasks','folder','doc'];
  dialog.innerHTML = `<input type="search" autofocus placeholder="搜索任务、文件或工作空间…" aria-label="全局搜索关键词" role="combobox" aria-expanded="true" aria-controls="global-results" aria-autocomplete="list">
    <div class="global-group-title"></div><div id="global-results" class="scroll" role="listbox" aria-label="搜索结果"></div>
    <footer>${groups.map((g,i)=>`<button data-group="${i}">${g}</button>`).join('')}</footer>`;
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('[role=listbox]');
  const entries = [];
  const action = (name,value) => window.codeagentBridge.action(name,value);
  function add(group,title,detail,open,keywords='') {
    entries.push({group,title,detail,open,search:[title,detail,keywords].join(' ').toLowerCase()});
  }
  for (const t of DATA.tasks.filter(t=>!t.deleted)) {
    const project = P(t.proj)?.label || '';
    const open = () => action('task',t.id);
    add(0,t.title,project,open,t.id);
    const paths = new Set((t.arts || []).map(a=>a.n));
    for (const [,path] of t.files || []) paths.add(path);
    for (const path of paths) add(2,path,t.title,()=>{ open(); action('twOpenFile',path); });
  }
  for (const p of DATA.projects) add(1,p.label,p.path,()=>action('workspace',p.n),p.n);
  let group = 0, matches = [], selected = 0;
  function highlight(index,scroll=false) {
    const previous = list.children[selected];
    previous?.setAttribute('aria-selected','false');
    selected = index;
    const row = list.children[index];
    if (!row) { input.removeAttribute('aria-activedescendant'); return; }
    row.setAttribute('aria-selected','true');
    input.setAttribute('aria-activedescendant',row.id);
    if (scroll) row.scrollIntoView({block:'nearest'});
  }
  function refresh() {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    matches = entries.filter(e=>e.group===group && terms.every(term=>e.search.includes(term)));
    input.placeholder = "搜索"+groups[group];
    dialog.querySelector(".global-group-title").textContent=groups[group];
    list.innerHTML = matches.map((e,i)=>`<div role="option" id="global-result-${i}" data-index="${i}">${ic(icons[e.group],16)}<span>${esc(e.title)}</span><small>${esc(e.detail)}</small></div>`).join('');
    if (!matches.length) list.innerHTML='<p>没有找到匹配结果</p>';
    dialog.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.group)===group)));
    list.scrollTop=0;
    highlight(matches.length?0:-1);
  }
  function choose(index) {
    const entry=matches[index];
    if (entry) { dialog.close(); entry.open(); }
  }
  dialog.onclick = event => {
    if (event.target===dialog) {
      const r=dialog.getBoundingClientRect();
      if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
    }
    const tab=event.target.closest('[data-group]');
    const row=event.target.closest('[data-index]');
    if (tab) { group=Number(tab.dataset.group);refresh();input.focus(); }
    if (row) choose(Number(row.dataset.index));
  };
  input.oninput=refresh;
  input.onkeydown = event => {
    if (event.isComposing || !matches.length) return;
    if (['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      highlight((selected+(event.key==='ArrowDown'?1:-1)+matches.length)%matches.length,true);
    } else if (event.key==='Enter') { event.preventDefault(); choose(selected); }
  };
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  refresh();
  dialog.showModal();
  input.focus();
}
document.addEventListener('keydown',event=>{
  if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase()==='k') {
    event.preventDefault(); openGlobalSearch();
  }
});
