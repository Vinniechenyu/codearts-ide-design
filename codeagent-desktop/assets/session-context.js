/* The demo shares request IDs, Token totals and durations across Overview,
   Trace and Context. Category counts are illustrative, not tokenizer results. */
const taskSessionContext = (() => {
  const names = ['系统提示词','工具定义','用户消息','注入上下文','技能','历史回复','工具结果'];
  const num = n => n.toLocaleString('en-US');
  const total = values => values.reduce((a,b)=>a+b,0);
  const signed = n => (n>0 ? '+' : n<0 ? '−' : '')+num(Math.abs(n));
  const short = n => n>=1e6 ? (n/1e6).toFixed(2)+'M' : n>=1000 ? +(n/1000).toFixed(1)+'K' : String(n);
  const time = n => n>=60 ? Math.floor(n/60)+'m '+Math.floor(n%60)+'s' : n<1 ? Math.round(n*1000)+' ms' : +n.toFixed(2)+' s';
  const pct = (n,max) => (n*100/(max||1)).toFixed(1)+'%';
  const attr = text => esc(String(text)).replaceAll('"','&quot;');
  const dot = i => `<i class="cx-dot" style="--ink:var(--cx-${i})"></i>`;
  const difference = (parts,prev) => parts.map((n,i)=>n-(prev?.[i]||0));

  // The task summary groups these same categories under rules, files and other.
  function budget(compressed) {
    const parts = compressed ? [4000,5000,1000,4000,2000,2000,18000] : [4000,6000,1000,9000,3000,7000,38000];
    const capacity=200000, used=total(parts), unit=capacity/100;
    return {parts,capacity,used,reserve:20000,output:16000,pct:used/unit,
      segRules:(parts[0]+parts[3]+parts[4])/unit,segFiles:parts[6]/unit,segOther:(parts[1]+parts[2]+parts[5])/unit};
  }

  // Input snapshot *before* each of the 29 QA calls. Only recorded events are
  // marked as compression/injection. A drop on its own is not a compression.
  function checkSnapshots() {
    const out=[];
    let reply=0,results=0;
    for(let i=0;i<29;i++){
      if(i){
        // The previous step's output first appears in this request.
        const previous=out[i-1];
        previous.replyCost=58+i%5*6;
        previous.resultCost=i===16 ? 3490 : 75+i*31%91;
        reply+=previous.replyCost;
        results+=previous.resultCost;
      }
      let event;
      if(i===6)event={label:'技能注入',text:'加载交互回归检查，增加 420 Token'};
      if(i===16)event={label:'工具结果',text:'提示词填充测试返回调试快照，增加 3,490 Token'};
      if(i===19){
        event={label:'上下文压缩',text:`将早期回复和工具结果整理为 700 Token 摘要，回收 ${num(reply+results-158-205-700)} Token`};
        reply=158;
        results=205;
      }
      const parts=[640,780,240,i>=19?1060:360,i>=6?420:0,reply,results];
      out.push({parts,total:total(parts),event,retained:i>=19 ? i-17 : i,
        summary:i>=19 ? '第 1–17 步已完成输入触发、推荐排序、键盘切换和提示词填充检查，8 项用例均通过。按 Tab 采纳推荐后，光标后的文字保持不变。后续检查偏好设置、任务完成与会话衔接。' : ''});
    }
    return out;
  }

  function estimate(input,previous) {
    const base = [510,680,160,440,0];
    const rest = Math.min(input*.65,Math.max(0,input-total(base)));
    const fixed = base.map(n=>Math.floor((input-rest)*n/total(base)));
    const remaining=input-total(fixed);
    if(!previous)fixed[3]+=remaining;
    const history=previous ? remaining : 0;
    const reply=previous?.tools.length ? Math.min(Math.round(rest*.58),previous.parts[5]+previous.call.tok) : history;
    return [...fixed,reply,history-reply];
  }

  function requests(events,agents) {
    const all=[], byTurn=new Map(), byAgent=new Map(), byBranch=new Map();
    let messages=[];
    for(const call of events) {
      if(call.role==='user')messages=[...messages,call];
      if(call.role==='tool'){
        const owner=byTurn.get(call.turn);
        if(owner)owner.tools.push(call);
        continue;
      }
      if(call.role!=='assistant')continue;
      const agent=call.agent||'main', prev=byAgent.get(agent);
      // Parallel workflow steps can use the same agent. Keep their inputs separate.
      const branch=JSON.stringify([agent,call.wfStep]);
      const prior=byBranch.get(branch);
      const parts=call.context?.parts || estimate(call.inputTok,prior);
      const past=prior ? [prior,...prior.past] : [];
      if(call.context?.retained!=null)past.splice(call.context.retained);
      const row={call,agent,messages,past,name:agents[agent]?.name||agent,parts,delta:difference(parts,prev?.parts),
        index:all.length+1,step:(byTurn.get(call.turn)?.step||0)+1,tools:[],event:call.context?.event};
      if(!all.length)row.event={label:'初始输入',text:'加载系统提示词、工具定义与任务信息'};
      else if(!prev)row.event={label:'智能体启动',text:row.name+' 开始执行'};
      all.push(row);
      byTurn.set(call.turn,row);
      byAgent.set(agent,row);
      byBranch.set(branch,row);
    }
    return all;
  }

  // A turn is a snapshot of the final request, not the sum of its prompts.
  function byTurn(all) {
    const turns = new Map();
    for(const row of all){
      const last=turns.get(row.call.turn);
      turns.set(row.call.turn,{...row,elapsed:(last?.elapsed||0)+row.call.dur,
        event:row.event||last?.event, eventIndex:row.event?row.index:last?.eventIndex});
    }
    const previous=new Map();
    return [...turns.values()].sort((a,b)=>a.call.turn-b.call.turn).map(row=>{
      const delta=difference(row.parts,previous.get(row.agent));
      previous.set(row.agent,row.parts);
      return {...row,delta};
    });
  }

  function ring(title,labels,values,inks,format,unit,caption) {
    const sum=total(values), pick=values.map((v,i)=>i).filter(i=>values[i]>0);
    let offset=0;
    const arcs=pick.map(i=>{
      const ratio=values[i]/sum*100;
      const line=`<circle cx="60" cy="60" r="50" pathLength="100" stroke="var(--cx-${inks[i]})"
        stroke-dasharray="${Math.max(ratio-.34,ratio*.85)} 100" stroke-dashoffset="-${offset}"
        data-slice="${i}" />`;
      offset+=ratio;
      return line;
    }).join('');
    const legend=pick.map(i=>`<li data-slice="${i}" tabindex="0" data-amount="${pct(values[i],sum)}" data-name="${labels[i]}"
      title="${labels[i]} · ${unit==='Token'?num(values[i])+' Token':values[i].toFixed(2)+' s'} · ${pct(values[i],sum)}">
      ${dot(inks[i])}<span>${labels[i]}</span><b>${format(values[i])}</b><small>${pct(values[i],sum)}</small></li>`).join('');
    return `<section class="cx-card cx-ring ${unit==='Token'?'cx-token':'cx-time'}">
      <div class="cx-title"><h3>${title}</h3><small>${caption}</small></div>
      <div class="cx-ring-content">
        <div class="cx-pie">
          <svg viewBox="0 0 120 120" aria-hidden="true">${arcs}</svg>
          <div data-amount="${format(sum)}" data-name="${unit}"><strong>${format(sum)}</strong><small>${unit}</small></div>
        </div>
        <ul>${legend}</ul>
      </div>
    </section>`;
  }

  // Use the same per-request categories for the dashboard and the open session.
  // The dashboard needs the input series and peak ID, not the full trace.
  function usage(all) {
    const tokens=Array(names.length+1).fill(0);
    let cached=0,waiting=0,generate=0,tools=0,toolCount=0,peak=0,peakId;
    for(const {call,parts,tools:calls} of all){
      parts.forEach((n,i)=>tokens[i]+=n);
      tokens[names.length]+=call.tok;
      cached+=call.cacheRead;
      const first=parseFloat(call.ttft)||0;
      waiting+=first;
      generate+=call.dur-first;
      tools+=total(calls.map(t=>t.dur));
      toolCount+=calls.length;
      if(call.inputTok>peak){peak=call.inputTok;peakId=call.id;}
    }
    return {tokens,timing:[waiting,generate,tools],cached,models:all.length,toolCount,peak,peakId,
      inputs:all.map(r=>r.call.inputTok)};
  }

  function rings({tokens,timing},tokenCaption,timeCaption) {
    return ring('Token 构成',[...names,'模型输出'],tokens,[0,1,2,3,4,5,6,7],short,'Token',tokenCaption)
      +ring('耗时构成',['首 Token 等待','模型生成','工具执行'],timing,[5,6,1],time,'累计用时',timeCaption);
  }

  function dashboard(sessions) {
    const sum=key=>total(sessions.map(s=>s.context[key]));
    const combine=key=>sessions[0].context[key].map((_,i)=>total(sessions.map(s=>s.context[key][i])));
    if(!sum('models'))return '';
    return rings({tokens:combine('tokens'),timing:combine('timing')},'分类估算',
      num(sum('models'))+' 次模型请求 · '+num(sum('toolCount'))+' 次工具调用');
  }

  function summary(all,compressed) {
    const counts=usage(all);
    const b=budget(compressed);
    const cells=[...b.parts,b.capacity-b.used-b.reserve-b.output,b.reserve,b.output];
    const types=[...names,'可用空间','压缩预留','输出预留'];
    const style=i=>`--ink:var(--cx-${i<7?i:'s'+i})`;
    const tip=i=>`${types[i]} · ${num(cells[i])} Token · ${pct(cells[i],b.capacity)}`;
    return `${rings(counts,'会话累计 · 分类估算',all[0].call.wfStep ? '并行调用分别计时' : counts.models+' 次模型请求 · '+counts.toolCount+' 次工具调用')}
      <section class="cx-card cx-window">
        <div class="cx-title"><h3>当前上下文</h3><b>${b.pct}%</b><small>${short(b.used)} / ${short(b.capacity)} Token</small>
          <span class="cx-flex"></span><small>可用 ${short(cells[7])}</small></div>
        <div class="cx-meter" aria-label="上下文占用 ${b.pct}%">
          ${cells.map((n,i)=>`<span data-slice="${i}" title="${tip(i)}" style="${style(i)};flex:${n}"></span>`).join('')}
        </div>
        <div class="cx-keys">${cells.map((n,i)=>i===7?'':`<span tabindex="0" data-slice="${i}" title="${tip(i)}">
          <i class="cx-dot" style="${style(i)}"></i>${types[i]} <b>${short(n)}</b></span>`).join('')}</div>
      </section>`;
  }

  let data, state;
  const watchSize = new ResizeObserver(([entry])=>{
    const root=entry.target;
    if(!root.isConnected || !data)watchSize.unobserve(root);
    else if(root.clientWidth)revealPoint(root);
  });
  function reset(requestId) {
    watchSize.disconnect();
    data=null;
    state={level:'step',mode:'total',area:false,duration:true,selected:null,requestId,filter:'全部'};
  }
  reset();

  function scale(values) {
    const peaks=values.map(v=>total(v.filter(n=>n>0)));
    const drops=values.map(v=>-total(v.filter(n=>n<0)));
    const high=Math.max(...peaks,1),low=Math.max(...drops);
    const rough=(high+low)/5, factor=10**Math.floor(Math.log10(rough));
    const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*factor>=rough)*factor;
    const max=Math.ceil(high/step)*step,min=-Math.ceil(low/step)*step;
    return {ticks:Array.from({length:Math.round((max-min)/step)+1},(_,i)=>max-i*step),
      y:n=>100*(max-n)/(max-min)};
  }

  function segment(key,label,options) {
    return `<div class="tw-trace-modes" role="group" aria-label="${label}">${options.map(([v,text])=>`<button type="button"
      class="tw-trace-mode ${state[key]===v?'on':''}" data-cx="${key}" data-key="${v}" aria-pressed="${state[key]===v}">${text}</button>`).join('')}</div>`;
  }
  const isTurn=()=>state.level==='turn';
  const stamp=r=>`第 ${r.call.turn} 轮 · 第 ${r.step} 步`;
  const label=r=>isTurn()?'第 '+r.call.turn+' 轮':'请求 '+r.index;
  const deltaMode=()=>state.mode==='delta';
  const spanTime=r=>r.elapsed||r.call.dur;

  // Stacked bars and the fitted overview share the same positive/negative
  // baselines. Keep both sides of a mixed change visible.
  function chart(rows) {
    const values=rows.map(r=>deltaMode()?r.delta:r.parts);
    const {ticks,y}=scale(values);
    const maxTime=Math.ceil(Math.max(...rows.map(spanTime)))||1;
    const n=rows.length, dx=100/n;
    const x=i=>(i+.5)*dx;
    const grid=ticks.map(v=>`<span class="cx-grid ${v===0?'baseline':''}" style="top:${y(v)}%"><b>${v<0?'−':''}${short(Math.abs(v))}</b></span>`).join('');
    const times=state.duration ? [0,1,2].map(k=>`<span class="cx-seconds" style="top:${50*k}%">${maxTime*(1-k/2)}s</span>`).join('') : '';
    const bands=names.map((_,k)=>[1,-1].map(sign=>{
      const range=values.map(parts=>{
        const part=v=>sign>0 ? Math.max(0,v) : Math.min(0,v);
        const from=total(parts.slice(0,k).map(part)),to=from+part(parts[k]);
        return [y(from),y(to)];
      });
      if(range.every(([a,b])=>a===b))return '';
      const attr=`fill="var(--cx-${k})" data-layer="${k}"`;
      if(state.area) {
        const line=j=>[`0,${range[0][j]}`,...range.map((r,i)=>`${x(i)},${r[j]}`),`100,${range.at(-1)[j]}`];
        return `<polygon points="${[...line(0),...line(1).reverse()].join(' ')}" ${attr}/>`;
      }
      const w=Math.min(4,dx*.76);
      return `<g ${attr}>${range.map(([a,b],i)=>a===b?'':`<rect x="${x(i)-w/2}" y="${Math.min(a,b)}" width="${w}" height="${Math.abs(b-a)}"/>`).join('')}</g>`;
    }).join('')).join('');
    // Separate the duration curve from both light and dark bands as it crosses them.
    const points=state.duration && rows.map((r,i)=>`${x(i)},${100-100*spanTime(r)/maxTime}`).join(' ');
    const line=state.duration ? `<g class="cx-duration" fill="none" stroke-linejoin="round">
      <polyline points="${points}" stroke="var(--cx-panel)" stroke-opacity=".8" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
      <polyline points="${points}" stroke="var(--cx-line)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
    </g>` : '';
    const stride=Math.max(1,Math.ceil(n/10));
    const hits=rows.map((r,i)=>{
      const caption=`${stamp(r)}，${num(r.call.inputTok)} Token，增量 ${signed(total(r.delta))}，模型用时 ${time(spanTime(r))}`;
      const mark=r.event && !['智能体启动','初始输入'].includes(r.event.label);
      const tick=i===n-1 || (i%stride===0 && n-1-i>=stride*.7);
      return `<button type="button" data-cx="point" data-key="${i}" class="cx-col" aria-label="${caption}"
        tabindex="${r===state.selected?0:-1}" aria-pressed="${r===state.selected}" style="left:${i*dx}%;width:${dx}%">
        ${mark?`<i class="cx-marker" data-kind="${r.event.label}" title="${attr(r.event.text)}">
          <span data-cx="event" data-key="${(r.eventIndex||r.index)-1}">${({'技能注入':'技能','工具结果':'工具','上下文压缩':'压缩'})[r.event.label]}</span></i>`:''}
        ${state.duration?`<i class="cx-sample" style="top:${100-100*spanTime(r)/maxTime}%"></i>`:''}
        ${tick?`<span class="cx-xtick">${isTurn()?r.call.turn:r.index}</span>`:''}
        <span class="cx-tip">${label(r)} · ${deltaMode()?signed(total(r.delta)):num(r.call.inputTok)} Token${state.duration?' · '+time(spanTime(r)):''}</span>
      </button>`;
    }).join('');
    return `<div class="cx-bounds ${state.duration?'dual':''}">
      <div class="cx-axis"><span>${deltaMode()?'增量':'输入'} Token</span><span>${state.duration?'模型用时':''}</span></div>
      <div class="cx-scale">${grid}${times}</div>
      <div class="cx-scroll scroll"><div class="cx-plot" style="--minwidth:${state.area?0:n*14}px">
        <div class="cx-frame"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${bands}${line}</svg>${hits}</div>
      </div></div>
    </div>`;
  }

  // Use the same prompts, schemas and tool outputs as Trace. Item sizes are
  // estimates within the selected input, separate from tool execution costs.
  function groups(row) {
    const {call,past,parts}=row;
    const inputs=data.inputs.map(s=>s.id==='runtime'
      ? {title:'运行环境',text:s.text,weight:180}
      : {title:'任务范围',text:call.scopeText||s.text,weight:180});
    if(call.context?.summary)inputs.unshift({title:'前序对话摘要',text:call.context.summary,weight:700});
    return [
      data.system ? [{text:data.system.text}] : [],
      data.tools,
      row.messages.map(m=>({text:m.text,title:m.started,weight:m.text.length})),
      inputs,
      parts[4] ? [{title:'交互回归检查',text:'按场景定位实现和测试文件，分别执行正常与边界用例。\n\n检查输入触发、推荐排序、键盘切换和 Tab 填充。确认关闭推荐后不再提示，并验证任务完成后的推荐与会话衔接。记录失败用例、执行命令和返回结果。'}] : [],
      past.map(r=>({title:stamp(r),text:r.call.text,source:r.call,weight:r.call.context?.replyCost||r.call.tok})),
      past.flatMap(r=>r.tools.map(t=>({title:t.tool,text:t.content||t.result,source:t,origin:stamp(r),
        weight:r.call.context?.resultCost||t.toolTokens})))
    ];
  }

  function entryBody(item) {
    const {text,schema,source,origin}=item;
    const result=source?.role==='tool';
    const lines=text ? text.split('\n').length : 0;
    const args=source?.args && data.json(JSON.parse(source.args));
    const status={ok:'成功',warn:'失败',wait:'待确认'};
    const body=`<pre>${esc(text||'')}</pre>`;
    if(schema)return body+data.json(schema);
    if(!source)return body;
    const link=`<button type="button" class="cx-source" data-act="twObsStep" data-v="${attr(source.id)}"
      aria-label="查看轨迹 · ${attr(origin||item.title)}">${origin||'查看轨迹'}${ic('chev',12)}</button>`;
    if(!result)return body+(args?`<small>${esc(source.tool)}</small>${args}`:'')+link;
    return `<div class="cx-entry-meta"><span class="${source.status==='warn'?'err':source.status}">${status[source.status]}</span>${link}</div>
      ${args||''}<small>结果 · ${lines} 行</small>${body}`;
  }

  function entries(row,k) {
    const items=groups(row)[k];
    if(!items.length)return `<div class="cx-empty">本次输入中没有${names[k]}</div>`;
    if(items.length===1){
      const item=items[0];
      return `<div class="cx-body">${item.title && k!==2 ? `<b>${esc(item.title)}</b>` : ''}${entryBody(item)}</div>`;
    }
    const sum=total(items.map(item=>item.weight||1));
    let used=0;
    return `<label class="cx-search">${ic('search',13)}<input type="search" placeholder="搜索${names[k]}" aria-label="搜索${names[k]}"></label>
      ${items.map(item=>{
        const before=Math.round(used/sum*row.parts[k]);
        used+=item.weight||1;
        const count=Math.round(used/sum*row.parts[k])-before;
        const hint=item.origin ? Object.values(JSON.parse(item.source.args)).join(' ') : item.text;
        return `<details class="cx-entry" name="cx-entry">
          <summary>${ic('chev',12)}<b>${esc(item.title)}</b><span title="${attr(hint)}">${esc(hint)}</span>
          <small title="约 ${num(count)} Token">${num(count)}</small></summary>
          <div class="cx-body">${entryBody(item)}</div>
        </details>`;
      }).join('')}<div class="cx-empty" hidden>没有匹配的内容</div>`;
  }

  function detail(row) {
    const {call,parts,delta}=row;
    const change=total(delta), width=Math.max(...parts,1);
    const content=groups(row);
    return `<div class="cx-title"><h3>上下文浏览器</h3>
      <button type="button" class="cx-link" data-act="twObsStep" data-v="${attr(call.id)}">查看轨迹${ic('chev',13)}</button></div>
      <div class="cx-request">${stamp(row)} · <span>${esc(row.name)}</span> · ${call.started.slice(0,8)} · ${time(call.dur)}</div>
      <div class="cx-totals"><strong>${num(call.inputTok)}</strong> Token <span class="${change<0?'cx-down':'cx-up'}">${signed(change)}</span>
        <div class="cx-desc" title="${attr(call.text)}">${esc(call.text)}</div></div>
      <div class="cx-metrics"><span>输入构成</span><span>Token</span><span>增量</span></div>
      <div class="cx-breakdown scroll">
        ${parts.map((value,k)=>`<details class="cx-category" name="cx-category" data-category="${k}">
          <summary title="${names[k]} · ${num(value)} Token · ${pct(value,call.inputTok)}">
            ${ic('chev',13)}${dot(k)}<b>${names[k]}${content[k].length>1?` <small>(${content[k].length})</small>`:''}</b>
            <i class="cx-mini"><i style="background:var(--cx-${k});width:${100*value/width}%"></i></i>
            <span>${num(value)}</span><span class="${delta[k]<0?'cx-down':delta[k]>0?'cx-up':''}">${delta[k]?signed(delta[k]):'—'}</span>
          </summary><div class="cx-items"></div>
        </details>`).join('')}
      </div>`;
  }

  document.addEventListener('toggle',e=>{
    const el=e.target;
    if(!el.matches('.cx-category,.cx-entry') || !data)return;
    const list=el.closest('.cx-breakdown');
    if(!list)return;
    if(el.matches('.cx-category')){
      el.querySelector('.cx-items').innerHTML=el.open ? entries(state.selected,+el.dataset.category) : '';
      if(el.open)list.scrollTop=el.offsetTop;
    }else if(el.open){
      const category=el.closest('.cx-category');
      el.dataset.returnTop=list.scrollTop;
      list.scrollTop=category.offsetTop+el.offsetTop-category.querySelector('summary').offsetHeight;
    }else if(!list.querySelector('.cx-entry[open]')){
      list.scrollTop=Number(el.dataset.returnTop);
    }
  },true);

  document.addEventListener('input',e=>{
    if(!e.target.matches('.cx-search input'))return;
    const items=e.target.closest('.cx-items'), q=e.target.value.trim().toLowerCase();
    let matches=0;
    for(const entry of items.querySelectorAll('.cx-entry')){
      entry.hidden=!entry.textContent.toLowerCase().includes(q);
      if(!entry.hidden)matches++;
    }
    items.querySelector('.cx-empty').hidden=matches>0;
  });

  function graph() {
    const {rows}=data;
    const {selected,duration,area}=state;
    const modes=segment('level','时间线粒度',[['step','步骤'],['turn','轮次']])+segment('mode','Token 统计方式',[['total','总量'],['delta','增量']]);
    const controls=`<button type="button" class="cx-toggle" data-cx="area" aria-pressed="${area}" title="以连续色带显示全程">${ic('expand',13)}全景</button>
      <button type="button" class="cx-toggle" data-cx="duration" aria-pressed="${duration}"><i class="cx-line-key"></i>用时</button>`;
    return `<section class="cx-card cx-graph">
        <div class="cx-bar"><h3>上下文时间线</h3><div class="cx-switches">${modes}${controls}</div></div>
        <div class="cx-keys">${names.map((name,k)=>`<span data-layer-key="${k}" tabindex="0">${dot(k)}${name}</span>`).join('')}</div>
        ${chart(rows)}
        <div class="cx-brief"><span>${isTurn()?rows.length+' 轮':rows.length+' 步'}</span>
          <span>${deltaMode()?'对比同一智能体上次输入，首次计全量':isTurn()?'每轮最后一次请求的输入':'每步一次模型请求'}</span>
          <span class="cx-flex"></span>
          <button type="button" data-cx="prev" aria-label="上一个数据点" ${selected===rows[0]?'disabled':''}>${ic('chev',13)}</button>
          <span class="cx-index">${label(selected)}</span>
          <button type="button" data-cx="next" aria-label="下一个数据点" ${selected===rows.at(-1)?'disabled':''}>${ic('chev',13)}</button></div>
      </section>`;
  }

  function history() {
    const {selected}=state;
    return `<div class="cx-history">
      ${graph()}
      <aside class="cx-card cx-inspect" aria-label="上下文浏览器"><div class="cx-reading" data-row="${selected.index}">${detail(selected)}</div></aside>
    </div>`;
  }

  function eventsCard() {
    const events=data.all.filter(r=>r.event);
    const filters=['全部',...new Set(events.map(r=>r.event.label))];
    const subset=events.filter(r=>state.filter==='全部'||r.event.label===state.filter);
    return `<section class="cx-card cx-events">
      <div class="cx-bar"><h3>上下文事件 <small>${events.length}</small></h3>
        <div class="cx-filters">${filters.map(key=>`<button type="button" data-cx="filter" data-key="${key}" aria-pressed="${key===state.filter}">${key}</button>`).join('')}</div>
      </div>
      ${subset.map(r=>`<button class="cx-event" type="button" data-cx="event" data-key="${r.index-1}" aria-pressed="${r.call.id===state.selected.call.id}">
        <time>${r.call.started.slice(0,8)}</time>
        <b data-kind="${r.event.label}">${r.event.label}</b>
        <span>${esc(r.event.text)}</span><small>${stamp(r)}</small>${ic('chev',14)}
      </button>`).join('')}
    </section>`;
  }
  function render(events,agents,compressed,{tools=[],json}={}) {
    const all=requests(events,agents);
    if(!all.length)return {summary:'',detail:''};
    const rows=isTurn()?byTurn(all):all;
    data={all,rows,json,system:events.find(e=>e.role==='system'),inputs:events.filter(e=>e.role==='context'),
      tools:tools.map(t=>({title:t.name,text:t.description,schema:t.schema,weight:JSON.stringify(t.schema).length}))};
    state.selected=rows.find(r=>r.call.id===(state.selected?.call.id ?? state.requestId)) || rows.find(r=>r.event?.label==='工具结果') || rows.at(-1);
    if(!all.some(r=>r.event?.label===state.filter))state.filter='全部';
    watchSize.disconnect();
    requestAnimationFrame(()=>{
      const root=document.querySelector('.tw-context');
      if(data && root)watchSize.observe(root);
    });
    return {summary:summary(all,compressed),detail:history()+eventsCard()};
  }

  function preview(root,row) {
    const pane=root.querySelector('.cx-inspect');
    // Keep the pinned browser's open entries, search and scroll position on hover.
    const reading=pane.querySelector('.cx-reading');
    pane.querySelector('.cx-peek')?.remove();
    if(row!==state.selected){
      pane.insertAdjacentHTML('afterbegin',`<div class="cx-peek" inert>${detail(row)}</div>`);
    }else if(+reading.dataset.row!==row.index){
      reading.dataset.row=row.index;
      reading.innerHTML=detail(row);
    }
  }
  function revealPoint(root) {
    const current=root.querySelector('.cx-col[aria-pressed="true"]');
    if(!current)return;
    const scroller=current.closest('.cx-scroll');
    const bounds=current.getBoundingClientRect(), viewport=scroller.getBoundingClientRect();
    if(bounds.left<viewport.left+12 || bounds.right>viewport.right-12)
      scroller.scrollLeft+=bounds.left-viewport.left-(viewport.width-bounds.width)/2;
  }

  function focusPoint(root,moveFocus=false) {
    const index=data.rows.indexOf(state.selected);
    const cells=root.querySelectorAll('.cx-col');
    cells.forEach((cell,i)=>{
      cell.setAttribute('aria-pressed',i===index);
      cell.tabIndex=i===index?0:-1;
    });
    const current=cells[index];
    revealPoint(root);
    root.querySelector('[data-cx="prev"]').disabled=index===0;
    root.querySelector('[data-cx="next"]').disabled=index===cells.length-1;
    root.querySelector('.cx-index').textContent=label(state.selected);
    root.querySelectorAll('.cx-event').forEach(button=>{
      button.setAttribute('aria-pressed',data.all[button.dataset.key].call.id===state.selected.call.id);
    });
    preview(root,state.selected);
    if(moveFocus)current.focus({preventScroll:true});
  }

  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-cx]');
    const root=button?.closest('.tw-context');
    if(!root || !data)return;
    const {cx,key}=button.dataset;
    if(cx==='filter'){
      state.filter=key;
      root.querySelector('.cx-events').outerHTML=eventsCard();
    }else if(['point','prev','next'].includes(cx)){
      const index=cx==='point' ? +key : data.rows.indexOf(state.selected)+(cx==='prev'?-1:1);
      state.selected=data.rows[index];
      focusPoint(root,cx==='point' && !e.detail);
      return;
    }else{
      const original=state.selected;
      if(cx==='mode')state.mode=key;
      if(cx==='duration'||cx==='area')state[cx]=!state[cx];
      if(cx==='level'){
        state.level=key;
        data.rows=isTurn()?byTurn(data.all):data.all;
        state.selected=data.rows.find(r=>isTurn()?r.call.turn===original.call.turn:r.call.id===original.call.id);
      }
      if(cx==='event'){
        state.level='step';
        data.rows=data.all;
        state.selected=data.all[key];
      }
      const left=root.querySelector('.cx-scroll').scrollLeft;
      if(cx==='level'||cx==='event')root.querySelector('.cx-history').outerHTML=history();
      else root.querySelector('.cx-graph').outerHTML=graph();
      root.querySelector('.cx-scroll').scrollLeft=left;
      focusPoint(root,cx==='event'&&!e.detail);
      if(cx==='event'){
        root.querySelector('.cx-history').scrollIntoView({block:'start'});
        return;
      }
    }
    if(!e.detail)root.querySelector(`[data-cx="${cx}"]${key?'[data-key="'+key+'"]':''}`)?.focus({preventScroll:true});
  });
  document.addEventListener('keydown',e=>{
    const root=e.target.closest('.cx-col')?.closest('.tw-context');
    if(!root || !data)return;
    const i=data.rows.indexOf(state.selected);
    const index={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:data.rows.length-1}[e.key];
    if(index==null)return;
    e.preventDefault();
    state.selected=data.rows[Math.min(data.rows.length-1,Math.max(index,0))];
    focusPoint(root,true);
  });

  // Hover is transient. A click/keyboard selection survives pointer leave.
  function highlight(e,enter) {
    const item=e.target.closest('.cx-col,[data-slice],[data-layer-key]');
    const root=item?.closest('.tw-context');
    if(!root || (!data && !item.closest('.cx-ring')) || (e.relatedTarget && item.contains(e.relatedTarget)))return;
    const {slice,layerKey,key}=item.dataset;
    const category=layerKey ?? (item.closest('.cx-window,.cx-token') && +slice<names.length ? slice : null);
    if(category!=null){
      root.querySelectorAll('[data-layer]').forEach(el=>el.classList.toggle('cx-dim',enter && el.dataset.layer!==category));
      root.querySelectorAll('[data-layer-key]').forEach(el=>el.classList.toggle('cx-dim',enter && el.dataset.layerKey!==category));
    }
    if(slice!=null){
      const card=item.closest('.cx-card');
      card.querySelectorAll('[data-slice]').forEach(el=>{
        el.classList.toggle('cx-dim',enter && el.dataset.slice!==slice);
        el.classList.toggle('cx-focus',enter && el.dataset.slice===slice);
      });
      const center=card.querySelector('.cx-pie div');
      if(center){
        const value=enter ? card.querySelector(`li[data-slice="${slice}"]`) : center;
        center.querySelector('strong').textContent=value.dataset.amount;
        center.querySelector('small').textContent=value.dataset.name;
      }
    }else if(key!=null){
      const next=e.relatedTarget?.closest?.('.cx-col');
      if(!enter && next)return;
      if(enter){
        const tip=item.querySelector('.cx-tip');
        const box=item.closest('.cx-scroll').getBoundingClientRect();
        const cell=item.getBoundingClientRect();
        const center=cell.left+cell.width/2, width=tip.offsetWidth;
        const left=Math.max(box.left+3,Math.min(center-width/2,box.right-width-3));
        tip.style.setProperty('--shift',(left-center)+'px');
      }
      preview(root,enter ? data.rows[key] : state.selected);
    }
  }
  for(const type of ['pointerover','pointerout','focusin','focusout']){
    document.addEventListener(type,e=>highlight(e,type==='pointerover'||type==='focusin'));
  }
  return {render,reset,budget,checkSnapshots,dashboard,measure:events=>usage(requests(events,{}))};
})();
