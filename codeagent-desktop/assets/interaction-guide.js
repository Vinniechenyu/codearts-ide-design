// Review mode lives outside #app so the directory survives task and tab changes.
(() => {
  const flow = 'Workflow 并行';
  const board = '观测看板';
  const notes = [];
  function note(group, kind, title, detail, view, selector) {
    const content=document.createElement('span');
    content.innerHTML=detail;
    const keywords=(group+title+content.textContent).toLowerCase();
    notes.push({id:notes.length + 1, group, kind, title, detail, view, selector, keywords});
  }

  function parallelDetails() {
    function example(label,counts) {
      const group=Object.entries(counts).flatMap(([st,n])=>Array.from({length:n},()=>({st})));
      return `<span class="ig-example"><span>${label}</span>${window.parallelStepStatus(group).tag}</span>`;
    }
    return `<span class="ig-parallel">
      <span>阶段标题显示整体状态。并行步骤的标签显示「进行中数量 / 子任务总数」。每步最多 ${parallelLimits.total} 个子任务，同时最多运行 ${parallelLimits.running} 个，空出名额后按排队顺序自动补位。</span>
      <span class="ig-example-group">
        ${example('尚未进入该步骤<span>仅显示待执行图标，开始并行后才出现菜单</span>',{pend:1})}
        ${example('全部进行中',{run:3})}
        ${example('部分已完成，仍有排队<span>3 进行中 · 4 已完成 · 9 排队中</span>',{run:3,done:4,queued:9})}
        ${example('部分已完成，其余进行中<span>2 进行中 · 14 已完成</span>',{done:14,run:2})}
        ${example('全部已完成',{done:16})}
      </span>
      <strong>运行中有异常或待处理项</strong>
      <span>出现下列情况时，标签隐藏运行数量，只显示优先级最高的状态。优先级从高到低为失败、运行受阻、待确认。</span>
      <span class="ig-example-group">
        ${example('1 进行中 · 1 待确认 · 1 失败',{run:1,wait:1,fail:1})}
        ${example('2 进行中 · 1 受阻',{run:2,blocked:1})}
        ${example('2 进行中 · 1 待确认',{run:2,wait:1})}
      </span>
      <strong>只剩一个子任务未完成</strong>
      <span>步骤显示该子任务的状态。所有子任务都完成后，步骤才显示「已完成」。</span>
      <span class="ig-example-group">
        ${example('最后一个已停止',{done:2,stopped:1})}
        ${example('最后一个已取消',{done:2,cancelled:1})}
      </span>
      <strong>查看子任务</strong>
      <span>点击步骤卡片查看子任务，进行中的排在最前。菜单最多显示 8 项，超出后滚动列表，顶部统计保持固定。悬停已完成的子任务，右侧对勾会换成完成时间。</span>
      <span>左侧任务树只列进行中和已完成的子任务。超过 5 条时，点击「查看更多」展开，点击「收起」折叠。</span>
    </span>`;
  }

  note(flow,'新增','分支并行，完成后汇合',
    '搭建原型后，3.1、3.2 和 3.3 同时执行。三条分支都完成后，主流程才进入 4.1 汇总评审意见。点击分支卡片可进入对应子任务。',
    'flow','#twWorkflowGraph .tw-chain-group');
  note(flow,'新增','方案 1 · 子任务列表与状态',parallelDetails(),
    'menu','#twWorkflowGraph :is(.tw-subtask-trigger,.tw-subtask-pending .tw-chain-node)');
  note(flow,'改动','分岔版 · 紧凑步骤',
    '左上角是步骤编号，右侧图标表示执行状态。悬停进行中的步骤可停止执行，停止或失败后可重试。选中边框只表示当前查看的步骤。',
    'compact','.tw-step-flow #twWorkflowGraph:has(.tw-chain-group) .tw-chain-node.on');
  note(flow,'改动','方案 2 · 详细卡片',
    '卡片顶部显示步骤编号和名称，底部显示执行 Agent 和状态。可用同一编号在观测看板中核对耗时和 Token 消耗。',
    'cards','#twWorkflowGraph.tw-card-flow .tw-chain-node.on');
  note(flow,'新增','从索引条定位步骤',
    '圆点对应串行步骤，数字表示同组的子任务数。方案 1 点击数字打开全部子任务，分岔版悬停可预览各分支的状态。',
    'flow','.dom-c .tw-wf-dots');
  note(flow,'改动','调整流程图高度',
    '拖动流程图底边调整高度，缩小时优先显示中间一行。双击底边恢复默认高度。点击右侧箭头收起流程图后，只保留标题、进度索引和展开箭头。',
    'flow','.dom-c .tw-wf-resize');
  note(flow,'新增','从任务树切换分支',
    '点击主任务行展开或收起分支。每个并行子任务都有独立的 Workflow，打开后可通过顶部的「主任务」返回。',
    'tree','.rail:not(.collapsed) .wf-tree:has(.personal-row.on)');

  note(board,'新增','查看 Session 概览',
    '按工作空间和时间范围汇总。成功率只计算已完成和失败的任务。缓存命中率为缓存读取量除以总输入 Token。',
    'dashboard','.obs-kpi-grid');
  note(board,'新增','对照 Token 趋势与分布',
    '缓存分析中，堆叠柱按左轴展示 Token 用量，紫线按右轴展示缓存命中率。悬停查看明细，切换到「输入输出」可对比两条用量曲线。',
    'dashboard','.obs-distribution');
  note(board,'新增','定位上下文峰值',
    '点击工作空间筛选看板。切换到「会话峰值」，可查看单次输入量最大的 5 个会话。点击任务，直接定位到该会话的峰值请求。单个工作空间下直接显示峰值排行。',
    'dashboard','.obs-breakdown');
  note(board,'新增','对比用量和调用耗时',
    '环图汇总筛选范围内全部会话。悬停查看各类 Token 和耗时占比。Token 分类为估算值，耗时按每次调用累加，并行调用分别计时。',
    'dashboard','.obs-context');
  note(board,'新增','查看会话活跃度',
    '周视图每格 1 小时，月视图每格 4 小时，年视图每格 1 天。按会话开始时间统计，排队和待开始的任务不计入。点击色块筛选列表。看板选择「今日」时仍展示近 7 天，点选其他日期会切到近 7 天。',
    'dashboard','.obs-activity');
  note(board,'新增','组合筛选 Session',
    '输入任务名或 Session ID，再按执行类型、运行环境和任务状态缩小范围。重置只清除列表筛选，保留看板的工作空间和时间范围。',
    'dashboard','.obs-session-filters');
  note(board,'新增','从主任务下钻到分支',
    '展开 Workflow 行查看各分支的 Session，点击对应行进入详情。用顶部面包屑返回列表，可保留原来的筛选和滚动位置。',
    'dashboard','.obs-table-wrap');
  note(board,'新增','概览 · 定位执行步骤',
    '流程图与任务对话使用相同的编号和状态。点击节点可选中步骤并展开对应阶段，点击步骤明细中有执行记录的行可直接查看该步骤的轨迹。',
    'Overview','.tw-flow-summary');
  note(board,'改动','概览 · 排查模型耗时',
    '按请求序号对照输入 Token、响应耗时和缓存命中率。红点标出超过虚线阈值的请求。悬停查看时间和指标，点击可定位到对应轨迹。',
    'Overview','.tw-overview .tw-analytics.latency');
  note(board,'新增','概览 · 查看用量构成',
    '两张环图分别统计会话累计 Token 和调用耗时。悬停色块查看分类占比。当前上下文按任务窗口计算，斜线区为压缩和输出预留。分类用量为示例估算。',
    'Overview','.cx-token');
  note(board,'新增','概览 · 对比上下文变化',
    '按步骤查看每次请求，按轮次查看每轮最后一次请求。增量与同一 Agent 的上次输入比较。悬停预览，点击固定，点击事件定位到对应请求。',
    'Overview','.cx-graph');
  note(board,'新增','概览 · 浏览上下文',
    '点击分类查看本次请求的输入。多条记录可搜索并逐条展开。工具结果显示调用参数、状态和返回内容，点击轮次和步骤可查看对应轨迹。压缩后可在「注入上下文」中查看前序对话摘要。',
    'Overview','.cx-inspect');
  note(board,'新增','智能体 · 查看主子会话',
    '点击「查看详情」，可对比主会话和子 Agent 的请求次数、Token 消耗与缓存命中率。点击趋势图上的请求点或工具调用列表里的「查看轨迹」，可定位到对应的执行记录。',
    'Agent','.tw-obs-table.agents');
  note(board,'改动','轨迹 · 框选时间范围',
    '悬停时间线查看指引线，停在色块上查看起止时间和耗时。拖动框选区间，滚轮缩放，按住右键拖动平移，右击清除选区。',
    'Trace','.tw-tr-viewport');
  note(board,'改动','轨迹 · 查看请求和调用',
    '点击轮次角标折叠本轮，双击助手消息折叠工具调用，点击摘要展开。点击左侧圆点查看模型请求，点击工具行查看参数、结果、Schema 和计时。在「原始内容」中按块查看消息，点击工具调用块标题可跳到对应调用。',
    'Trace','.tw-trace-split');
  note(board,'新增','轨迹 · 对比轮次和步骤',
    '切换到「统计」，每次模型请求和随后的工具调用计为一步。点击轮次左侧箭头展开或收起步骤。超过 24 步时默认显示最近 24 步，点击「显示全部」查看完整列表。点击步骤查看工具结果和文件改动。底部可切换最新或累计上下文，并显示合计、事件和上下文增量。',
    'Stats','.tw-stats');
  note(board,'新增','文件 · 追踪文件操作',
    '按文件名或路径搜索，结合文件类型、操作 Agent 和 read、write、edit 等操作筛选记录。点击「打开文件」查看对应内容。',
    'File','.tw-file-filters');

  const root = document.createElement('div');
  root.id = 'interactionGuide';
  root.hidden = true;
  root.innerHTML = `
    <div class="ig-anchors"></div>
    <aside class="ig-dir" aria-label="交互设计说明" hidden>
      <div class="ig-title"><strong>交互设计说明</strong>
        <button data-ig="dir" aria-label="收起目录">${ic('x')}</button></div>
      <div class="ig-scope" role="group" aria-label="说明范围">
        <button data-ig="current">当前界面 <span></span></button>
        <button data-ig="all">全部说明 <span>${notes.length}</span></button>
      </div>
      <div class="ig-query">
        <label>${ic('search',14)}<input type="search" placeholder="搜索交互说明" aria-label="搜索交互说明"></label>
        ${['全部','新增','改动'].map(k=>`<button data-ig="filter">${k}</button>`).join('')}
      </div>
      <div class="ig-list scroll"></div>
    </aside>
    <section class="ig-tip" role="dialog" aria-label="交互说明" hidden></section>
    <div class="ig-toolbar" role="group" aria-label="交互说明工具栏">
      <button data-ig="dir">${ic('list',15)}目录 <small></small></button>
      <i></i>
      <button data-ig="prev" aria-label="上一条">${ic('chev',14)}</button>
      <span aria-live="polite"></span>
      <button data-ig="next" aria-label="下一条">${ic('chev',14)}</button>
      <i></i>
      <button data-ig="marks"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="ig-slash" d="M3 3L21 21"/></svg>标注</button>
      <button data-ig="exit">${ic('x',14)}退出</button>
    </div>`;
  document.body.append(root);
  const el = selector => root.querySelector(selector);
  const dir = el('.ig-dir'), list = el('.ig-list'), search = el('input');
  const anchors = el('.ig-anchors'), tip = el('.ig-tip'), toolbar = el('.ig-toolbar');
  const control = name => toolbar.querySelector(`[data-ig="${name}"]`);
  const entry = () => document.querySelector('.ig-toggle');
  const target = n => document.querySelector(n.selector);
  const dock = matchMedia('(min-width: 1380px)');
  let selected, currentOnly, marks, filter, matches = [], current = [], navigating = false;
  let frame;
  const observe = new ResizeObserver(schedule);
  function schedule() {
    if (root.hidden || frame) return;
    frame = requestAnimationFrame(()=>{ frame = 0; position(); });
  }

  function setDir(open) {
    dir.hidden = !open;
    document.documentElement.classList.toggle('ig-docked',open && !root.hidden);
    control('dir').setAttribute('aria-expanded',String(open));
    schedule();
  }
  function toggle(on) {
    root.hidden = !on;
    document.documentElement.classList.toggle('ig-review',on);
    selected = null;
    entry()?.setAttribute('aria-expanded',String(on));
    if (!on) {
      setDir(false);
      observe.disconnect();
      anchors.replaceChildren();
      window.removeEventListener('scroll',schedule,true);
      window.removeEventListener('resize',schedule);
      entry()?.focus({preventScroll:true});
      return;
    }
    window.addEventListener('scroll',schedule,true);
    window.addEventListener('resize',schedule);
    search.value = '';
    filter = '全部';
    marks = true;
    currentOnly = notes.some(n => target(n)?.getClientRects().length);
    setDir(!currentOnly);
    sync();
  }

  // Use the same navigation actions as the prototype. No changes to execution state.
  function navigate(n) {
    if (target(n)?.getClientRects().length) return;
    const demos = activeTasks().filter(t => t.launchConfig?.workflowId === 'parallel-design' && t.workflow);
    const example = n.view==='menu' || n.view==='tree' ? activeTasks().find(t=>t.workflow?.parallelMenu)
      : demos.find(t => !!t.workflow.cards === (n.view === 'cards')) || demos[0];
    const action = (act, value) => window.codeagentBridge.action(act,value);
    if (n.group === flow) {
      if (!example) return;
      S.rFull = false;
      if (n.view === 'tree') {
        S.railOpen = S.pinnedGroupOpen = true;
        collapsedWorkflows.delete(example.id);
      }
      action('task',example.id);
      document.querySelector('.dom-c .tw-wf-toggle[aria-expanded="false"]')?.click();
    } else if (n.view === 'dashboard') {
      if (document.querySelector('.obs-drill')) action('twObsBack');
      else action('page','obs');
    } else {
      const showView = () => {
        if (n.view === 'Trace' || n.view === 'Stats') action('twTraceView',n.view === 'Stats' ? 'stats' : 'list');
        else action('twObsTab',n.view);
      };
      if (document.querySelector('.tw-observation')) {
        showView();
        if (target(n)) return;
      }
      if (!example) return;
      if (S.page !== 'obs') action('page','obs');
      action('twObsDrill',example.id);
      if (n.view !== 'Overview') showView();
    }
  }

  function select(n) {
    if (!n) return;
    navigating = true;
    try { navigate(n); } finally { navigating = false; }
    marks = true;
    if (!dock.matches && target(n)) setDir(false);
    sync(n);
    const node = target(n);
    node?.scrollIntoView({block:'nearest',inline:'nearest'});
    list.querySelector('[aria-current="true"]')?.scrollIntoView({block:'nearest'});
    schedule();
  }

  function sync(requested) {
    if (root.hidden || navigating) return;
    if (!entry()) { toggle(false); return; }
    entry().setAttribute('aria-expanded','true');
    current = notes.filter(n => target(n)?.getClientRects().length);
    if (!current.length && currentOnly) {
      currentOnly = false;
      setDir(true);
    }
    // A manual page change must not leave the previous page's tip on screen.
    if (requested) selected = requested;
    else if (!current.includes(selected)) selected = null;
    update();
  }

  function update() {
    const q = search.value.trim().toLowerCase();
    matches = (currentOnly ? current : notes).filter(n =>
      (filter === '全部' || filter === n.kind) && n.keywords.includes(q));
    if (!matches.includes(selected)) selected = null;
    const index = matches.indexOf(selected);
    el('[data-ig="current"] span').textContent = current.length;
    el('[data-ig="current"]').setAttribute('aria-pressed',String(currentOnly));
    el('[data-ig="all"]').setAttribute('aria-pressed',String(!currentOnly));
    for (const b of dir.querySelectorAll('[data-ig="filter"]')) b.setAttribute('aria-pressed',String(b.textContent===filter));
    const top = list.scrollTop;
    list.innerHTML = [flow,board].map(group=>{
      const rows = matches.filter(n=>n.group === group);
      if (!rows.length) return '';
      return `<h3>${group}<small>${rows.length}</small></h3>` + rows.map(n=>`
        <button class="ig-item" aria-current="${selected===n}" data-ig="note" data-id="${n.id}">
          <span class="ig-num">${n.id}</span><b>${n.title}</b><small>${n.kind}</small>
          ${selected===n?`<span class="ig-detail">${n.detail}</span>`:''}
        </button>`).join('');
    }).join('') || `<p>${currentOnly && !current.length?'当前界面暂无说明':'没有匹配的说明'}</p>
      <button class="ig-reset" data-ig="reset">查看全部说明</button>`;
    list.scrollTop = top;
    control('dir').querySelector('small').textContent = matches.length;
    toolbar.querySelector('span').textContent = `${index<0?'—':index+1} / ${matches.length}`;
    control('prev').disabled = index<=0;
    control('next').disabled = index>=matches.length-1;
    control('marks').setAttribute('aria-pressed',String(marks));
    control('marks').title = marks?'隐藏画布标注':'显示画布标注';
    tip.hidden = true;
    if (selected) tip.innerHTML = `<div class="ig-title"><strong>${selected.title}</strong>
      <button data-ig="close" aria-label="关闭说明">${ic('x',15)}</button></div>
      <div class="ig-detail">${selected.detail}</div>`;
    anchors.hidden = !marks;
    observe.disconnect();
    observe.observe(document.querySelector('.shell-body'));
    const pins = matches.filter(n=>current.includes(n));
    anchors.innerHTML = pins.map(n=>`<div class="ig-zone ig-${n.view}" hidden>
      <button data-ig="note" data-id="${n.id}" aria-pressed="${n===selected}" aria-label="${n.id} ${n.title}" title="${n.title}">${n.id}</button>
    </div>`).join('');
    for (const n of pins) observe.observe(target(n));
    schedule();
  }

  // Clip annotations to the visible part of nested scroll panels.
  function bounds(node) {
    let {left,top,right,bottom} = node.getBoundingClientRect();
    for (let p=node.parentElement; p && p!==document.body; p=p.parentElement) {
      const style = getComputedStyle(p);
      if (style.overflow === 'visible') continue;
      const r = p.getBoundingClientRect();
      if (style.overflowX !== 'visible') { left=Math.max(left,r.left); right=Math.min(right,r.right); }
      if (style.overflowY !== 'visible') { top=Math.max(top,r.top); bottom=Math.min(bottom,r.bottom); }
    }
    return {left,top,right,bottom,width:right-left,height:bottom-top};
  }
  function position() {
    if (root.hidden) return;
    tip.hidden = true;
    if (!marks) return;
    let focus;
    for (const zone of anchors.children) {
      const n = notes[zone.firstElementChild.dataset.id-1];
      const node = target(n);
      const box = node && bounds(node);
      zone.hidden = !box || box.width<25 || box.height<7;
      if (zone.hidden) continue;
      const {left,top,width,height} = box;
      zone.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px`;
      if (n===selected) focus=box;
    }
    if (!selected || !dir.hidden || (!focus && target(selected))) return;
    tip.hidden = false;
    const limit = toolbar.getBoundingClientRect().top - 12;
    const w = tip.offsetWidth;
    const right = focus && focus.right+w+22 < innerWidth && focus.height>36;
    const left = focus && selected.view==='menu' && !right && focus.left>w+22;
    // On narrow screens keep the annotated step visible above the scrollable examples.
    const below = focus && selected.view==='menu' && !right && !left && limit-focus.bottom>175;
    tip.style.maxHeight=below ? (limit-focus.bottom-15)+'px' : '';
    const h = tip.offsetHeight;
    let x = focus ? focus.left : (innerWidth-w)/2;
    let y = focus ? focus.bottom+15 : limit-h;
    if (right || left) {
      x=right ? focus.right+16 : focus.left-w-16;
      y=Math.min(focus.top,limit-h);
    } else if (focus && y+h>limit) {
      if (focus.top>h+60) y=focus.top-h-15;
      else y=limit-h;
    }
    tip.style.left = Math.max(10,Math.min(x,innerWidth-w-10))+'px';
    tip.style.top = Math.max(8,y)+'px';
  }

  document.addEventListener('click',e=>{
    if (e.target.closest('.ig-toggle')) toggle(root.hidden);
  });
  root.addEventListener('click',e=>{
    const button = e.target.closest('[data-ig]');
    if (!button) return;
    const command = button.dataset.ig;
    switch(command) {
      case 'exit': return toggle(false);
      case 'dir': setDir(dir.hidden); break;
      case 'marks': marks=!marks; break;
      case 'close': selected=null; break;
      case 'current': case 'all': currentOnly=command==='current'; break;
      case 'filter': filter=button.textContent; break;
      case 'reset': currentOnly=false; search.value=''; filter='全部'; break;
      case 'prev': case 'next': return select(matches[matches.indexOf(selected)+(command==='prev'?-1:1)]);
      case 'note': return select(notes[button.dataset.id-1]);
    }
    update();
  });
  search.addEventListener('input',update);
  document.addEventListener('keydown',e=>{
    if (root.hidden || e.key!=='Escape' || e.defaultPrevented || e.isComposing) return;
    if (e.target===search && search.value) return;
    if (document.querySelector('dialog[open],.mask,:popover-open')) return;
    if (!tip.hidden) { selected=null; update(); }
    else toggle(false);
  });
  window.interactionGuide = {sync};
})();
