const workspaceShapes = {
  'nav-workspace':'文件夹', 'ws-orbit':'星环', 'ws-peaks':'山峰', 'ws-paw':'爪印', 'ws-clover':'四叶草',
  'ws-cherries':'樱桃', 'ws-whale':'鲸鱼', 'ws-cactus':'仙人掌', 'ws-shell':'贝壳',
  'ws-mushroom':'蘑菇', 'ws-kite':'风筝', 'ws-cat':'小猫'
};
const workspaceColors = {
  '': '默认', '#4381ef': '蓝色', '#7551db': '紫色', '#cf54a1': '玫红', '#da5959': '红色',
  '#e88b36': '橙色', '#c9a331': '金色', '#469464': '绿色', '#35a599': '青色', '#788093': '石板灰'
};
function loadWorkspaceAppearance(project) {
  project.pin = localStorage.getItem('codeagent.workspacePin.' + project.n) === '1';
  const raw = localStorage.getItem('codeagent.workspaceStyle.' + project.n);
  if (!raw) return;
  try {
    const {icon, color} = JSON.parse(raw);
    if (Object.hasOwn(workspaceShapes, icon)) project.icon = icon;
    if (/^#[0-9a-f]{6}$/i.test(color)) project.color = color;
  } catch {}
}
function workspaceGlyph(project, size = 16, fallback = 'nav-workspace') {
  return ic(project.icon || fallback, size, '', project.color);
}
function workspaceAppearanceEditor(project) {
  const shape = project.icon || 'nav-workspace', color = project.color || '';
  const options = (type, choices, selected) => Object.entries(choices).map(([value, label]) => `
    <label class="ws-style-choice" title="${label}">
      <input type="radio" name="ws-${type}" value="${value}" aria-label="${label}" ${value===selected?'checked':''}>
      ${type==='shape' ? ic(value,17) : `<i class="ws-swatch" style="--swatch:${value||'var(--text-2)'}"></i>`}
    </label>`).join('');
  return `<div class="ws-appearance" data-color="${color}">
    <div class="ws-style-preview" aria-label="工作空间图标预览">${workspaceGlyph(project,26)}</div>
    <fieldset><legend>工作空间图标</legend><div>${options('shape',workspaceShapes,shape)}</div></fieldset>
    <fieldset><legend>工作空间颜色</legend><div>${options('color',workspaceColors,color)}
      <label class="ws-style-choice ws-custom-color" title="自定义颜色">
        <input type="color" aria-label="自定义颜色" value="${color||'#4381ef'}">${ic('plus',15)}
      </label></div></fieldset>
  </div>`;
}
document.addEventListener('input', event => {
  const input = event.target, editor = input.closest('.ws-appearance');
  if (!editor) return;
  if (input.type==='color') {
    const preset = editor.querySelector('[name=ws-color]:checked');
    if (preset) preset.checked = false;
    editor.dataset.color = input.value;
  } else if (input.name==='ws-color') {
    editor.dataset.color = input.value;
    if (input.value) editor.querySelector('[type=color]').value = input.value;
  }
  const icon = editor.querySelector('[name=ws-shape]:checked').value;
  editor.querySelector('.ws-style-preview').innerHTML = workspaceGlyph({icon,color:editor.dataset.color},26);
});
function saveWorkspaceAppearance(project) {
  const editor = document.querySelector('.ws-appearance');
  const icon = editor.querySelector('[name=ws-shape]:checked').value;
  project.icon = icon==='nav-workspace' ? '' : icon;
  project.color = editor.dataset.color;
  const key = 'codeagent.workspaceStyle.' + project.n;
  if (project.icon || project.color) localStorage.setItem(key, JSON.stringify({icon:project.icon,color:project.color}));
  else localStorage.removeItem(key);
}
