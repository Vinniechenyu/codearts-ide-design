function taskMoreButton(task, scope = 'list') {
  return `<button type="button" class="task-more-btn" data-act="taskMenu" data-v="${task.id}" data-scope="${scope}" aria-label="更多任务操作" aria-haspopup="menu" aria-expanded="false">${ic('more',16)}</button>`;
}

function loadTaskNavigation(task) {
  const value = localStorage.getItem('codeagent.taskOptions.' + task.id);
  if (!value) return;
  try {
    const saved = JSON.parse(value);
    for (const field of ['pinned','globalPin','unread','railArchived','deleted']) {
      if (typeof saved[field] === 'boolean') task[field] = saved[field];
    }
    if (typeof saved.title === 'string' && saved.title.trim()) task.title = saved.title;
  } catch {}
}

function changeTask(task, changes) {
  Object.assign(task, changes);
  // Launch drafts and newly created tasks live in this prototype session.
  if (task.launchConfig && !initialRailItems.has(task.id)) return;
  const {title,pinned,globalPin,unread,railArchived,deleted} = task;
  localStorage.setItem('codeagent.taskOptions.' + task.id,
    JSON.stringify({title,pinned,globalPin,unread,railArchived,deleted}));
}

function leaveArchivedTask() {
  if (S.page === 'task' && (T(S.taskId).deleted || T(S.taskId).railArchived)) {
    S.page = 'board';
    S.boardArchived = false;
  }
}

function openTaskMenu(trigger, task, keyboard, point) {
  hideTaskPreview();
  const previous = document.getElementById('taskActions');
  if (previous) {
    const same = previous.trigger === trigger;
    previous.hidePopover();
    previous.dispose?.();
    previous.remove();
    if (same && !point) return;
  }
  const menu = document.createElement('div');
  menu.id = 'taskActions';
  menu.popover = 'auto';
  menu.className = 'board-pop task-menu';
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-label','任务操作');
  menu.trigger = trigger;
  const item = (act, label, icon, danger = false) =>
    `<button role="menuitem" data-act="${act}" data-v="${task.id}"${danger?' class="danger"':''}>${['pin','archive'].includes(icon)?sideGlyph(icon):ic(icon,15)}${label}</button>`;
  menu.innerHTML = item('taskRename','重命名','nav-new') +
    (trigger.dataset.scope==='detail'?'':item('taskBatch','批量操作','list')) +
    item('taskPinGlobal',task.globalPin?'取消全局置顶':'全局置顶','pin') +
    item('taskPin',task.pinned?'取消工作区内置顶':'在工作区内置顶','pin') +
    item('taskUnread',task.unread?'标记为已读':'标记为未读','task-unread') +
    item('taskStartSide','开始侧边任务','task-chat') +
    (T(task.launchConfig?.parentTaskId) && !T(task.launchConfig.parentTaskId).deleted
      ? item('taskParent','返回主任务','back') : '') +
    '<button role="menuitem" data-task-extra aria-haspopup="menu" aria-expanded="false" aria-controls="taskExtraMenu">'+ic('more',15)+'更多'+ic('chev',13)+'</button>' +
    '<div id="taskExtraMenu" popover="auto" role="menu" aria-label="更多任务操作" class="board-pop task-menu">'+
    item('taskCopyName','复制任务名称','doc')+item('taskCopyId','复制任务编号','link')+'</div><hr>' +
    (trigger.closest('.rail')?sectionMenuItems(task.id,trigger.closest('[data-rail-section]')?.dataset.railSection)+'<hr>':'') +
    item(task.railArchived?'boardRestore':'railArchive',task.railArchived?'恢复任务':'归档','archive',!task.railArchived) +
    item('boardDelete','永久删除','trash',true);
  const more = menu.querySelector('[data-task-extra]'), sub = menu.querySelector('#taskExtraMenu');
  const placeSub = () => {
    if (!sub.matches(':popover-open')) return;
    const r = more.getBoundingClientRect(), edge = menu.getBoundingClientRect();
    const x = edge.right+sub.offsetWidth+10<=innerWidth ? edge.right+3 : edge.left-sub.offsetWidth-3;
    sub.style.left = Math.max(5,Math.min(x,innerWidth-sub.offsetWidth-5))+'px';
    sub.style.top = Math.max(5,Math.min(r.top-5,innerHeight-sub.offsetHeight-5))+'px';
  };
  const openSub = focus => {
    if (!sub.matches(':popover-open')) sub.showPopover({source:more});
    more.setAttribute('aria-expanded','true');
    placeSub();
    if(focus) sub.querySelector('button').focus({preventScroll:true});
  };
  sub.addEventListener('toggle',e=>more.setAttribute('aria-expanded',String(e.newState==='open')));
  more.addEventListener('pointerenter', e=>{if(e.pointerType==='mouse')openSub(false)});
  more.addEventListener('click', e=>openSub(e.detail===0));
  menu.addEventListener('pointerover',e=>{
    if (e.target.closest('button')?.parentElement===menu && !more.contains(e.target)) sub.hidePopover();
  });
  menu.addEventListener('keydown', event => {
    const inSub = sub.contains(event.target);
    if (event.key==='ArrowRight' && event.target===more) {event.preventDefault();openSub(true);return;}
    if ((event.key==='ArrowLeft' || event.key==='Escape') && sub.matches(':popover-open')) {
      event.preventDefault();sub.hidePopover();more.focus();return;
    }
    if (event.key==='Escape') {event.preventDefault();menu.hidePopover();trigger.focus();return;}
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    if (!inSub) sub.hidePopover();
    const buttons = [...(inSub?sub:menu).querySelectorAll(':scope > button')], index = buttons.indexOf(document.activeElement);
    const next = event.key==='Home'?0:event.key==='End'?buttons.length-1:index+(event.key==='ArrowDown'?1:-1);
    buttons[(next+buttons.length)%buttons.length].focus();
  });
  menu.addEventListener('toggle', e => {
    if (e.newState==='closed') {trigger.setAttribute('aria-expanded','false');menu.remove();}
  });
  document.getElementById('app').append(menu);
  menu.showPopover({source:trigger});
  trigger.setAttribute('aria-expanded','true');
  const position = () => {
    if (!menu.isConnected || !trigger.isConnected) return;
    const r = trigger.getBoundingClientRect(), gap = 6;
    const rail = trigger.closest('.task-popover,.rail');
    const edge = rail?.getBoundingClientRect();
    const side = edge && edge.right + menu.offsetWidth + 2*gap <= innerWidth;
    const x = side ? edge.right+gap : trigger.dataset.scope==='detail' ? r.left : r.right-menu.offsetWidth;
    const y = side ? r.top : r.bottom+gap+menu.offsetHeight<=innerHeight ? r.bottom+gap : r.top-menu.offsetHeight-gap;
    menu.style.left = Math.max(gap,Math.min(point?.x??x,innerWidth-menu.offsetWidth-gap))+'px';
    menu.style.top = Math.max(gap,Math.min(point?.y??y,innerHeight-menu.offsetHeight-gap))+'px';
    placeSub();
  };
  position();
  const bounds = new ResizeObserver(position);
  bounds.observe(menu);
  const onScroll = event => {if(!menu.contains(event.target))position()};
  document.addEventListener('scroll',onScroll,true);
  window.addEventListener('resize',position);
  menu.dispose = () => {
    bounds.disconnect();
    document.removeEventListener('scroll',onScroll,true);
    window.removeEventListener('resize',position);
  };
  menu.addEventListener('toggle', event => {if(event.newState==='closed')menu.dispose()});
  if (keyboard) menu.querySelector('button').focus({preventScroll:true});
}

function taskActionDialog(task, action) {
  document.getElementById('taskActions')?.hidePopover();
  const batch = action==='taskBatch', side = action==='taskStartSide';
  const title = batch?'批量操作':side?'开始侧边任务':'重命名任务';
  const dialog = document.createElement('dialog');
  dialog.className = 'board-pop task-action-dialog';
  dialog.setAttribute('aria-labelledby','taskActionTitle');
  const choices = batch?activeTasks().filter(t=>t.proj===task.proj):[];
  const field = batch
    ? `<p>${esc(P(task.proj).label)}</p><div class="batch-task-list">${choices.map(t=>`<label><input type="checkbox" name="task" value="${t.id}" ${t.id===task.id?'checked':''}><span>${esc(t.title)}</span></label>`).join('')}</div>`
    : side
      ? `<p>主任务 · ${esc(task.title)}</p><label>侧边任务内容<textarea name="name" rows="3" required></textarea></label>`
      : '<label>任务名称<input name="name" maxlength="100" required></label>';
  dialog.innerHTML = `<form><h2 id="taskActionTitle">${title}</h2>${field}<footer><button type="button" data-cancel>取消</button>${batch?'<button value="read">标记为未读</button>':''}<button class="btn pri" value="save">${batch?'归档所选':side?'创建侧边任务':'保存'}</button></footer></form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  if (!side && !batch) form.elements.name.value = task.title;
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-cancel]').onclick = ()=>dialog.close();
  const sync = () => {
    const selected = batch?form.querySelector(':checked'):form.elements.name.value.trim();
    form.querySelectorAll('button[value]').forEach(btn=>btn.disabled=!selected);
  };
  form.addEventListener('input',sync);
  form.onsubmit = event => {
    event.preventDefault();
    if (batch) {
      const ids = new FormData(form).getAll('task');
      if (!ids.length) return;
      ids.forEach(id=>changeTask(T(id),event.submitter.value==='read'?{unread:true}:{railArchived:true}));
      leaveArchivedTask();
    } else {
      const value = form.elements.name.value.trim();
      if (!value) return;
      if (side) {
        const project = P(task.proj);
        dialog.close();
        window.codeagentBridge.action('launchCreate', JSON.stringify({
          type:task.kind==='code'?'code':'general', source:task.launchConfig?.source || (task.kind==='code'?'local':'general'),
          workspace:project.label, workspaceId:task.proj, target:task.launchConfig?.target || (project.env==='cloud'?'云端沙箱':'本地'),
          ...(task.launchConfig?.sshHost?{sshHost:task.launchConfig.sshHost,sshDeviceId:task.launchConfig.sshDeviceId,sshDeviceName:task.launchConfig.sshDeviceName,remotePath:task.launchConfig.remotePath}:{}),
          prompt:value, parentTaskId:task.id
        }));
        return;
      }
      changeTask(task,{title:value});
    }
    dialog.close();render();
  };
  sync();dialog.showModal();
  if (!batch) {form.elements.name.focus();if (!side) form.elements.name.select();}
}
