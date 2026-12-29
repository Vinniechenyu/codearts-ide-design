function openGlobalSearch() {
  if (document.querySelector('.global-search-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'global-search-dialog';
  dialog.setAttribute('aria-label','全局搜索');
  const groups = ['任务','工作空间','文件'];
  const icons = ['nav-tasks','folder','doc'];
  dialog.innerHTML = `<label class="global-search-field">${ic('search',17)}
      <input type="search" autofocus aria-label="全局搜索关键词" role="combobox" aria-expanded="true" aria-controls="global-results" aria-autocomplete="list">
    </label>
    <div class="global-search-nav">
      <div role="tablist" aria-label="搜索类别">
        ${groups.map((g,i)=>`<button type="button" role="tab" id="global-tab-${i}" data-group="${i}" aria-controls="global-search-panel">${g}</button>`).join('')}
      </div>
      <label class="global-search-scope">${ic('folder',15)}
        <select aria-label="筛选工作区"><option value="">所有工作区</option></select>
      </label>
    </div>
    <div role="tabpanel" id="global-search-panel"><div id="global-results" class="scroll" role="listbox" aria-label="搜索结果"></div></div>`;
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('[role=listbox]');
  const tabs = dialog.querySelectorAll('[role=tab]');
  const scope = dialog.querySelector('select');
  const projects = new Map(DATA.projects.map(p=>[p.n,p.label]));
  const entries = [];
  const action = (name,value) => window.codeagentBridge.action(name,value);
  function add(group,title,detail,open,keywords='',projectId) {
    entries.push({group,title,detail,open,projectId,search:[title,detail,keywords].join(' ').toLowerCase()});
  }
  for (const t of DATA.tasks.filter(t=>!t.deleted)) {
    const project = P(t.launchConfig?.sshHost || !t.proj || t.proj===noProject.n ? railWorkspaceId(t) : t.proj) || noProject;
    projects.set(project.n,project.label);
    const open = () => action('task',t.id);
    add(0,t.title,project.label,open,t.id,project.n);
    const paths = new Set((t.arts || []).map(a=>a.n));
    for (const [,path] of t.files || []) paths.add(path);
    for (const path of paths) add(2,path,t.title,()=>{ open(); action('twOpenFile',path); },project.label,project.n);
  }
  for (const p of DATA.projects) add(1,p.label,p.path,()=>action('workspace',p.n),p.n);
  for (const [id,label] of projects) scope.add(new Option(label,id));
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
    const projectId = group===1 ? '' : scope.value;
    matches = entries.filter(e=>e.group===group && (!projectId || e.projectId===projectId) && terms.every(term=>e.search.includes(term)));
    input.placeholder = '搜索'+groups[group];
    scope.parentElement.hidden = group===1;
    dialog.querySelector('[role=tabpanel]').setAttribute('aria-labelledby',tabs[group].id);
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-selected',String(i===group));
      tab.tabIndex = i===group ? 0 : -1;
    });
    list.innerHTML = matches.map((e,i)=>`<div role="option" id="global-result-${i}" data-index="${i}">${ic(icons[e.group],16)}<span>${esc(e.title)}</span><small>${esc(e.detail)}</small></div>`).join('');
    if (!matches.length) list.innerHTML='<p>没有找到匹配结果</p>';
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
  scope.onchange = ()=>{refresh();input.focus();};
  dialog.querySelector('[role=tablist]').onkeydown = event=>{
    const next = {ArrowLeft:group-1,ArrowRight:group+1,Home:0,End:tabs.length-1}[event.key];
    if (next==null) return;
    event.preventDefault();
    group = (next+tabs.length)%tabs.length;
    refresh();
    tabs[group].focus();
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
