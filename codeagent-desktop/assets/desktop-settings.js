const logLevels=['debug','info','warn','error'];
const sessionLimits=Array.from({length:10},(_,i)=>i+1);
function parallelSessionLimit() {
  const limit=Number(localStorage.getItem('codeagent.parallelSessionLimit'));
  return sessionLimits.includes(limit)?limit:3;
}
function clientLogLevel() {
  const level=localStorage.getItem('codeagent.logLevel');
  return logLevels.includes(level)?level:'info';
}
function clientLog(level,message) {
  if(logLevels.indexOf(level)>=logLevels.indexOf(clientLogLevel()))console[level]('[CodeAgent Desktop]',message);
}
const avatarColors=['#665276','#465d92','#796139','#935b41','#386a68','#4d6476'];
function settingsAvatarColor() {
  const color=localStorage.getItem('codeagent.avatarColor');
  return avatarColors.includes(color)?color:avatarColors[0];
}
function isComposerRecEnabled() {
  return localStorage.getItem('codeagent.rec.composer') !== 'off';
}
function isPostTaskRecEnabled() {
  return localStorage.getItem('codeagent.rec.postTask') !== 'off';
}
function openDesktopSettings(initial, {addSsh=false,fromModelMenu=false}={}) {
  const tabs=[['profile','个人资料','user'],['usage','订阅与用量','board'],['prefs','偏好设置','settings'],['keys','快捷键','term'],['general','通用设置','settings'],['models','模型管理','settings'],['remote','远程设备','remote-machine'],['archive','已归档','folder'],['about','关于','info']];
  const dialog=document.createElement('dialog');
  dialog.className='desktop-settings';
  dialog.setAttribute('aria-label','设置');
  dialog.innerHTML=`<nav><h2>设置</h2><small>个人</small>${tabs.map(([id,label,icon])=>(id==='general'?'<small>应用与数据</small>':'')+`<button data-tab="${id}">${ic(icon,16)}${label}</button>`).join('')}</nav><section></section><button class="settings-close" aria-label="关闭设置">${ic('x',18)}</button>`;
  const panel=dialog.querySelector('section');
  let policy=null, current=initial, showSshForm=addSsh, disposeRemote;
  function draw() {
    disposeRemote?.();
    disposeRemote=undefined;
    dialog.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===current)));
    if(dialog.open)dialog.querySelector('[aria-pressed=true][data-tab]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    let body='';
    if(current==='profile') {
      const color=localStorage.getItem('codeagent.avatarColor');
      const emoji=localStorage.getItem('codeagent.avatarIcon')==='emoji';
      body=`<p>头像与账号资料</p><div class="settings-row">${av('我','',38)}<b>Vinnie</b></div><h3>头像</h3><div class="settings-block"><div class="settings-pair"><b>背景色</b><button data-reset>恢复默认</button></div><div class="settings-colors">${avatarColors.map((c,i)=>`<button style="background:${c}" data-color="${c}" aria-label="${['紫色','靛蓝','琥珀','陶土','青绿','蓝灰'][i]}" aria-pressed="${color===c}"></button>`).join('')}</div><div class="settings-pair"><b>图标</b><div class="settings-avatar-options" role="group" aria-label="头像图标"><label><input type="radio" name="avatar" value="initial" ${!emoji?'checked':''}> 用户名首字符</label><label><input type="radio" name="avatar" value="emoji" ${emoji?'checked':''}> Emoji</label></div></div></div>`;
    } else if(current==='usage') {
      body='<h3>本月任务额度</h3><div class="settings-block"><b>3.4k / 5.0k</b><progress value="3400" max="5000"></progress><p>编程任务 2.1k · 通用任务 1.3k</p></div>';
    } else if(current==='prefs') {
      const themes=window.obsidianPrism.palettes;
      body=`<div class="settings-block"><label class="settings-pair">外观<select data-palette>${themes.map(p=>`<option value="${p.id}" ${window.obsidianPrism.getState().palette===p.id?'selected':''}>${p.name}</option>`).join('')}</select></label><label class="settings-pair">背景字符波纹<input type="checkbox" role="switch" data-glyph ${localStorage.getItem('codeagent.glyphs')!=='off'?'checked':''}></label></div>
        <h3>智能推荐</h3>
        <div class="settings-block">
          <label class="settings-pair settings-pair-copy"><span><b>输入框智能推荐</b><small>输入提示词时自动匹配技能与专家，支持 ← → 切换与 Tab 填充</small></span><input type="checkbox" role="switch" data-rec-composer ${isComposerRecEnabled()?'checked':''}></label>
          <label class="settings-pair settings-pair-copy"><span><b>任务完成后下一步推荐</b><small>任务交付后推荐相关技能、专家或后续指令，点击自动开启新会话</small></span><input type="checkbox" role="switch" data-rec-posttask ${isPostTaskRecEnabled()?'checked':''}></label>
        </div>`;
    } else if(current==='general') {
      const limit=parallelSessionLimit();
      body=`<h3>会话</h3>
        <div class="settings-block">
          <label class="settings-pair settings-pair-copy">
            <span><b>并行运行会话数量</b><small id="session-limit-hint">最多可设为 ${sessionLimits.length} 个。达到上限后，新会话将排队，有空位时自动开始。</small></span>
            <select data-session-limit aria-label="并行运行会话数量" aria-describedby="session-limit-hint">
              ${sessionLimits.map(n=>`<option value="${n}"${n===limit?' selected':''}>${n} 个</option>`).join('')}
            </select>
          </label>
        </div>
        <h3>高级设置</h3><div class="settings-block"><label class="settings-pair">最小日志等级（log level）<select data-log-level>${logLevels.map(level=>`<option${level===clientLogLevel()?' selected':''}>${level}</option>`).join('')}</select></label></div>`;
    } else if(current==='models') {
      const models=desktopModels;
      const options=(selected,vision)=>models.endpoints.filter(e=>!vision || e.multimodal).map(e=>
        `<option value="${e.id}" ${selected===e.id?'selected':''}>${esc(e.name)} · ${esc(e.source)}</option>`).join('');
      if(policy) {
        const mode=models.modes.find(m=>m.id===policy);
        const routes=models.routing(policy);
        body=`<button type="button" class="lk2" data-model-back>${ic('back',14)}模型管理</button><h2>${mode.name}</h2><p>${mode.desc}</p>
          <div class="settings-block">${models.levels.map(level=>{
            const vision=level==='multimodal';
            const selected=vision?models.read(policy+'.'+level):routes[level];
            return `<label class="settings-pair">${vision?'多模态':level}<select data-model-pref="${policy}.${level}">
              ${vision?'<option value="">使用默认多模态模型</option>':''}${options(selected,vision)}</select></label>`;
          }).join('')}</div>`;
      } else {
        body=`<h3>模型展示</h3><div class="settings-block">${models.groups.map(g=>`<label class="settings-pair"><b>${esc(g.name)}</b>
          <input type="checkbox" role="switch" data-visible-model="${esc(g.name)}" ${models.visible(g.name)?'checked':''}></label>`).join('')}</div>
          <h3>自动选择策略</h3><div class="settings-block">${models.modes.map(m=>`<button type="button" class="lm-settings-mode" data-model-policy="${m.id}">
          <span><b>${m.name}</b><small>${m.desc}</small></span>${ic('chev',14)}</button>`).join('')}</div>
          <h3>多模态模型</h3><label class="settings-block settings-pair">默认多模态模型<select data-model-pref="vision">${options(models.defaultVision(),true)}</select></label>`;
      }
    } else if(current==='remote') {
      body='<div class="settings-remote"></div>';
    } else if(current==='about') {
      const info=window.codeagentBuildInfo;
      const time=value=>value?new Date(value).toLocaleString('zh-CN',{hour12:false}):'未记录';
      const rows=[['插件版本',info.pluginVersion||'未提供'],['CLI SDK 版本',info.cliSdkVersion||'未提供'],['最近构建时间',time(info.builtAt)],['Commit 号',info.commit||'未记录'],['Commit 时间',time(info.commitTime)],['最后提交时间',time(info.desktopCommitTime)],['Workflow 引擎版本',info.workflowVersion||'未提供']];
      body=`<h3>CodeAgent Desktop</h3><dl class="settings-block settings-build-info">${rows.map(([label,value])=>`<div class="settings-pair"><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
    } else if(current==='keys') {
      body='<div class="settings-block"><div class="settings-pair">全局搜索<kbd>⌘ / Ctrl K</kbd></div><div class="settings-pair">关闭弹窗<kbd>Esc</kbd></div><div class="settings-pair">发送消息<kbd>Enter</kbd></div><div class="settings-pair">输入框换行<kbd>Shift Enter</kbd></div></div>';
    } else {
      const archived=DATA.tasks.filter(t=>t.railArchived&&!t.deleted);
      body=archived.length?`<div class="settings-block">${archived.map(t=>`<div class="settings-pair">${esc(t.title)}<button data-restore="${t.id}">恢复</button></div>`).join('')}</div>`:'<p>暂无已归档任务</p>';
    }
    panel.innerHTML=(current==='remote'||(current==='models'&&policy))?body:`<h2>${tabs.find(t=>t[0]===current)[1]}</h2>${body}`;
    if(current==='remote'){
      disposeRemote=mountRemoteDeviceSettings(panel.querySelector('.settings-remote'),showSshForm);
      showSshForm=false;
    }
    panel.scrollTop=0;
  }
  dialog.onclick=event=>{
    const b=event.target.closest('button');
    if(!b)return;
    if(b.matches('.settings-close')){dialog.close();return;}
    if(b.dataset.tab){current=b.dataset.tab;policy=null;}
    else if(b.dataset.modelPolicy)policy=b.dataset.modelPolicy;
    else if(b.hasAttribute('data-model-back'))policy=null;
    else if(b.dataset.color)localStorage.setItem('codeagent.avatarColor',b.dataset.color);
    else if(b.hasAttribute('data-reset')){localStorage.removeItem('codeagent.avatarColor');localStorage.removeItem('codeagent.avatarIcon');}
    else if(b.dataset.restore)T(b.dataset.restore).railArchived=false;
    else return;
    draw();
  };
  dialog.onchange=({target})=>{
    if(target.dataset.visibleModel)desktopModels.write('visible.'+target.dataset.visibleModel,String(target.checked));
    if(target.dataset.modelPref)desktopModels.write(target.dataset.modelPref,target.value);
    if(target.matches('[data-log-level]')&&logLevels.includes(target.value))localStorage.setItem('codeagent.logLevel',target.value);
    if(target.matches('[data-session-limit]')&&sessionLimits.includes(Number(target.value))){
      localStorage.setItem('codeagent.parallelSessionLimit',target.value);
      render();
    }
    if(target.matches('[data-palette]'))window.obsidianPrism.setPalette(target.value);
    if(target.matches('[data-glyph]')){
      localStorage.setItem('codeagent.glyphs',target.checked?'on':'off');
      document.documentElement.toggleAttribute('data-glyphs-off',!target.checked);
    }
    if(target.matches('[data-rec-composer]')){
      localStorage.setItem('codeagent.rec.composer',target.checked?'on':'off');
      window.dispatchEvent(new CustomEvent('codeagent:rec-settings'));
    }
    if(target.matches('[data-rec-posttask]')){
      localStorage.setItem('codeagent.rec.postTask',target.checked?'on':'off');
      window.dispatchEvent(new CustomEvent('codeagent:rec-settings'));
      render();
    }
    if(target.name==='avatar'){
      localStorage.setItem('codeagent.avatarIcon',target.value);
      localStorage.setItem('codeagent.avatarColor',settingsAvatarColor());
      draw();
    }
  };
  dialog.addEventListener('close',()=>{
    disposeRemote?.();dialog.remove();render();
    requestAnimationFrame(()=>document.querySelector(fromModelMenu?'button[aria-label^="选择模型"]':addSsh?'.lc-runtime .lc-status-btn':'[data-act=acct]')?.focus({preventScroll:true}));
  },{once:true});
  draw();
  document.body.append(dialog);
  dialog.querySelector('[aria-pressed=true][data-tab]')?.setAttribute('autofocus','');
  dialog.showModal();
  if(addSsh)panel.querySelector('[name=host]')?.focus();
}
