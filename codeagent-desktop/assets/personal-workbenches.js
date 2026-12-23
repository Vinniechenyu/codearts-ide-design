const personalWorkbenches = (() => {
  const key = 'codeagent.personalWorkbenches.v1';
  const prompt = '请创建一个名为「研发交付总览」的个人工作台，汇总我的任务进展、待确认事项和交付产物。';
  const modules = [
    {id:'tasks', label:'任务进展', icon:'nav-tasks', match:/任务|进展|进度|进行中|迭代/},
    {id:'attention', label:'待确认事项', icon:'alert', match:/待办|待确认|阻塞|风险|验收|质量|失败/},
    {id:'reviews', label:'代码检视', icon:'pr', match:/代码|合入|检视|评审|合并|\b(?:mr|pr)\b/i},
    {id:'outputs', label:'交付产物', icon:'doc', match:/交付|产物|文档|报告|文件/}
  ];
  const builtin = {id:'default', kind:'default', title:'默认工作台', description:'集中查看积分用量、工作空间、最近任务和交付分析。', modules:[], favorite:true, updatedAt:'2026-12-06T08:30:00'};
  const samples = [
    ['wb-iteration','迭代交付跟进','对照迭代任务和交付文件，跟进尚待验收的工作。',['tasks','attention','outputs'],'2026-12-06T16:20:00'],
    ['wb-review','每日代码检视','查看待处理的代码评审，直接打开对应的检视记录。',['reviews'],'2026-12-06T15:40:00'],
    ['wb-release','发布风险巡检','汇总失败任务、待验收变更和代码检视，排查发布前的阻塞。',['attention','reviews'],'2026-12-05T14:30:00'],
    ['wb-team','团队待办与验收','查看任务进展，优先跟进等待确认和验收的事项。',['tasks','attention'],'2026-12-05T10:15:00'],
    ['wb-docs','交付产物清单','集中查阅任务生成的方案、报告和交付文件。',['outputs'],'2026-12-04T17:00:00']
  ].map(([id,title,description,modules,updatedAt])=>({id,kind:'custom',title,description,modules,updatedAt}));
  const attr = value => esc(value).replaceAll('"','&quot;');
  let filter = 'all', query = '', view = 'cards', selected = null;

  function safeUrl(value) {
    try {
      const url = new URL(value);
      return ['http:','https:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  function library() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!Array.isArray(saved)) saved = [];
    const boards = saved.filter(b=>b && /^wb-[\w-]+$/.test(b.id) && typeof b.title === 'string' && typeof b.description === 'string' &&
      (b.kind === 'link' ? !!safeUrl(b.url) : b.kind === 'custom' && Array.isArray(b.modules)));
    for (const board of boards) {
      if (!('scope' in board)) continue;
      const sample=samples.find(b=>b.id===board.id);
      const oldDescriptions=['跟踪客户端迭代中的任务，把待验收事项和交付文件放在一起。','集中处理客户端的代码评审与待确认变更。','汇总各工作空间中的失败任务、待验收变更和代码检视。','查看团队通用空间里的任务进展，优先跟进等待确认的事项。','集中查阅产品文档空间的方案、报告和交付文件。'];
      if (sample && oldDescriptions.includes(board.description)) board.description=sample.description;
      delete board.scope;
    }
    const ids = new Set(boards.map(b=>b.id));
    const storedDefault=saved.find(b=>b?.id==='default');
    return [{...builtin,favorite:storedDefault?.favorite??true,refreshSettings:storedDefault?.refreshSettings,refreshedAt:storedDefault?.refreshedAt,lastRefreshModel:storedDefault?.lastRefreshModel,lastScheduledAt:storedDefault?.lastScheduledAt}, ...boards, ...samples.filter(b=>!ids.has(b.id)).map(b=>({...b}))];
  }

  function write(boards) {
    try { localStorage.setItem(key, JSON.stringify(boards)); }
    catch { toast('工作台未能保存，请重试。'); return false; }
    scheduleRefreshes(boards);
    return true;
  }

  function refreshBoard(board,now) {
    board.refreshedAt=now;
    board.lastRefreshModel=workbenchRefresh.settings(board).model;
  }

  let refreshTimer;
  function scheduleRefreshes(boards) {
    clearTimeout(refreshTimer);
    const now=Date.now();
    const upcoming=boards.filter(b=>!b.deleted && !b.archived).map(board=>({
      id:board.id,at:workbenchRefresh.nextRun(workbenchRefresh.settings(board),now)
    })).filter(run=>run.at!==null);
    if (!upcoming.length) return;
    const first=Math.min(...upcoming.map(run=>run.at));
    refreshTimer=setTimeout(()=>{
      const current=library(), time=Date.now(), refreshed=[];
      for (const run of upcoming.filter(run=>run.at<=time)) {
        const board=current.find(b=>b.id===run.id);
        if (!board || board.deleted || board.archived || board.lastScheduledAt>=run.at) continue;
        const cfg=workbenchRefresh.settings(board);
        if (workbenchRefresh.nextRun(cfg,run.at-1)!==run.at) continue;
        refreshBoard(board,time);board.lastScheduledAt=run.at;refreshed.push(board.id);
        if (cfg.frequency==='单次') board.refreshSettings={...cfg,enabled:false};
      }
      if (!refreshed.length || !write(current)) {scheduleRefreshes(current);return;}
      const detailId=S.page==='home'?'default':S.page==='workbenchDetail'?selected:null;
      if (refreshed.includes(detailId)) {
        const pane=document.querySelector('.pb-detail'), top=pane?.scrollTop || 0;
        render();const updated=document.querySelector('.pb-detail');if (updated) updated.scrollTop=top;
      } else if (S.page==='workbenches' && !document.querySelector('.pb-menu:popover-open')) {
        const list=document.getElementById('pb-results');
        if (list && !list.contains(document.activeElement)) list.innerHTML=results();
      }
    },Math.min(Math.max(first-now,1),2147483647));
  }
  const runsRefreshClock=()=>window===parent || !previewId();
  document.addEventListener('DOMContentLoaded',()=>{if (runsRefreshClock()) scheduleRefreshes(library());});
  window.addEventListener('storage',e=>{
    if (e.key!==key) return;
    if (runsRefreshClock()) scheduleRefreshes(library());
    if (S.page==='workbenchPreview') render();
  });

  function saveBoard(board) {
    const boards = library(), existing = boards.findIndex(b=>b.id===board.id);
    board.updatedAt = Date.now();
    delete board.refreshedAt;
    if (existing < 0) boards.splice(1,0,board);
    else boards[existing] = board;
    return write(boards);
  }

  function breadcrumb(current, parentBoard) {
    const separator = '<span class="gc-crumb-sep" aria-hidden="true"></span>';
    const parent = parentBoard ? `<li>${separator}<button type="button" data-act="benchOpen" data-v="${parentBoard.id}">${esc(parentBoard.title)}</button></li>` : '';
    return `<nav class="pb-crumb" aria-label="面包屑"><ol><li><button type="button" data-act="page" data-v="workbenches">我的工作台</button></li>${parent}<li aria-current="page">${separator}${esc(current)}</li></ol></nav>`;
  }

  function tone(board) {
    if (board.id==='default') return 0;
    const preset = samples.findIndex(sample=>sample.id===board.id);
    return 1 + (preset < 0 ? board.id.charCodeAt(board.id.length-1) % 5 : preset);
  }

  function boardType(board) {
    if (board.kind === 'link' || (board.kind==='custom' && board.modules.every(id=>id==='outputs'))) return ['doc','普通'];
    return ['trace','实时'];
  }

  function timestamp(value) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? `<time datetime="${date.toISOString()}">${date.toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})}</time>` : '—';
  }

  function typeBadge(board) {
    const [icon,label] = boardType(board);
    return `<span class="pb-type">${ic(icon,13)}${label}</span>`;
  }

  function boardActions(board, inline=false) {
    const id = 'pb-more-'+board.id;
    const favorite=['benchFavorite',board.favorite?'取消收藏':'收藏',ic(board.favorite?'star-off':'star',15)];
    const commands = board.id==='default'?[favorite]:[
      ['benchInfo','编辑基本信息',ic('settings',15)],['benchEdit','编辑工作台',ic('task-chat',15)],
      favorite,
      ['benchArchive',board.archived?'取消归档':'归档',sideGlyph('archive')],['benchDelete','删除',ic('trash',15)]
    ];
    if (inline) return `<div class="pb-row-actions" role="group" aria-label="${attr(board.title)}的操作">${commands.map(([act,label])=>`<button type="button" data-act="${act}" data-v="${board.id}">${label}</button>`).join('')}</div>`;
    return `<div class="pb-actions"><button type="button" class="iconbtn pb-more" popovertarget="${id}" aria-haspopup="menu" aria-label="更多操作 · ${attr(board.title)}" title="更多操作">${ic('more',16)}</button>
      <div id="${id}" class="board-pop pb-menu" role="menu" aria-label="工作台操作" popover>${commands.map(([act,label,icon])=>`<button role="menuitem" type="button" data-act="${act}" data-v="${board.id}">${icon}${label}</button>`).join('')}</div></div>`;
  }

  function positionMenu(menu) {
    if (!menu?.matches('.pb-menu:popover-open')) return;
    const trigger=menu.previousElementSibling, rect=trigger.getBoundingClientRect(), gap=5, edge=8;
    if (!rect.width || rect.bottom<0 || rect.top>innerHeight) {menu.hidePopover();return;}
    const top=rect.bottom+gap+menu.offsetHeight<=innerHeight-edge ? rect.bottom+gap : rect.top-menu.offsetHeight-gap;
    menu.style.left=Math.max(edge,Math.min(rect.right-menu.offsetWidth,innerWidth-menu.offsetWidth-edge))+'px';
    menu.style.top=Math.max(edge,Math.min(top,innerHeight-menu.offsetHeight-edge))+'px';
  }

  document.addEventListener('click',e=>{
    const trigger=e.target.closest('.pb-more');
    if (!trigger) return;
    e.preventDefault();
    const menu=trigger.popoverTargetElement;
    if (menu.matches(':popover-open')) {menu.hidePopover();return;}
    menu.showPopover({source:trigger});positionMenu(menu);
    if (!e.detail) menu.querySelector('button').focus({preventScroll:true});
  });
  const repositionMenu=()=>positionMenu(document.querySelector('.pb-menu:popover-open'));
  document.addEventListener('scroll',repositionMenu,true);
  window.addEventListener('resize',repositionMenu);
  document.addEventListener('keydown',e=>{
    const menu=e.target.closest('.pb-menu');
    if (!menu || !['ArrowDown','ArrowUp','Home','End','Escape'].includes(e.key)) return;
    e.preventDefault();
    if (e.key==='Escape') {menu.hidePopover();menu.previousElementSibling.focus();return;}
    const buttons=[...menu.querySelectorAll('button')], index=buttons.indexOf(e.target);
    const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:index+(e.key==='ArrowDown'?1:-1);
    buttons[(next+buttons.length)%buttons.length].focus();
  });

  function entry(board) {
    const badge=typeBadge(board), updated=timestamp(board.refreshedAt || board.updatedAt), actions=boardActions(board,view==='list');
    const star=board.favorite?`<span class="pb-star" role="img" aria-label="已收藏" title="已收藏">${ic('star',15)}</span>`:'';
    const title = `<button type="button" class="pb-open" data-act="benchOpen" data-v="${board.id}" title="${attr(board.title)}">${esc(board.title)}</button>`;
    const description = `<span class="pb-description" title="${attr(board.description)}">${esc(board.description)}</span>`;
    if (view==='list') return `<tr><td><div class="pb-list-name">${title}${star}</div></td><td>${badge}</td><td>${description}</td><td>${updated}</td><td>${actions}</td></tr>`;
    return `<article class="pb-entry" data-pb-tone="${tone(board)}"><header><span class="pb-mark">${ic('nav-home',18)}</span><h2>${title}</h2>${badge}${star}</header>${description}
      <footer><span>最近更新 ${updated}</span>${actions}</footer></article>`;
  }

  function results() {
    const term = query.trim().toLowerCase();
    const rows = library().filter(b=>!b.deleted && (filter === 'archived' ? b.archived : !b.archived) &&
      (filter !== 'favorites' || b.favorite) && b.title.toLowerCase().includes(term));
    if (!rows.length) return `<div class="pb-empty">${ic(term?'search':filter==='favorites'?'star':'nav-home',23)}<p>${term?'没有匹配的工作台':filter==='favorites'?'暂无收藏的工作台':'暂无已归档的工作台'}</p></div>`;
    if (view === 'cards') return `<div class="pb-cards">${rows.map(entry).join('')}</div>`;
    return `<div class="pb-table-scroll"><table class="pb-table" aria-label="工作台列表"><colgroup><col class="pb-col-name"><col class="pb-col-type"><col><col class="pb-col-date"><col class="pb-col-actions"></colgroup><thead><tr>
      ${['工作台名称','工作台类型','描述','最近更新','操作'].map(name=>`<th scope="col">${name}</th>`).join('')}
      </tr></thead><tbody>${rows.map(entry).join('')}</tbody></table></div>`;
  }

  function catalog() {
    return `<div class="phead pb-head"><h1 class="t-h20">我的工作台</h1><div class="pb-toolbar">
      <div class="integration-tabs" role="group" aria-label="工作台范围">${[['all','全部'],['favorites','已收藏'],['archived','已归档']].map(([id,label])=>`<button type="button" class="${filter===id?'on':''}" aria-pressed="${filter===id}" data-act="benchFilter" data-v="${id}">${label}</button>`).join('')}</div>
      <div class="pb-toolbar-actions"><label class="board-search">${ic('search',15)}<input class="task-search" id="pb-search" type="search" aria-label="搜索工作台" placeholder="搜索工作台" value="${attr(query)}"></label>
        <div class="system-view-toggle" role="group" aria-label="工作台视图">${[['cards','grid','卡片视图'],['list','list','列表视图']].map(([id,icon,label])=>`<button type="button" class="${view===id?'on':''}" aria-pressed="${view===id}" aria-label="${label}" title="${label}" data-act="benchView" data-v="${id}">${ic(icon,15)}</button>`).join('')}</div>
        <div class="rule-create" role="group" aria-label="创建工作台"><button type="button" class="split-action" data-act="benchNew">${ic('plus',14)}新建工作台</button><button type="button" class="split-action" popovertarget="pb-create-menu" aria-label="选择工作台创建方式">${ic('chevd',13)}</button></div>
        <div id="pb-create-menu" class="board-pop" popover><button type="button" data-act="benchNew">${ic('task-chat',15)}通过会话创建</button><button type="button" data-act="benchEmbed">${ic('link',15)}通过链接嵌入</button></div>
      </div></div></div><div class="pbody scroll pb-results" id="pb-results">${results()}</div>`;
  }

  function findBoard(id) {
    return library().find(b=>b.id===id && !b.deleted);
  }

  function preview(id) {
    const board=findBoard(id);
    if (!board) return '<p class="pb-empty">工作台已删除或不存在。</p>';
    board.modules ||= [];
    if (board.kind==='default') return pHome();
    return workbenchCanvas.render(board,modules,tone(board));
  }

  function previewUrl(id) {
    const url=new URL(location.href);
    url.hash='workbench/'+id;
    return url.href;
  }
  function previewId(url=location.href) {
    const id=url.split('#workbench/')[1];
    return id && (id==='default' || /^wb-[\w-]+$/.test(id)) && url===previewUrl(id) ? id : null;
  }

  function detail(id=selected) {
    const board=findBoard(id);
    if (!board) return catalog();
    return `<div class="phead pb-head">${breadcrumb(board.title)}<div class="pb-detail-heading"><div class="pb-heading-title"><h1 class="t-h20">${esc(board.title)}</h1>${typeBadge(board)}</div>
      <div class="pb-detail-actions"><span class="pb-updated">最近更新 ${timestamp(board.refreshedAt || board.updatedAt)}</span>
        ${board.kind==='link'?`<a class="pb-tool" href="${attr(board.url)}" target="_blank" rel="noopener noreferrer">打开原链接${ic('ne',14)}</a>`:''}
        <button type="button" class="pb-tool" data-act="benchExport" data-v="${board.id}" title="导出为 Markdown">${ic('board-export',15)}导出</button>
        <div class="pb-refresh" role="group" aria-label="工作台刷新"><button type="button" class="pb-tool" data-act="benchRefresh" data-v="${board.id}">${ic('reload',15)}刷新</button><button type="button" class="pb-tool" data-act="benchRefreshSettings" data-v="${board.id}" aria-label="刷新设置" title="刷新设置">${ic('board-settings',15)}</button></div>
        ${board.id==='default'?'':`<button type="button" class="pb-tool pb-primary" data-act="benchEdit" data-v="${board.id}" aria-label="编辑工作台">${ic('nav-new',15)}编辑</button>`}
      </div></div></div><div class="pbody scroll pb-detail">${preview(id)}</div>`;
  }

  function exportBoard(board) {
    const data=workbenchCanvas.records(board);
    const lines=['# '+board.title,'',board.description,''];
    if (board.kind==='link') lines.push(board.url,'');
    if (board.kind==='default') lines.push(document.querySelector('.pb-canvas.wb')?.innerText || '','');
    for (const m of modules.filter(m=>board.modules?.includes(m.id))) {
      lines.push('## '+m.label,'',...data[m.id].map(r=>'- '+r.title+' · '+r.meta),'');
    }
    const href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));
    const a=document.createElement('a'); a.href=href; a.download=board.title.replace(/[/\\:*?"<>|]/g,'-')+'.md'; a.click();
    setTimeout(()=>URL.revokeObjectURL(href),1000);
  }

  function syncTask(board) {
    const c=board.conversation;
    let task=T(c.id);
    if (task && task.workbenchId!==board.id) {
      c.id=nextTaskId();
      if (!write(library().map(b=>b.id===board.id?board:b))) return;
      task=null;
    }
    if (!task) {
      const config={...c.config,expertId:'workbench-builder',expertName:'工作台搭建专家',mode:'Agent',prompt:c.prompt};
      const project=P(config.workspaceId);
      task={id:c.id,workbenchId:board.id,proj:project?.n || noProject.n,kind:config.type==='general'&&config.source!=='local'?'gen':'code',
        branch:'feat/'+c.id.toLowerCase(),createdAt:new Date(c.startedAt).toLocaleString('zh-CN',{hour12:false}),ts:'刚刚',
        trigger:'你 · 工作台搭建专家',team:[['码','c1']],ev:[],launchConfig:config};
      DATA.tasks.unshift(task);
    }
    Object.assign(task,{title:(c.edit?'编辑工作台 · ':'搭建工作台 · ')+board.title,st:'done',updatedAt:board.updatedAt,now:'工作台已保存',
      arts:[{t:'workbench',n:board.title,boardId:board.id,st:'done',m:['个人工作台']}],
      stages:[['done',c.edit?'读取工作台':'整理工作台需求',c.prompt],['done','保存工作台',board.title]],workbenchTurns:c.turns});
    FLOW[c.id]={pre:[['tools','使用浏览器预览工作台',[['浏览器','打开「'+board.title+'」']]],['say',c.edit?'已打开当前工作台。可以在下方输入修改要求，在右侧浏览器预览结果。':'工作台搭建专家已根据你的要求生成工作台，并保存到「我的工作台」。']]};
    return task;
  }

  function restoreTasks() {
    library().filter(b=>!b.deleted && b.conversation).sort((a,b)=>a.conversation.startedAt-b.conversation.startedAt).forEach(syncTask);
  }

  function buildFromTask(config,id) {
    const text=config.prompt.trim(), named=text.match(/[「“《"]([^」”》"\n]+)[」”》"]/);
    const subject=text.split(/[，。！？\n]/)[0].replace(/^(请)?(帮我|为我)?(创建|新建|搭建|生成)(一个|一份)?/,'').trim();
    const description=named ? text.slice(named.index+named[0].length).replace(/^(?:的)?(?:个人|研发)?工作台[，,。]?\s*/,'') : text;
    const chosen=modules.filter(m=>m.match.test(description)).map(m=>m.id);
    const board={id:'wb-'+crypto.randomUUID(),kind:'custom', title:(named?.[1]||subject||'研发工作台').slice(0,80),
      description:description || '',modules:chosen.length?chosen:['tasks','attention'],
      conversation:{id,startedAt:Date.now(),prompt:text,config,turns:[]}};
    if (!saveBoard(board)) return null;
    syncTask(board);filter='all';query='';
    return board;
  }

  function editWorkbench(board) {
    if (!board.conversation) {
      board.conversation={id:nextTaskId(),startedAt:Date.now(),prompt:'编辑「'+board.title+'」工作台',edit:true,turns:[]};
      if (!write(library().map(b=>b.id===board.id?board:b))) return;
    }
    const task=syncTask(board);
    if (!task) return;
    S.rOpen=true;S.rFull=false;
    window.codeagentBridge.action('task',task.id);
    window.taskWorkspaceAction('twWorkbenchBrowser',board.id);
  }

  function revise(task,request,config) {
    const board=findBoard(task.workbenchId);
    if (!board) {toast('工作台已删除');return;}
    if (!board.conversation || board.id==='default') return;
    const chosen=new Set(board.modules || []);
    const changes=[];
    for (const clause of request.split(/[，,。；;\n]|(?:并且|同时)|并(?=添加|移除|删除|去掉|改名)/).map(s=>s.trim()).filter(Boolean)) {
      const name=clause.match(/(?:改名为|重命名为?|(?:名称|名字|标题)(?:改为|改成|设为))[「“"]?(.+?)[」”"]?$/);
      const desc=clause.match(/(?:描述|说明)(?:改为|改成|设为|更新为)[「“"]?(.+?)[」”"]?$/);
      const link=board.kind==='link' && clause.match(/https?:\/\/[^\s」”"<>]+/);
      if (name) {board.title=name[1].trim().slice(0,80);changes.push('名称已更新');continue;}
      if (desc) {board.description=desc[1].trim();changes.push('描述已更新');continue;}
      if (link && safeUrl(link[0])) {board.url=safeUrl(link[0]);changes.push('看板链接已更新');continue;}
      const targets=modules.filter(m=>m.match.test(clause));
      if (!targets.length) continue;
      const only=/(?:仅|只)(?:保留|显示|展示|看|要)/.test(clause);
      const remove=/移除|去掉|删除|隐藏|取消|不要/.test(clause);
      if (only) chosen.clear();
      for (const m of targets) {if(remove) chosen.delete(m.id);else chosen.add(m.id);}
      changes.push((remove?'已移除':only?'已保留':'已展示')+targets.map(m=>m.label).join('、'));
    }
    board.modules=[...chosen];
    const reply=changes.length?changes.join('，')+'。':'可以告诉我想添加或移除的内容，例如「添加代码检视」。也可以指定新名称或描述。';
    board.conversation.turns.push({q:request,reply,config});
    if (!saveBoard(board)) return;
    syncTask(board);render();
    const stream=document.querySelector('.tw-stream');if (stream) stream.scrollTop=stream.scrollHeight;
  }

  function showDialog(board, deleting=false) {
    const link = !board || board.kind==='link';
    const dialog = document.createElement('dialog');
    dialog.className = 'board-pop task-action-dialog pb-dialog';
    dialog.setAttribute('aria-labelledby','pb-dialog-title');
    dialog.innerHTML = `<form><header><h2 id="pb-dialog-title">${deleting?'删除工作台':board?'编辑基本信息':'通过链接嵌入'}</h2><button type="button" class="iconbtn" data-cancel aria-label="关闭" title="关闭">${ic('x',16)}</button></header>
      ${deleting?`<p>确定删除「${esc(board.title)}」${board.conversation?'及其编辑对话':''}？</p>`:`<label>工作台名称<input name="title" autofocus required maxlength="80" autocomplete="off" placeholder="输入工作台名称"></label>
      ${link?'<label>看板链接<input name="url" type="url" required placeholder="https://"></label>':''}
      <label>描述（选填）<textarea name="description" rows="3" placeholder="简要说明看板的用途"></textarea></label>
      <p class="pb-error" role="alert" hidden></p>`}
      <footer><button type="button" class="btn sec" data-cancel ${deleting?'autofocus':''}>取消</button><button type="submit" class="btn ${deleting?'pb-delete':'pri'}">${deleting?'删除':board?'保存':'添加工作台'}</button></footer></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const fields = form.elements;
    if (!deleting) {
      fields.title.value = board?.title || '';
      fields.description.value = board?.description || '';
      if (link) fields.url.value = board?.url || '';
    }
    dialog.onclose = ()=>dialog.remove();
    form.addEventListener('click',event=>{if (event.target.closest('[data-cancel]')) dialog.close();});
    form.onsubmit = event => {
      event.preventDefault();
      if (deleting) {
        const boards=library(), current=boards.find(b=>b.id===board.id);
        if (!current) {dialog.close();return;}
        const task=T(current.conversation?.id);
        const seeded=samples.some(b=>b.id===board.id);
        if (seeded) {current.deleted=true;delete current.conversation;}
        if (!write(seeded?boards:boards.filter(b=>b.id!==board.id))) return;
        if (task) task.deleted=true;
        dialog.close();S.page='workbenches';render();
        document.querySelector('#pb-search')?.focus({preventScroll:true});return;
      }
      const title = fields.title.value.trim(), url = link ? safeUrl(fields.url.value) : '';
      const error = !title?'请输入工作台名称。':link&&!url?'请输入 HTTP 或 HTTPS 看板链接。' : '';
      if (error) {
        const alert = form.querySelector('[role=alert]');
        alert.textContent=error; alert.hidden=false;
        (!title?fields.title:fields.url).focus(); return;
      }
      const current = board ? library().find(b=>b.id===board.id) : {id:'wb-'+crypto.randomUUID(),kind:'link'};
      if (!current || current.deleted) return;
      Object.assign(current,{title,description:fields.description.value.trim(),...(link?{url}:{})});
      if (!saveBoard(current)) return;
      if (current.conversation) syncTask(current);
      if (!board) {filter='all';query='';}
      dialog.close(); render();
      (document.querySelector(`[data-act=benchOpen][data-v="${current.id}"]`) || document.querySelector('.pb-detail-actions button'))?.focus({preventScroll:true});
    };
    document.querySelector('.pb-menu:popover-open,#pb-create-menu:popover-open')?.hidePopover();
    dialog.showModal();
  }

  document.addEventListener('input',({target})=>{
    if (target.id !== 'pb-search') return;
    query=target.value; document.getElementById('pb-results').innerHTML=results();
  });

  function action(act, value) {
    const boards = library(), board = boards.find(b=>b.id===value);
    if (board?.id==='default' && ['benchInfo','benchEdit','benchArchive','benchDelete'].includes(act)) return;
    switch (act) {
      case 'benchFilter': filter=value; break;
      case 'benchView': view=value; break;
      case 'benchOpen':
        if (!board || board.deleted) return;
        selected=board.id; S.projF='all'; S.page=board.id==='default'?'home':'workbenchDetail'; break;
      case 'benchNew':
        window.affectUI.prepareWorkbenchTask(); S.knowledgeRef=''; S.goal=prompt; S.page='new'; render();
        document.querySelector('.lc-paper textarea')?.focus({preventScroll:true}); return;
      case 'benchEmbed': showDialog(); return;
      case 'benchInfo': if (board && !board.deleted) showDialog(board); return;
      case 'benchDelete': if (board && !board.deleted) showDialog(board,true); return;
      case 'benchEdit': if (board && !board.deleted) editWorkbench(board); return;
      case 'benchExport': if (board && !board.deleted) exportBoard(board); return;
      case 'benchRefreshSettings':
        if (board && !board.deleted) workbenchRefresh.show(board,settings=>{
          const updated=library(), current=updated.find(b=>b.id===value && !b.deleted);
          if (!current) return false;
          current.refreshSettings=settings;
          return write(updated);
        });
        return;
      case 'benchRefresh':
        if (!board || board.deleted) return;
        refreshBoard(board,Date.now());
        if (!write(boards)) return;
        toast('工作台已刷新');break;
      case 'benchFavorite': case 'benchArchive':
        if (!board) return;
        if (act==='benchFavorite') board.favorite=!board.favorite;
        else board.archived=!board.archived;
        if (!write(boards)) return;
        break;
      default: return;
    }
    render();
    if (act !== 'benchOpen') (document.querySelector(`[popovertarget="pb-more-${value}"]`) || document.querySelector(`[data-act="${act}"][data-v="${value}"]`) || document.querySelector(`[data-act=benchFilter][data-v="${filter}"]`))?.focus({preventScroll:true});
  }

  return {catalog,detail,preview,previewUrl,previewId,action,buildFromTask,restoreTasks,revise,workspaceBreadcrumb:name=>breadcrumb(name,builtin)};
})();
