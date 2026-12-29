/* Session statistics share Trace's events. One model request and the tools
   that follow it form one step; parallel turns must never share a tool. */
const taskSessionStats = (() => {
  const pageSize = 10;
  const previewSteps = 24;
  const prefKey = 'codeagent.sessionStats';
  const prefs = {total:false, events:false, delta:false, cumulative:false, expanded:null};
  try {
    const saved = JSON.parse(localStorage.getItem(prefKey));
    for (const k of Object.keys(prefs)) if (typeof saved?.[k] === 'boolean') prefs[k] = saved[k];
  } catch { /* Storage may be unavailable in file previews. */ }

  let data, turns, state;
  function reset() {
    state = {limit:pageSize, options:false, toggled:new Set(), fullTurns:new Set(), details:new Set(), json:new Set(), wrap:new Set()};
    data = turns = null;
  }
  reset();

  const headings = ['轮次 / 步骤','触发','执行内容','上下文','输出','缓存命中','首 Token','模型用时','输出速度','工具用时','总用时'];
  const attr = value => esc(value).replaceAll('"','&quot;');
  const num = n => n.toLocaleString('en-US');
  const tokens = n => n<1e7 ? (n/1000).toFixed(n<1000 ? 2 : 1)+'K' : (n/1e6).toFixed(1)+'M';
  const chars = n => n<1000 ? String(n) : tokens(n);
  const duration = s => s>=60 ? (s/60).toFixed(1)+' min' : s<1 ? Math.round(s*1000)+' ms' : s.toFixed(2)+' s';
  const sum = (items,key) => items.reduce((n,item)=>n+item[key],0);
  const expanded = turn => (prefs.expanded ?? (turn.steps.length>previewSteps || turn===turns.at(-1))) !== state.toggled.has(turn.key);
  const toggle = (set,key) => set.has(key) ? set.delete(key) : set.add(key);

  function measure(steps) {
    const calls = steps.map(s=>s.model);
    const tools = steps.flatMap(s=>s.tools);
    const counts = new Map();
    for (const t of tools) counts.set(t.tool,(counts.get(t.tool)||0)+1);
    const model = sum(calls,'dur'), tool = sum(tools,'dur');
    const gen = calls.reduce((n,c)=>n+parseFloat(c.gen),0);
    const speed = gen ? calls.reduce((n,c)=>n+parseFloat(c.tps)*parseFloat(c.gen),0)/gen : 0;
    return {
      answer:calls.at(-1).text,tools,toolCounts:[...counts].sort((a,b)=>b[1]-a[1]),
      model,tool,speed,total:model+tool, input:sum(calls,'inputTok'), output:sum(calls,'tok'),
      cached:sum(calls,'cacheRead'), written:sum(calls,'cacheWrite'), ttft:calls.reduce((n,c)=>n+parseFloat(c.ttft),0),
      failed:tools.filter(t=>t.status==='warn').length, slow:calls.some(c=>c.inefficient),
      waiting:tools.some(t=>t.status==='wait')
    };
  }

  function group(events) {
    const byTurn = new Map();
    const date = new Date(data.date);
    let previous;
    for (const event of events) {
      if (event.role==='subtool') continue;
      if (previous && event.started<previous) date.setDate(date.getDate()+1);
      previous = event.started;
      const day = [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
      if (!byTurn.has(event.turn)) byTurn.set(event.turn,{key:String(event.turn),steps:[],events:[],time:day+' '+event.started});
      const turn = byTurn.get(event.turn);
      if (event.snapshot || event.role==='user') turn.events.push(event);
      if (event.role==='user') turn.prompt = event;
      if (event.role==='assistant') {
        turn.steps.push({key:event.id,model:event,time:day+' '+event.started,tools:[]});
      } else if (event.role==='tool') {
        turn.steps.at(-1)?.tools.push(event);
      }
    }
    const list = [...byTurn.values()].filter(turn=>turn.steps.length).sort((a,b)=>a.key-b.key);
    for (const turn of list) {
      turn.metrics = measure(turn.steps);
      for (const step of turn.steps) step.metrics = measure([step]);
    }
    return list;
  }

  function toolLabel(call) {
    const a = JSON.parse(call.args || '{}');
    return a.file_path || a.command || a.query || a.scope || a.ref || a.source || a.task_id || a.assignee || '';
  }

  function toolTone(name) {
    if (name.includes('search')) return 'search';
    if (['write','edit'].includes(name)) return 'change';
    if (name==='read' || name==='bash') return name;
    return name==='git.diff' ? 'diff' : 'other';
  }

  function toolName(name,count) {
    return `<span class="ts-tool ${toolTone(name)}">${esc(name)}${count?' ×'+count:''}</span>`;
  }

  function activity(m,step=false) {
    const tools = m.toolCounts;
    const badge = m.failed ? `<small class="ts-fail">失败 ${m.failed}</small>` : m.waiting ? '<small class="ts-warn">待确认</small>'
      : m.slow ? '<small class="ts-warn" title="首 Token 等待时间较长">低效</small>' : '';
    const size = m.tools.reduce((total,t)=>total+[...(t.content || t.result || '')].length,0);
    if (step || !tools.length) {
      const call = m.tools[0];
      const summary = call?.tool==='bash' && m.tools.length===1 ? m.answer : '';
      const label = call ? summary || toolLabel(call) || call.result : m.answer;
      const hint = call ? m.tools.map(t=>t.tool+' '+toolLabel(t)).join('\n') : label;
      return `<div class="ts-activity" title="${attr(hint)}">${badge}${call?toolName(call.tool):'回答'}
        <span class="ts-cut">${esc(label)}${size?' · '+chars(size)+' 字符':''}</span></div>`;
    }
    const summary = tools.map(([name,n])=>name+' ×'+n).join(' · ');
    return `<div class="ts-pills" title="${attr(summary)}">${badge}
      ${tools.slice(0,3).map(([name,n])=>toolName(name,n)).join('')}
      ${tools.length>3?`<span>其他 ${tools.length-3} 项</span>`:''}
      ${size?`<span title="工具输出共 ${num(size)} 字符">→ ${chars(size)} 字符</span>`:''}
    </div><div class="ts-mix" aria-label="${attr(summary)}">${tools.map(([name,n])=>
      `<i class="${toolTone(name)}" style="flex:${n}" title="${attr(name)} ×${n}"></i>`).join('')}</div>`;
  }

  function metrics(m,context,previous,scale) {
    const diff = previous==null ? 0 : context-previous;
    const delta = prefs.delta && previous!=null ? `<small class="ts-delta ${diff<0?'err':''}" title="${num(diff)} Token">${diff<0?'−':diff>0?'+':''}${tokens(Math.abs(diff))}</small>` : '';
    const value = (text,tip='')=>`<td class="ts-metric" title="${attr(tip)}">${text}</td>`;
    const segments = [m.ttft,m.model-m.ttft,m.tool].map(n=>`<i style="width:${100*n/(scale||1)}%"></i>`).join('');
    return value(tokens(context)+delta,num(context)+' Token')
      +value(tokens(m.output),num(m.output)+' Token')
      +value(m.input ? (m.cached*100/m.input).toFixed(2)+'%' : '—',`缓存读取 ${num(m.cached)} / 输入 ${num(m.input)} / 缓存写入 ${num(m.written)}`)
      +value(duration(m.ttft),'首 Token 等待时间之和')
      +value(duration(m.model))+value(m.speed ? m.speed.toFixed(1)+' tok/s' : '—')
      +value(m.tools.length ? duration(m.tool) : '—')
      +`<td class="ts-duration"><div title="首 Token ${duration(m.ttft)} · 生成 ${duration(m.model-m.ttft)} · 工具 ${duration(m.tool)}">
        <span class="ts-bar" aria-hidden="true">${segments}</span>${duration(m.total)}</div></td>`;
  }

  function detailBlock(event) {
    const path = event.tool && toolLabel(event);
    const change = event.tool==='edit' && data.changes.find(f=>f.path===path);
    const file = event.tool==='write' && data.files.find(f=>f.path===path);
    let text = event.content || event.result || event.text || '—';
    let diff = false;
    if (event.status==='ok' && (change || file)) {
      diff = true;
      text = change ? change.lines.map(([type,,code])=>({add:'+ ',del:'- ',ctx:'  '})[type]+code).join('\n')
        : file.content.split('\n').map(line=>'+ '+line).join('\n');
    }
    const json = state.json.has(event.id);
    if (json) text = JSON.stringify({...event,args:event.args ? JSON.parse(event.args) : undefined},null,2);
    const body = diff && !json ? text.split('\n').map(line=>`<span class="${line.startsWith('+')?'ok':line.startsWith('-')?'err':''}">${esc(line)}</span>`).join('\n') : esc(text);
    const status = event.status==='warn' ? '<b class="err">失败</b>' : event.status==='wait' ? '<b class="warn">待确认</b>' : '';
    return `<div class="ts-call">
      <div class="ts-call-head">
        ${event.tool ? toolName(event.tool) : '模型回答'}
        <span class="ts-cut" title="${attr(path || event.text)}">${esc(path || '')}</span>
        ${status}<span>${num([...text].length)} 字符 · ${duration(event.dur)}</span>
        <button type="button" data-stats="json" data-key="${attr(event.id)}" aria-label="原始 JSON" title="原始 JSON" aria-pressed="${json}">{}</button>
        <button type="button" data-stats="copy">复制</button>
      </div>
      ${diff && !json ? '<div class="ts-diff-title">改动对比</div>' : ''}
      <pre class="scroll">${body}</pre>
    </div>`;
  }

  function detailRow(step) {
    const wrap = state.wrap.has(step.key);
    const calls = step.tools.length ? step.tools : [step.model];
    const agent = data.agents[step.model.agent]?.name;
    return `<tr class="ts-detail"><td colspan="11">
      <div class="ts-detail-body ${wrap?'wrap':''}">
        <div class="ts-detail-head"><b>${step.tools.length ? step.tools.length+' 次工具调用' : '回答详情'}</b>
          <span class="ts-cut">${esc(agent || '')}</span>
          <button type="button" data-stats="wrap" data-key="${attr(step.key)}" aria-pressed="${wrap}">换行</button>
          <button type="button" data-act="twObsStep" data-v="${attr(step.key)}">查看轨迹 ${ic('chev',12)}</button>
        </div>
        ${calls.map(detailBlock).join('')}
      </div>
    </td></tr>`;
  }

  function eventRow(label,time,text) {
    return `<tr class="ts-event"><td>${label}</td><td>${esc(time)}</td>
      <td colspan="9"><div class="ts-cut" title="${attr(text)}">${esc(text)}</div></td></tr>`;
  }

  function stepRow(step,index,steps,scale) {
    const open = state.details.has(step.key);
    const {metrics:m,model} = step;
    let events = '';
    if (prefs.events) {
      for (const [i,tool] of step.tools.entries()) {
        const retry = tool.status==='warn' && step.tools.slice(i+1).some(t=>t.tool===tool.tool);
        if (retry || tool.tool==='owner.confirm' || tool.status==='warn') {
          events+=eventRow(retry?'重试':tool.status==='warn'?'调用失败':'审批',tool.started,tool.result);
        }
      }
    }
    const marker = prefs.events && model.context?.event;
    return `${marker ? eventRow(marker.label, model.started, marker.text) : ''}<tr class="ts-step ${m.failed?'failed':''} ${open?'is-open':''}">
      <td><button type="button" data-stats="step" data-key="${attr(step.key)}" aria-expanded="${open}">
        第 ${index+1} 步 <span>· ${open?'收起':'详情'}</span></button></td>
      <td title="${step.time}"><time>${step.time.slice(5)}</time></td>
      <td>${activity(m,true)}</td>
      ${metrics(m,model.inputTok,steps[index-1]?.model.inputTok,scale)}
    </tr>${open?detailRow(step):''}${events}`;
  }

  function contextOf(turn) {
    return prefs.cumulative ? turn.metrics.input : turn.steps.at(-1).model.inputTok;
  }

  function turnRows(turn,scale,previous) {
    const open = expanded(turn);
    const {prompt,steps,metrics:m} = turn;
    const first = steps[0].model;
    const trigger = prompt?.text || first.text;
    const labels = {user:'用户输入',system:'系统提示词',context:'上下文'};
    const stepScale = Math.max(...steps.map(s=>s.metrics.total));
    const long = steps.length>previewSteps;
    const full = state.fullTurns.has(turn.key);
    const start = long && !full ? steps.length-previewSteps : 0;
    const summary = open && long ? `<tr class="ts-step-summary"><td colspan="11">
      <div class="ts-pills"><span class="ts-step-count">共 ${steps.length} 步</span>
        ${m.toolCounts.map(([name,n])=>toolName(name,n)).join('')}
        <button type="button" data-stats="steps" data-key="${turn.key}" aria-expanded="${full}">
          ${full?'只显示最近 '+previewSteps+' 步':'显示全部 '+steps.length+' 步'}
        </button>
      </div>
    </td></tr>` : '';
    const event = open && prefs.events ? turn.events.map(e=>eventRow(labels[e.role],e.started,e.text)).join('') : '';
    const rows = open ? steps.slice(start).map((step,i)=>stepRow(step,start+i,steps,stepScale)).join('') : '';
    return `<tr class="ts-turn">
      <td><button type="button" data-stats="turn" data-key="${turn.key}" aria-expanded="${open}"
        title="${open?'收起':'展开'} ${steps.length} 步" aria-label="第 ${turn.key} 轮，${steps.length} 步">${ic(open?'chevd':'chev',13)}第 ${turn.key} 轮</button>
        <time title="${turn.time}">${turn.time.slice(5,16)}</time></td>
      <td title="${attr(trigger)}"><div class="ts-cut">${esc(trigger)}</div></td>
      <td>${activity(m)}</td>
      ${metrics(m,contextOf(turn),previous && contextOf(previous),scale)}
    </tr>${summary}${event}${rows}`;
  }

  function footer(total,allOpen) {
    const options = [['total','显示合计行'],['events','显示事件行（含压缩）'],['delta','显示上下文增量']];
    return `<div class="ts-foot">
      <span class="ts-count">${turns.length} 轮 · ${total} 步</span>
      <button type="button" class="ts-more" data-stats="options" aria-expanded="${state.options}">显示选项 ${ic(state.options?'chevd':'chev',12)}</button>
      <div class="ts-options ${state.options?'show':''}">
        ${options.map(([k,label])=>`<button type="button" role="switch" data-stats="pref" data-key="${k}" aria-checked="${prefs[k]}">${label}<i></i></button>`).join('')}
        <div class="ts-context">上下文口径
          <div class="tw-trace-modes" role="group" aria-label="上下文口径">
            ${['最新','累计'].map((name,i)=>`<button type="button" data-stats="context" data-key="${i}" aria-pressed="${prefs.cumulative===!!i}"
              class="tw-trace-mode ${prefs.cumulative===!!i?'on':''}" title="${i?'本轮所有请求的输入量之和':'本轮最后一次请求的输入量'}">${name}</button>`).join('')}
          </div>
        </div>
      </div>
      <button type="button" class="ts-expand" data-stats="all">${allOpen?'折叠全部':'展开全部'}</button>
    </div>`;
  }

  function content() {
    const first = Math.max(0,turns.length-state.limit);
    const visible = turns.slice(first);
    const steps = turns.flatMap(turn=>turn.steps);
    const scale = Math.max(...visible.map(t=>t.metrics.total));
    const total = prefs.total ? measure(steps) : null;
    const earlier = first ? '<button type="button" data-stats="earlier">加载更早</button>' : '';
    return `<div class="ts-scroll scroll" tabindex="0" aria-label="轮次和步骤统计">
      ${earlier}
      <table class="ts-table" aria-label="执行统计">
        <thead><tr>${headings.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
        <tbody>
          ${visible.map((turn,i)=>turnRows(turn,scale,turns[first+i-1])).join('')}
          ${prefs.events && data.compressed ? eventRow('上下文压缩','—','已压缩上下文，保留规则与文件') : ''}
        </tbody>
        ${total ? `<tfoot><tr class="ts-total">
          <td>合计</td><td>${turns.length} 轮 · ${steps.length} 步</td>
          <td>${total.tools.length} 次工具调用</td>${metrics(total,total.input,null,total.total)}
        </tr></tfoot>` : ''}
      </table>
    </div>${footer(steps.length,visible.every(expanded))}`;
  }

  function render(events,source) {
    data = source;
    turns = group(events);
    if (!turns.length) return '<div class="tw-trace-empty">暂无执行统计</div>';
    queueMicrotask(()=>{
      const scroller = document.querySelector('.tw-stats .ts-scroll');
      if (scroller) {
        scroller.scrollTop=state.scroll ?? (turns.length>state.limit ? scroller.scrollHeight : 0);
        scroller.scrollLeft=state.left || 0;
      }
    });
    return `<section class="tw-stats" aria-label="统计">${content()}</section>`;
  }

  // Keep the same row under the pointer when toggling details or prepending history.
  function update(root,control) {
    const {stats:action,key} = control.dataset;
    const scroller = root.querySelector('.ts-scroll');
    const top = scroller.scrollTop, left = scroller.scrollLeft;
    const anchor = action==='earlier' ? root.querySelector('[data-stats="turn"]') : control;
    const y = anchor.getBoundingClientRect().top;
    switch (action) {
      case 'earlier': state.limit+=pageSize; break;
      case 'turn': toggle(state.toggled,key); break;
      case 'steps': toggle(state.fullTurns,key); break;
      case 'step': toggle(state.details,key); break;
      case 'wrap': toggle(state.wrap,key); break;
      case 'json': toggle(state.json,key); break;
      case 'options': state.options=!state.options; break;
      case 'all':
        prefs.expanded=!turns.slice(-state.limit).every(expanded);
        state.toggled.clear();
        state.fullTurns.clear();
        if (prefs.expanded) {
          for (const turn of turns) if (turn.steps.length>previewSteps) state.fullTurns.add(turn.key);
        }
        state.details.clear();
        break;
      case 'context': prefs.cumulative=key==='1'; break;
      case 'pref': prefs[key]=!prefs[key]; break;
      default: return;
    }
    if (['all','context','pref'].includes(action)) {
      try { localStorage.setItem(prefKey,JSON.stringify(prefs)); } catch { /* Private mode. */ }
    }
    root.innerHTML=content();
    const next = root.querySelector('.ts-scroll');
    const focus = [...root.querySelectorAll('[data-stats]')].find(el=>
      el.dataset.stats===anchor.dataset.stats && el.dataset.key===anchor.dataset.key);
    next.scrollTop=top;
    next.scrollLeft=left;
    if (focus && scroller.contains(anchor)) next.scrollTop+=focus.getBoundingClientRect().top-y;
    state.scroll=next.scrollTop;
    if (focus && action!=='earlier') focus.focus({preventScroll:true});
  }

  async function copyResult(button) {
    const text = button.closest('.ts-call').querySelector('pre').textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent='已复制';
    } catch {
      button.textContent='复制失败';
    }
    setTimeout(()=>button.textContent='复制',1600);
  }

  document.addEventListener('click',event=>{
    const root = event.target.closest('.tw-stats');
    if (!root) return;
    const control = event.target.closest('[data-stats]') ||
      event.target.closest('.ts-step,.ts-turn')?.querySelector('[data-stats]');
    if (!control || (!event.target.closest('button') && !getSelection().isCollapsed)) return;
    if (control.dataset.stats==='copy') copyResult(control);
    else update(root,control);
  });
  document.addEventListener('scroll',event=>{
    const scroller = event.target;
    if (!scroller.isConnected || !scroller.matches?.('.ts-scroll')) return;
    const up = scroller.scrollTop<state.scroll;
    state.scroll=scroller.scrollTop;
    state.left=scroller.scrollLeft;
    if (!up || scroller.scrollTop>0) return;
    const earlier = scroller.querySelector('[data-stats="earlier"]');
    if (earlier) update(scroller.closest('.tw-stats'),earlier);
  },true);

  return {render,reset};
})();
