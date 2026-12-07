const workbenchCanvas = (() => {
  const layouts = {
    delivery:['交付跟进','nav-tasks'], review:['代码检视','pr'], risk:['风险巡检','alert'],
    team:['团队待办','task-chat'], library:['产物清单','folder'], embedded:['外部看板','link']
  };
  function layout(board) {
    if (board.kind==='link') return 'embedded';
    const title=board.title;
    if (/风险|巡检|质量|阻塞/.test(title)) return 'risk';
    if (/检视|审查|评审|代码/.test(title)) return 'review';
    if (/团队|验收|待办/.test(title)) return 'team';
    if (/清单|文档|产物|资料/.test(title)) return 'library';
    if (board.modules.length===1) return ({reviews:'review',attention:'risk',outputs:'library'})[board.modules[0]] || 'delivery';
    return 'delivery';
  }

  function records(board) {
    const tasks=activeTasks().filter(t=>t.workbenchId!==board.id);
    const ids=new Set(tasks.map(t=>t.id));
    const progress=tasks.map(t=>({title:t.title, action:'task', value:t.id, status:t.st,
      meta:t.st==='wait'?'待确认':STATUS[t.st]?.t || '', detail:t.now, icon:'nav-tasks'}));
    return {
      tasks:progress,
      attention:progress.filter(r=>['wait','fail','verify'].includes(r.status)).sort((a,b)=>Number(b.status==='fail')-Number(a.status==='fail')),
      reviews:DATA.reviews.filter(r=>r.kind==='code' && ids.has(r.task)).map(r=>({title:r.title,action:'review',value:r.id,meta:r.id,
        detail:r.branch, extra:`+${r.stat[0]} / −${r.stat[1]}`, icon:'pr'})),
      outputs:tasks.flatMap(t=>(t.arts||[]).map(a=>({title:a.n, meta:t.title, action:a.boardId?'benchOpen':'twPaOpenArt',
        value:a.boardId || t.id+'|'+a.n, icon:a.boardId?'nav-home':a.t==='data'?'art-table':a.t==='code'?'code':a.t==='media'?'art-image':'doc'})))
    };
  }

  function record(row, style) {
    const target=`data-act="${row.action}" data-v="${esc(row.value).replaceAll('"','&quot;')}"`;
    const title=esc(row.title), meta=esc(row.meta);
    if (style==='reviews') return `<button type="button" class="pb-review-line" ${target}><span class="pb-ref">${meta}</span>
      <span class="pb-line-copy"><b>${title}</b><small>${esc(row.detail)}</small></span><code>${esc(row.extra)}</code></button>`;
    if (style==='outputs') return `<button type="button" class="pb-file" ${target}><span class="pb-file-icon">${ic(row.icon,20)}</span><span class="pb-line-copy"><b>${title}</b><small>${meta}</small></span></button>`;
    if (style==='risk') return `<button type="button" class="pb-alert-line" ${target}><span class="pb-status pb-st-${row.status}">${meta}</span><span class="pb-line-copy"><b>${title}</b><small>${esc(row.detail || '')}</small></span></button>`;
    if (style==='lane') return `<button type="button" class="pb-lane-item" ${target}>${title}</button>`;
    return `<button type="button" class="pb-record" ${target}><span>${title}</span><small class="pb-status pb-st-${row.status}">${meta}</small></button>`;
  }

  function section(m, rows, style) {
    let body;
    if (!rows.length) body=`<p class="pb-no-rows">暂无${m.label}</p>`;
    else if (style==='lanes') {
      body=`<div class="pb-lanes">${[['wait','待确认'],['verify','待验收'],['fail','失败']].map(([id,label])=>{
        const group=rows.filter(r=>r.status===id);
        return `<div class="pb-lane"><h4><i class="pb-st-${id}"></i>${label}<span>${group.length}</span></h4>${group.map(r=>record(r,'lane')).join('')}</div>`;
      }).join('')}</div>`;
    } else body=`<div class="pb-records pb-format-${style}">${rows.map(r=>record(r,style)).join('')}</div>`;
    return `<section class="pb-module pb-section-${m.id}"><header>${ic(m.icon,16)}<h3>${m.label}</h3><span>${rows.length}</span></header>${body}</section>`;
  }

  function render(board, modules, tone) {
    const kind=layout(board), data=records(board);
    const order=({risk:['attention','reviews'],review:['reviews'],team:['attention','tasks'],library:['outputs']})[kind] || ['tasks'];
    const chosen=[...new Set([...order,...board.modules])].filter(id=>board.modules.includes(id)).map(id=>modules.find(m=>m.id===id)).filter(Boolean);
    const hero=`<header class="pb-hero"><div class="pb-hero-label">${ic(layouts[kind][1],16)}${layouts[kind][0]}</div>
      <h2>${esc(board.title)}</h2>${board.description?`<p>${esc(board.description)}</p>`:''}</header>`;
    const stats=chosen.length?`<div class="pb-stats">${chosen.map(m=>`<div>${ic(m.icon,16)}<span>${m.label}</span><strong>${data[m.id].length}</strong></div>`).join('')}</div>`:'';
    const sections=chosen.map(m=>section(m,data[m.id],m.id==='attention'?(kind==='team'?'lanes':'risk'):m.id)).join('');
    const embed=board.kind==='link'?`<iframe title="${esc(board.title).replaceAll('"','&quot;')}" src="${esc(board.url).replaceAll('"','&quot;')}" sandbox="allow-scripts allow-forms" referrerpolicy="no-referrer"></iframe>`:'';
    return `<article class="pb-canvas pb-designed" data-layout="${kind}" data-pb-tone="${tone}">${hero}${stats}${embed}<div class="pb-modules">${sections}</div></article>`;
  }
  return {render,records};
})();
