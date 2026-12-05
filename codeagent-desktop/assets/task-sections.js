const railSectionsKey = 'codeagent.railSections';
function readRailSections() {
  try {
    const saved = JSON.parse(localStorage.getItem(railSectionsKey) || '[]');
    return saved.filter(group => /^group-[\w-]+$/.test(group.id) && typeof group.name === 'string' && Array.isArray(group.items));
  } catch { return []; }
}
let railSections = readRailSections();
const closedRailSections = new Set();
const assignedSection = id => railSections.find(group => group.items.includes(id));

function saveRailSections() {
  localStorage.setItem(railSectionsKey, JSON.stringify(railSections.map(group => ({
    ...group, items:group.items.filter(id => initialRailItems.has(id))
  }))));
  refreshTaskNavigation();
}
function moveRailItem(item, destination) {
  for (const group of railSections) group.items = group.items.filter(id => id !== item);
  if (destination) {
    destination.items.push(item);
    closedRailSections.delete(destination.id);
  }
}
function sectionMenuItems(item, groupId) {
  const button = (action, label, icon, value) =>
    `<button role="menuitem" data-act="${action}" data-v="${value||''}">${ic(icon,15)}${label}</button>`;
  let html = button('railSectionCreate','新建分区','plus',item);
  if (item && railSections.length) html += button('railSectionMove','移至分区…','folder',item);
  if (item && assignedSection(item)) html += button('railSectionUnassign','移出分区','x',item);
  if (groupId && railSections.some(group=>group.id===groupId)) html += button('railSectionRemove','移除分区','x',groupId);
  return html;
}
function handleSectionAction(action, value) {
  document.querySelector('#railContext:popover-open')?.hidePopover();
  document.querySelector('#taskActions:popover-open')?.hidePopover();
  if (action === 'railSectionToggle') {
    if (closedRailSections.has(value)) closedRailSections.delete(value); else closedRailSections.add(value);
    refreshTaskNavigation();
    document.querySelector(`[data-act=railSectionToggle][data-v="${value}"]`)?.focus({preventScroll:true});
    return;
  }
  if (action === 'railSectionRemove' || action === 'railSectionUnassign') {
    if (action === 'railSectionRemove') {
      railSections=railSections.filter(group=>group.id!==value);
      closedRailSections.delete(value);
    } else moveRailItem(value,null);
    saveRailSections();return;
  }
  const create = action === 'railSectionCreate';
  const dialog = document.createElement('dialog');
  dialog.className='board-pop task-action-dialog';
  dialog.setAttribute('aria-labelledby','railSectionTitle');
  dialog.innerHTML=`<form><h2 id="railSectionTitle">${create?'新建分区':'移至分区'}</h2>
    <label>${create?'分区名称<input name="section" required maxlength="60" autocomplete="off">':
      `选择分区<select name="section">${railSections.map(group=>`<option value="${group.id}" ${group.items.includes(value)?'selected':''}>${esc(group.name)}</option>`).join('')}</select>`}</label>
    <footer><button type="button">取消</button><button class="btn pri" type="submit">${create?'创建':'移动'}</button></footer></form>`;
  const form=dialog.querySelector('form'),field=form.elements.section;
  form.querySelector('[type=button]').onclick=()=>dialog.close();
  field.oninput=()=>field.setCustomValidity('');
  form.onsubmit=event=>{
    event.preventDefault();
    let destination;
    if (create) {
      const name=field.value.trim();
      if (!name || railSections.some(group=>group.name===name) || ['最近','置顶','工作空间'].includes(name)) {
        field.setCustomValidity(name?'这个分区名称已被使用。':'请输入分区名称。');field.reportValidity();return;
      }
      destination={id:'group-'+crypto.randomUUID(),name,items:[]};railSections.push(destination);
    } else destination=railSections.find(group=>group.id===field.value);
    if (value) moveRailItem(value,destination);
    dialog.close();saveRailSections();
  };
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);dialog.showModal();field.focus();
}

function showRailContext(event, keyboard=false) {
  const target=event.target.closest('.rail-sections,.task-popover');
  if (!target || event.target.closest('[popover]:not(.task-popover)')) return;
  event.preventDefault();
  const taskRow=event.target.closest('.personal-line,.task-popover-line');
  const trigger=taskRow?.querySelector('[data-act=taskMenu]');
  const anchor=event.target.closest('button')||target, box=anchor.getBoundingClientRect();
  const point=keyboard?{x:box.left,y:box.bottom}:{x:event.clientX,y:event.clientY};
  document.getElementById('railContext')?.remove();
  if (trigger) {openTaskMenu(trigger,T(trigger.dataset.v),keyboard,point);return;}
  hideTaskPreview();
  const rule=event.target.closest('[data-preview-rule]')?.dataset.previewRule;
  const group=event.target.closest('[data-rail-section]')?.dataset.railSection;
  const menu=document.createElement('div');
  menu.id='railContext';menu.className='board-pop task-menu';menu.popover='auto';menu.setAttribute('role','menu');
  menu.setAttribute('aria-label','分区操作');menu.innerHTML=sectionMenuItems(rule,group);
  menu.addEventListener('toggle',e=>{if(e.newState==='closed')menu.remove()});
  document.body.append(menu);menu.showPopover({source:anchor});
  menu.style.left=Math.max(6,Math.min(point.x,innerWidth-menu.offsetWidth-6))+'px';
  menu.style.top=Math.max(6,Math.min(point.y,innerHeight-menu.offsetHeight-6))+'px';
  menu.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();menu.hidePopover();anchor.focus();return;}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();
    const buttons=[...menu.querySelectorAll('button')],index=buttons.indexOf(document.activeElement);
    buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length].focus();
  };
  if(keyboard)menu.querySelector('button').focus();
}
document.addEventListener('contextmenu',event=>showRailContext(event));
document.addEventListener('keydown',event=>{
  if(event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10'))showRailContext(event,true);
});
window.addEventListener('storage',event=>{
  if(event.key===railSectionsKey || event.key===null){railSections=readRailSections();refreshTaskNavigation();}
});
