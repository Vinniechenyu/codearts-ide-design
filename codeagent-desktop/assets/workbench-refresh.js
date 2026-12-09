const workbenchRefresh = (() => {
  const frequencies=['单次','每小时','每天','每个工作日','每周','每月','Cron'];
  function settings(board) {
    return {enabled:board.kind==='custom',frequency:'每天',time:'09:00',date:'',minute:0,weekday:1,monthday:1,cron:'0 9 * * *',...board.refreshSettings,model:desktopModels.resolve(board.refreshSettings?.model).id};
  }

  function cronValues(field,min,max) {
    const values=new Set();
    for (const part of field.split(',')) {
      const match=/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(part);
      if (!match) return null;
      const [,base,end,stepText]=match;
      const first=base==='*'?min:Number(base), last=end!==undefined?Number(end):base==='*'||stepText?max:first, step=Number(stepText || 1);
      if (first<min || first>last || last>max || !Number.isSafeInteger(step) || step<1 || (base==='*' && end!==undefined)) return null;
      for (let i=first;i<=last;i+=step) values.add(i);
    }
    return [...values].sort((a,b)=>a-b);
  }

  function nextRun(cfg,after) {
    if (!cfg.enabled) return null;
    if (cfg.frequency==='单次') {
      const time=new Date(cfg.date+'T'+cfg.time).getTime();
      return time>after?time:null;
    }
    const [hour,minute]=cfg.time.split(':').map(Number);
    const clock=minute+' '+hour;
    const expression={'每小时':cfg.minute+' * * * *','每天':clock+' * * *','每个工作日':clock+' * * 1-5','每周':clock+' * * '+cfg.weekday,'每月':clock+' '+cfg.monthday+' * *',Cron:cfg.cron}[cfg.frequency];
    const fields=(expression || '').trim().split(/\s+/);
    if (fields.length!==5) return null;
    const ranges=[[0,59],[0,23],[1,31],[1,12],[0,7]].map(([min,max],i)=>cronValues(fields[i],min,max));
    if (ranges.some(range=>!range)) return null;
    const [minutes,hours,days,months,weekdays]=ranges, day=new Date(after);
    day.setHours(0,0,0,0);
    const lastYear=day.getFullYear()+8;
    for (;day.getFullYear()<=lastYear;day.setDate(day.getDate()+1)) {
      if (!months.includes(day.getMonth()+1)) continue;
      const dom=days.includes(day.getDate()), dow=weekdays.includes(day.getDay()) || (day.getDay()===0 && weekdays.includes(7));
      if (!(fields[2].startsWith('*') || fields[4].startsWith('*') ? dom && dow : dom || dow)) continue;
      for (const h of hours) for (const m of minutes) {
        const time=new Date(day);
        time.setHours(h,m);
        if (time.getHours()===h && time.getTime()>after) return time.getTime();
      }
    }
    return null;
  }

  function show(board,onSave) {
    const cfg=settings(board), dialog=document.createElement('dialog');
    const options=choices=>choices.map(([value,label])=>`<option value="${esc(String(value))}">${esc(label)}</option>`).join('');
    const select=(name,label,choices)=>`<label>${label}<select name="${name}">${options(choices)}</select></label>`;
    const models=[...desktopModels.modes,...desktopModels.endpoints.filter(m=>desktopModels.visible(m.name)||m.id===cfg.model)].map(m=>[m.id,m.source?m.name+' · '+m.source:m.name]);
    const weekdays=[1,2,3,4,5,6,0].map(n=>[n,'星期'+'日一二三四五六'[n]]);
    dialog.className='board-pop task-action-dialog pb-dialog pb-refresh-dialog';
    dialog.setAttribute('aria-labelledby','pb-refresh-title');
    dialog.innerHTML=`<form><header><h2 id="pb-refresh-title">刷新设置</h2><button type="button" class="iconbtn" data-cancel aria-label="关闭">${ic('x',16)}</button></header>
      <label class="pb-refresh-toggle">启用定时刷新<input type="checkbox" role="switch" name="enabled"></label>
      <fieldset>${select('frequency','执行频率',frequencies.map(f=>[f,f]))}
        <label data-for="单次">执行日期<input type="date" name="date" required></label>
        <div data-for="每小时">${select('minute','执行分钟',Array.from({length:60},(_,i)=>[i,'第 '+i+' 分钟']))}</div>
        <div data-for="每周">${select('weekday','执行日',weekdays)}</div>
        <div data-for="每月">${select('monthday','执行日期',Array.from({length:31},(_,i)=>[i+1,(i+1)+' 日']))}</div>
        <label data-for="Cron">Cron 表达式<input name="cron" required placeholder="0 9 * * *"><small>依次填写分、时、日、月、星期。</small></label>
        <label data-for="单次 每天 每个工作日 每周 每月">执行时间<input type="time" name="time" required></label>
      </fieldset>${select('model','刷新执行模型',models)}
      <p class="pb-refresh-hint">手动和定时刷新使用同一模型。定时刷新在本地页面打开期间执行。</p>
      <footer><button type="button" class="btn sec" data-cancel>取消</button><button type="submit" class="btn pri">保存</button></footer></form>`;
    document.body.append(dialog);
    const form=dialog.querySelector('form'), fields=form.elements, timing=form.querySelector('fieldset');
    for (const name of Object.keys(cfg)) if (fields.namedItem(name) && name!=='enabled') fields.namedItem(name).value=cfg[name];
    fields.enabled.checked=cfg.enabled;
    function updateFields() {
      timing.disabled=!fields.enabled.checked;
      for (const group of timing.querySelectorAll('[data-for]')) {
        group.hidden=!group.dataset.for.split(' ').includes(fields.frequency.value);
        group.querySelector('input,select').disabled=group.hidden;
      }
    }
    form.oninput=()=>{fields.date.setCustomValidity('');fields.cron.setCustomValidity('');updateFields();};
    form.onclick=e=>{if (e.target.closest('[data-cancel]')) dialog.close();};
    form.onsubmit=e=>{
      e.preventDefault();
      const value={enabled:fields.enabled.checked,frequency:fields.frequency.value,model:fields.model.value,
        time:fields.time.value || cfg.time,date:fields.date.value,minute:Number(fields.minute.value),weekday:Number(fields.weekday.value),monthday:Number(fields.monthday.value),cron:fields.cron.value.trim()};
      if (value.enabled && nextRun(value,Date.now())===null) {
        const invalid=value.frequency==='单次'?fields.date:fields.cron;
        invalid.setCustomValidity(value.frequency==='单次'?'请选择将来的执行时间。':'请输入有可执行时间的五段 Cron 表达式。');
        invalid.reportValidity();return;
      }
      if (onSave(value)) dialog.close();
    };
    dialog.onclose=()=>dialog.remove();
    updateFields();dialog.showModal();
  }

  return {settings,nextRun,show};
})();
