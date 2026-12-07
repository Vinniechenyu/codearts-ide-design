const remoteDevices = (() => {
  const key = 'codeagent.sshHosts';
  const changed = 'codeagent:remote-devices';
  const examples = [
    {name:'Linux 开发工作站', host:'dev@linux-dev.example', folders:['/home/dev/workspaces/agent-runtime']},
    {name:'构建服务器', host:'build@ci-runner.example', folders:['/srv/workspaces/build-pipeline']}
  ];

  const originalId = host => 'ssh-' + host.replace(/[^a-z0-9-]/gi, c => '_' + c.charCodeAt(0).toString(16) + '_');
  const folderId = (id, path) => id + '--dir-' + Array.from(path,c=>c.codePointAt(0).toString(16)).join('-');
  const folderName = path => path === '~' ? '主目录' : path.split('/').filter(Boolean).pop() || path;
  function directory(value) {
    if(typeof value!=='string')return '';
    const path=value.trim().replace(/\\/g,'/');
    if(!/^(?:\/|~(?:\/|$)|[a-z]:\/)/i.test(path) || /[\x00-\x1f]/.test(path))return '';
    return /^[a-z]:\/+$/i.test(path) ? path.slice(0,2)+'/' : path.replace(/\/+$/,'')||'/';
  }

  function validHost(host) {
    if (typeof host !== 'string') return false;
    const match = /^(?:[\w.-]+@)?(?:[\w][\w.-]*|\[[\da-f:.]+(?:%[\w.-]+)?\])(?::(\d{1,5}))?$/i.exec(host);
    const port = match && Number(match[1] || 22);
    return !!port && port <= 65535;
  }

  function list() {
    try {
      const saved = localStorage.getItem(key);
      const rows = saved === null ? [examples[0]] : JSON.parse(saved);
      if (!Array.isArray(rows)) return [];
      return rows.map(row => typeof row === 'string' ? {host:row} : row)
        .filter(row => validHost(row?.host))
        .map(({id, name, host, folders}) => {
          const sample = examples.find(device => device.host === host);
          return {id:typeof id === 'string' && /^ssh-[\w-]+$/.test(id) ? id : originalId(host),
            host, name:typeof name === 'string' ? name : sample?.name || '', example:!!sample,
            folders:Array.isArray(folders)?[...new Set(folders.map(directory).filter(Boolean))]:sample?.folders||[]};
        });
    } catch { return []; }
  }

  function write(rows, previousHost, host) {
    try {
      localStorage.setItem(key, JSON.stringify(rows.map(({id, name, host, folders}) => ({id, name, host, folders}))));
    } catch { return '设备配置未能保存，请重试。'; }
    window.dispatchEvent(new CustomEvent(changed, {detail:{previousHost, host}}));
    return '';
  }

  function save(host, name = '', previousHost, folders) {
    if (!validHost(host)) return '请输入有效的 SSH 地址，如 dev@server:2222。';
    const rows = list();
    if (host !== previousHost && rows.some(row => row.host === host)) return '该 SSH 地址已添加。';
    const paths = folders ?? rows.find(row=>row.host===previousHost)?.folders ?? examples.find(row=>row.host===host)?.folders ?? [];
    if(paths.some(path=>!directory(path)))return '请输入远程目录的完整路径，每行一个。';
    const device = {host, name:name.trim(),folders:[...new Set(paths.map(directory))]};
    if (!previousHost) return write([{...device,id:'ssh-'+crypto.randomUUID()}, ...rows], '', host);
    if (!rows.some(row => row.host === previousHost)) return '该设备已移除。';
    return write(rows.map(row => row.host === previousHost ? {...device,id:row.id} : row), previousHost, host);
  }

  function remove(host) {
    return write(list().filter(row => row.host !== host), host, '');
  }

  function sshUrl(host) {
    return validHost(host) && !examples.some(row => row.host === host)
      ? 'ssh://' + host.replace('%','%25') : '';
  }

  function subscribe(callback) {
    const local = event => callback(event.detail);
    const storage = event => { if (event.key === key || event.key === null) callback({}); };
    window.addEventListener(changed, local);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener(changed, local);
      window.removeEventListener('storage', storage);
    };
  }
  return {list, save, remove, subscribe, sshUrl, originalId, directory, folderId, folderName, examples};
})();

function mountRemoteDeviceSettings(root, addSsh) {
  let tab = 'outbound', discover = false, editing = null, connectOnSave = false, listScrollTop = 0;
  const editCommand = (action, label, icon, host) =>
    `<button type="button" class="iconbtn" data-remote="${action}" data-host="${host}" aria-label="${label} ${host}" title="${label}">${ic(icon, 15)}</button>`;

  function permission(id, label, description, defaultOn) {
    const stored = localStorage.getItem('codeagent.remote.' + id);
    const on = stored === null ? defaultOn : stored === 'on';
    return `<div class="rd-row"><div class="rd-info"><b id="rd-${id}">${label}</b><p id="rd-${id}-desc">${description}</p></div>
      <button type="button" role="switch" aria-labelledby="rd-${id}" aria-describedby="rd-${id}-desc" aria-checked="${on}" class="sw${on?' on':''}" data-permission="${id}"><i></i></button></div>`;
  }

  function deviceRow(device, discovered = false) {
    const {host, name, example} = device;
    const status = discovered ? '' : example ? '<i class="rd-connected" role="img" aria-label="已连接" title="已连接"></i>' : '<small class="rd-state">已配置</small>';
    return `<li class="rd-row">${ic('remote-machine', 19)}
      <div class="rd-info"><b>${esc(name || host)}</b>${name?`<small>${esc(host)}</small>`:''}</div>
      ${status}
      <div class="rd-actions">${discovered ? `<button type="button" class="btn sm" data-remote="pair" data-host="${host}">配对</button>` :
        `${example ? '' : `<a class="iconbtn" href="${remoteDevices.sshUrl(host)}" aria-label="SSH 连接 ${host}" title="使用系统 SSH 客户端连接">${ic('term', 16)}</a>`}
        ${editCommand('edit','编辑设备','nav-new',host)}${editCommand('remove','移除设备','trash',host)}`}</div></li>`;
  }

  function showOverview(focusHost = editing) {
    const returning = editing !== null;
    editing = null;
    connectOnSave = false;
    root.innerHTML = `<h2>远程设备</h2><p>连接其他设备来运行任务，也可以允许其他设备连接本机。</p>
      <div class="seg" role="tablist" aria-label="远程设备设置">
        <button type="button" id="remote-outbound" role="tab" aria-controls="remote-settings-panel" data-view="outbound">连接其他设备</button>
        <button type="button" id="remote-inbound" role="tab" aria-controls="remote-settings-panel" data-view="inbound">允许连接本机</button>
      </div><div id="remote-settings-panel" role="tabpanel"></div>`;
    draw();
    if (returning) {
      root.parentElement.scrollTop = listScrollTop;
      const edit = focusHost && root.querySelector(`[data-remote="edit"][data-host="${CSS.escape(focusHost)}"]`);
      (edit || root.querySelector('[data-remote=add]')).focus();
    }
  }

  function showEditor(host = '', connect = false) {
    listScrollTop = root.parentElement.scrollTop;
    editing = host;
    connectOnSave = connect;
    root.innerHTML = `<div class="rd-editor-heading">
      <button type="button" class="iconbtn" data-remote="back" aria-label="返回远程设备" title="返回远程设备">${ic('back',18)}</button>
      <h2 id="rd-editor-title">${host?'编辑设备':'添加 SSH 设备'}</h2></div>
      <form class="rd-form" aria-labelledby="rd-editor-title">
        <label>设备名称<input name="label" maxlength="64" placeholder="例如：开发工作站（可选）"></label>
        <label>SSH 地址<input name="host" required autocomplete="off" spellcheck="false" placeholder="user@host 或主机别名"></label>
        <label>远程工作目录<textarea name="folders" rows="2" spellcheck="false" placeholder="每行一个目录，如 /srv/workspaces/build-pipeline"></textarea></label>
        <p role="alert" hidden></p><div class="rd-actions"><button type="button" class="btn sm" data-remote="cancel">取消</button><button class="btn sm pri" type="submit">${connect?'保存并连接':'保存'}</button></div></form>`;
    const fields = root.querySelector('form').elements;
    const device = host && remoteDevices.list().find(row => row.host === host);
    if (device) {
      fields.label.value = device.name;
      fields.host.value = device.host;
      fields.folders.value = device.folders.join('\n');
    }
    root.parentElement.scrollTop = 0;
    (connect ? fields.host : fields.label).focus();
  }

  function draw() {
    const panel = root.querySelector('[role=tabpanel]');
    root.querySelectorAll('[data-view]').forEach(button => {
      const active = button.dataset.view === tab;
      button.classList.toggle('on', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', 'remote-' + tab);
    if (tab === 'inbound') {
      panel.innerHTML = `<h3>连接权限</h3>${permission('allowControl','允许被操控','允许同账号设备连接本机并访问工作区和会话。',false)}
        <h3>远程管理</h3>${permission('allowUpdate','允许远程更新 CodeAgent','允许已授权的设备检查并更新本机客户端。',true)}`;
      return;
    }
    const devices = remoteDevices.list();
    const available = remoteDevices.examples.filter(sample => !devices.some(row => row.host === sample.host));
    panel.innerHTML = `<div class="rd-heading"><h3>我的设备</h3>
      <button type="button" class="btn sm" data-remote="add">${ic('plus',14)} 添加 SSH 设备</button></div>
      ${devices.length ? `<ul class="rd-list">${devices.map(device => deviceRow(device)).join('')}</ul>` : '<p>尚未添加远程设备。</p>'}
      <h3>配对其他设备</h3><p>发现同账号下允许连接的设备。局域网设备也可通过 SSH 地址添加。</p>
      <button type="button" class="btn sm" data-remote="discover" aria-expanded="${discover}">${ic('search',14)} 发现我的设备</button>
      ${discover ? available.length ? `<ul class="rd-list rd-discovered">${available.map(device => deviceRow({...device,example:true},true)).join('')}</ul>` : '<p role="status">没有更多可配对的设备。</p>' : ''}`;
  }

  root.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.view) { tab = button.dataset.view; draw(); return; }
    if (button.dataset.permission) {
      const on = button.getAttribute('aria-checked') !== 'true';
      localStorage.setItem('codeagent.remote.' + button.dataset.permission, on?'on':'off');
      button.setAttribute('aria-checked',String(on));
      button.classList.toggle('on',on);
      return;
    }
    const {remote, host} = button.dataset;
    if (!remote) return;
    if (remote === 'add' || remote === 'edit') { showEditor(host); return; }
    if (remote === 'back' || remote === 'cancel') { showOverview(); return; }
    if (remote === 'pair' || remote === 'remove') {
      const error = remote === 'remove' ? remoteDevices.remove(host) : remoteDevices.save(host, remoteDevices.examples.find(row => row.host === host).name);
      if (error) { toast(error); return; }
    } else if (remote === 'discover') discover = !discover;
    draw();
    const focus = remote === 'discover' || remote === 'pair' ? '[data-remote=discover]' : '[data-remote=add]';
    root.querySelector(focus)?.focus();
  };
  root.onkeydown = event => {
    if (event.target.matches('[role=tab]') && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
      event.preventDefault();
      tab = event.key === 'Home' ? 'outbound' : event.key === 'End' ? 'inbound' : tab === 'inbound' ? 'outbound' : 'inbound';
      draw();root.querySelector('[data-view='+tab+']').focus();
    }
  };
  root.onsubmit = event => {
    event.preventDefault();
    const form = event.target;
    const host = form.elements.host.value.trim();
    const existing = connectOnSave && remoteDevices.list().find(row => row.host === host);
    const folders = form.elements.folders.value.split('\n').map(path=>path.trim()).filter(Boolean);
    const error = existing && !folders.length && !form.elements.label.value ? '' :
      remoteDevices.save(host, form.elements.label.value || existing?.name || '', existing?.host || editing || undefined,
        existing && !folders.length ? existing.folders : folders);
    if (error) {
      const alert = form.querySelector('[role=alert]');
      alert.textContent = error;alert.hidden = false;
      form.elements.host.focus();return;
    }
    const url = connectOnSave && remoteDevices.sshUrl(host);
    showOverview(editing ? host : '');
    if (url) window.location.assign(url);
  };
  if (addSsh) showEditor('', true);
  else showOverview();
  return remoteDevices.subscribe(() => { if (editing === null && tab === 'outbound') draw(); });
}
