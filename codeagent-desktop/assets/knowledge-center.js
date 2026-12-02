/* Knowledge-center prototype. Data stays in this browser; no repository scan or model request. */
const KC_KEY='codeagent-knowledge-demo-v1';
const kcEscape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KC_SEED={repos:[
 {id:'desktop',name:'CodeAgent Desktop',scope:'codeagent-desktop',branch:'main',status:'ready',updated:'今天 10:24',auto:false,agent:true},
 {id:'agentd',name:'Agent 内核',scope:'codeagent-agentd',branch:'main',status:'ready',updated:'昨天 16:30',auto:true,agent:true},
 {id:'docs',name:'产品文档仓',scope:'space-docs',branch:'main',status:'empty',updated:'尚未生成',auto:false,agent:true}
],cards:[
 {id:'c1',title:'任务生命周期与验收边界',type:'架构文档',scope:'codeagent-desktop',body:'# 任务生命周期\n\n任务从创建进入规划、执行、待验收和归档。\n\n## 核心约束\n\n执行完成不等于用户接受。验证证据齐备后，才进入待验收。\n\n## 改动影响\n\n调整状态时，需同步检查任务列表、进度栏和通知。',source:'架构与状态管理 · 示例',agent:true},
 {id:'c2',title:'组件命名与状态处理约定',type:'代码规约',scope:'codeagent-desktop',body:'# 组件命名与状态处理\n\n组件使用语义明确的名称；状态优先归属实际使用它的页面。\n\n## 审查要点\n\n覆盖加载、空数据、失败和完成状态。对来自外部系统的数据先校验，再渲染。',source:'代码约定 · 示例',agent:true},
 {id:'c3',title:'客户端技术栈',type:'技术栈',scope:'codeagent-desktop',body:'# 客户端技术栈\n\n示例项目由 React、TypeScript 与桌面运行时组成。\n\n## 使用方式\n\n开发前先核对项目依赖与构建命令，避免根据知识摘要推断实际版本。',source:'项目配置摘要 · 示例',agent:true},
 {id:'c4',title:'运行时与任务会话隔离',type:'架构文档',scope:'codeagent-agentd',body:'# 会话隔离\n\n每个任务维护独立上下文、执行状态与工具调用记录。\n\n## 设计边界\n\n共享资源需要显式协调；失败结果保留，以便复盘和重试。',source:'运行时设计 · 示例',agent:true}
],bases:[
 {id:'b1',name:'产品与体验规范',scope:'codeagent-desktop',description:'产品定义、交互约定和验收清单',files:[{id:'f1',name:'任务验收检查表.md',body:'# 任务验收检查表\n\n## 功能\n\n核对需求覆盖、主要路径与错误处理。\n\n## 体验\n\n核对等待状态、结果可见性与操作反馈。\n\n## 交付\n\n记录验证结果、产物位置与待确认事项。'},{id:'f2',name:'交互状态规范.md',body:'# 交互状态规范\n\n页面需包含默认、悬停、选中、加载、空数据与失败状态。\n\n## 选中态\n\n使用中性色表达，不依赖单一颜色区分状态。'}]},
 {id:'b2',name:'团队研发手册',scope:'all',description:'跨项目共享的开发与协作约定',files:[{id:'f3',name:'代码检视约定.md',body:'# 代码检视约定\n\n关注正确性、变更范围与回归风险。\n\n## 提交前\n\n检查相关测试；提供问题复现与验证依据。'}]}
]};
let KC_DATA;try{KC_DATA=JSON.parse(localStorage.getItem(KC_KEY))||structuredClone(KC_SEED);}catch{KC_DATA=structuredClone(KC_SEED);}
KC_DATA.repos.forEach(r=>{if(r.status==='generating')r.status='paused';});
const K={tab:'wiki',scope:'all',query:'',filter:'all',view:'cards',detail:null,doc:0,file:0,modal:null,error:'',timer:null};
const kcSave=()=>{try{localStorage.setItem(KC_KEY,JSON.stringify(KC_DATA));}catch{K.error='浏览器存储空间不足，请减少导入内容。';}};
const kcScope=id=>id==='all'?'全部工作空间':(DATA.projects.find(x=>x.n===id)?.label||id);
const kcRepo=()=>KC_DATA.repos.find(x=>x.id===K.detail);
const kcBase=()=>KC_DATA.bases.find(x=>x.id===K.detail);
const kcDocs=r=>[
 ['项目概览',`# ${r.name}\n\n这是用于演示阅读与引用流程的项目 Wiki。\n\n## 项目职责\n\n${kcScope(r.scope)}用于组织任务、上下文与交付物。\n\n## 阅读建议\n\n先阅读系统架构，再按任务需要定位模块与业务流程。`],
 ['系统架构','# 系统架构\n\n## 交互层\n\n负责任务创建、过程展示与成果预览。\n\n## 执行层\n\n组织计划、工具调用与会话状态。\n\n## 交付层\n\n汇总产物、验证结果和验收操作。'],
 ['核心模块','# 核心模块\n\n## 工作空间\n\n管理项目上下文及外部系统连接。\n\n## 任务\n\n统一描述目标、执行阶段与交付物。\n\n## 知识\n\n连接代码知识、项目约定和参考资料。'],
 ['任务执行流程','# 任务执行流程\n\n创建目标 → 确认范围 → 执行与验证 → 产物评审 → 接受归档。\n\n## 关键节点\n\n涉及人工判断时暂停并请求确认。保留执行记录，便于回溯。'],
 ['开发与验证','# 开发与验证\n\n## 开始修改前\n\n核对当前代码和配置，确认工作分支及目标模块。\n\n## 完成后\n\n运行与变更相关的检查，记录实际结果。知识摘要不能替代验证。']
];
function kcMarkdown(text){return String(text).split('\n').map(line=>line.startsWith('## ')?`<h2>${kcEscape(line.slice(3))}</h2>`:line.startsWith('# ')?`<h1>${kcEscape(line.slice(2))}</h1>`:line?`<p>${kcEscape(line)}</p>`:'').join('');}
function kcButton(label,action,value='',icon=''){return `<button class="btn" data-act="${action}" data-v="${kcEscape(value)}">${icon?ic(icon,14):''}${label}</button>`;}
function pKnowledge(){
 const detail=K.detail; const name={wiki:'Repo Wiki',cards:'知识卡片',bases:'知识库'}[K.tab];
 const items=(K.tab==='wiki'?KC_DATA.repos:K.tab==='cards'?KC_DATA.cards:KC_DATA.bases).filter(x=>(K.scope==='all'||x.scope===K.scope||x.scope==='all')&&((x.name||x.title)+' '+(x.description||'')).toLowerCase().includes(K.query.toLowerCase())&&(K.filter==='all'||(K.tab==='wiki'?x.status===K.filter:x.type===K.filter)));
 return `<div class="phead kc-head"><div class="phead-row"><div><h1 class="t-h20">知识中心</h1><p class="t-13 ter">让代码、经验与参考资料成为可复用的任务上下文。</p></div><span class="sp"></span></div><div class="tabs task-management-tabs" role="tablist" aria-label="知识中心">${[['wiki','Repo Wiki'],['cards','知识卡片'],['bases','知识库']].map(([id,label])=>`<button role="tab" aria-selected="${K.tab===id}" class="tab ${K.tab===id?'on':''}" data-act="kcTab" data-v="${id}">${label}<span class="kc-count">${id==='wiki'?KC_DATA.repos.length:id==='cards'?KC_DATA.cards.length:KC_DATA.bases.length}</span></button>`).join('')}</div></div>
 <div class="pbody scroll kc-body">${detail?kcDetail():`<div class="kc-intro"><div><h2>${name}</h2><p>${{wiki:'从代码仓库理解架构、模块关系与业务流程。',cards:'沉淀架构决策、代码规约和技术栈知识。',bases:'集中管理需求、设计与流程资料，按工作空间引用。'}[K.tab]}</p></div>${K.tab==='wiki'?kcButton('添加仓库','kcModal','repo','plus'):kcButton(K.tab==='cards'?'新建卡片':'创建知识库','kcModal',K.tab==='cards'?'card':'base','plus')}</div>
 <div class="kc-toolbar"><span class="kc-scope-picker"><select id="kcScope" aria-label="知识生效范围"><option value="all">全部工作空间</option>${DATA.projects.map(p=>`<option value="${p.n}" ${p.n===K.scope?'selected':''}>${kcEscape(p.label)}</option>`).join('')}</select>${ic('chevd',14)}</span><div class="integration-tabs">${(K.tab==='wiki'?[['all','全部'],['ready','已生成'],['empty','未生成']]:K.tab==='cards'?[['all','全部'],['架构文档','架构文档'],['代码规约','代码规约'],['技术栈','技术栈']]:[]).map(([id,label])=>`<button class="${K.filter===id?'on':''}" data-act="kcFilter" data-v="${id}">${label}</button>`).join('')}</div><span class="sp"></span><div class="integration-search">${ic('search',14)}<input type="search" id="kcSearch" aria-label="搜索知识" placeholder="搜索${name}…" value="${kcEscape(K.query)}"></div><div class="system-view-toggle">${[['cards','grid','卡片视图'],['list','list','列表视图']].map(([id,icon,label])=>`<button aria-label="${label}" aria-pressed="${K.view===id}" class="${K.view===id?'on':''}" data-act="kcView" data-v="${id}">${ic(icon,14)}</button>`).join('')}</div></div>
 <div class="kc-items ${K.view}">${items.map(x=>kcTile(x)).join('')||`<div class="kc-empty">${ic('search',28)}<h3>没有匹配的知识</h3><p>换个关键词，或清除筛选。</p>${kcButton('清除筛选','kcReset')}</div>`}</div>`}</div>${K.modal?kcModal():''}`;
}
function kcTile(x){const wiki=K.tab==='wiki',card=K.tab==='cards';return `<button class="card kc-tile" data-act="kcOpen" data-v="${x.id}"><span class="kc-tile-icon">${ic(wiki?'nav-repo':card?'doc':'folder',22)}</span><span class="kc-tile-copy"><b>${kcEscape(x.name||x.title)}</b><small>${kcEscape(wiki?'main · '+kcScope(x.scope):card?x.type:x.description)}</small>${card?`<p>${kcEscape(x.body.replace(/#/g,'').slice(0,80))}</p>`:''}</span><span class="kc-tile-foot"><span>${kcEscape(kcScope(x.scope))}</span><span>${wiki?({ready:'5 篇文档 · 已生成',empty:'未生成',generating:'生成中',paused:'已暂停'}[x.status]):card?'知识卡片':x.files.length+' 个文件'}</span></span>${ic('chev',13)}</button>`;}
function kcDetail(){
 const wiki=K.tab==='wiki',card=K.tab==='cards';const x=wiki?kcRepo():card?KC_DATA.cards.find(c=>c.id===K.detail):kcBase();if(!x){K.detail=null;return '';}
 const docs=wiki?kcDocs(x):card?[[x.title,x.body]]:x.files.map(f=>[f.name,f.body||'该格式暂不提供正文预览，已保留文件名称供任务引用。']);
 const index=wiki?Math.min(K.doc,docs.length-1):card?0:Math.min(K.file,docs.length-1);const doc=docs[index];
 return `<div class="kc-detail-heading"><button class="lk2" data-act="kcBack">${ic('chev',12)}返回${{wiki:'代码仓库',cards:'知识卡片',bases:'知识库'}[K.tab]}</button><div class="kc-intro"><div><h2>${kcEscape(x.name||x.title)}</h2><p>${kcEscape(kcScope(x.scope))}${wiki?' · '+x.branch+' · '+x.updated:card?' · '+x.type:' · '+x.files.length+' 个文件'}</p></div><div class="kc-actions">${wiki?kcButton(x.status==='ready'?'更新 Wiki':x.status==='paused'?'继续生成':x.status==='generating'?'暂停':'生成 Wiki',x.status==='generating'?'kcPause':x.status==='paused'?'kcGenerate':'kcModal',x.status==='paused'?x.id:'generate',x.status==='generating'?'clock':'spark'):card?kcButton('编辑卡片','kcModal','edit','doc'):`<label class="btn kc-upload">${ic('plus',14)}添加知识<input id="kcFiles" type="file" multiple accept=".md,.txt,.csv,.json,.pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg" hidden></label>`}${kcButton('引用到任务','kcUse',x.id,'plus')}</div></div></div>
 ${wiki?`<div class="kc-config"><span>${ic('branch',13)}${x.branch}</span><span>简体中文</span><label><input type="checkbox" data-kc-toggle="auto" ${x.auto?'checked':''}>自动更新</label><label><input type="checkbox" data-kc-toggle="agent" ${x.agent?'checked':''}>智能体引用</label><span class="sp"></span><span>${x.status==='ready'?'示例文档 · '+x.updated:x.status==='generating'?'正在生成示例知识…':x.status==='paused'?'生成已暂停':'等待生成'}</span></div>`:''}
 ${wiki&&x.status!=='ready'?`<div class="card kc-generate"><span class="kc-tile-icon">${ic('nav-repo',30)}</span><h3>${x.status==='generating'?'正在整理项目知识':x.status==='paused'?'生成已暂停':'为这个仓库建立项目知识'}</h3><p>架构、核心模块、执行流程和开发约定将集中展示在这里。</p><p class="ter">原型演示生成状态，不读取或上传真实代码。</p>${x.status==='generating'?'<progress aria-label="Wiki 生成进度"></progress>':kcButton(x.status==='paused'?'继续生成':'配置并生成',x.status==='paused'?'kcGenerate':'kcModal',x.status==='paused'?x.id:'generate','spark')}</div>`:`<div class="kc-reader card"><nav aria-label="知识目录"><div class="kc-reader-caption">${wiki?'文档目录':card?'知识卡片':'知识源'}</div>${docs.map(([title],i)=>`<button class="${i===index?'on':''}" data-act="kcDoc" data-v="${i}">${ic('doc',14)}<span>${kcEscape(title)}</span></button>`).join('')||'<p class="ter">尚未添加文件</p>'}</nav><article class="kc-document">${doc?kcMarkdown(doc[1]):'<h2>添加第一份知识</h2><p>可添加需求文档、设计规范或流程资料。</p>'}${card?`<footer>来源：${kcEscape(x.source)} · ${x.agent?'允许任务引用':'仅供阅读'}</footer>`:''}</article></div>`}`;
}
function kcModal(){const edit=K.modal==='edit',card=K.modal==='card'||edit,repo=K.modal==='repo',gen=K.modal==='generate';const current=edit?KC_DATA.cards.find(x=>x.id===K.detail):null;return `<div class="kc-mask" data-act="kcClose"><section class="card kc-dialog" role="dialog" aria-modal="true" aria-label="${gen?'生成 Repo Wiki':edit?'编辑卡片':card?'新建知识卡片':repo?'添加代码仓库':'创建知识库'}" data-kc-dialog><div class="kc-dialog-head"><h2>${gen?'生成 Repo Wiki':edit?'编辑卡片':card?'新建知识卡片':repo?'添加代码仓库':'创建知识库'}</h2><button class="iconbtn" data-act="kcClose" aria-label="关闭知识对话框">${ic('x',16)}</button></div>${gen?`<p class="t-13 sec">为 ${kcEscape(kcRepo()?.name)} 整理结构化文档与项目知识。</p><label>目标分支<input id="kcBranch" value="${kcEscape(kcRepo()?.branch||'main')}"></label><label>文档语言<select><option>简体中文</option></select></label><label class="kc-check"><input type="checkbox" id="kcAuto" ${kcRepo()?.auto?'checked':''}>代码变更后自动更新</label><label class="kc-check"><input type="checkbox" id="kcAgent" ${kcRepo()?.agent?'checked':''}>允许智能体引用</label><p class="t-12 ter">此处仅模拟生成流程，不调用模型、不扫描代码仓。</p>`:`<label>${repo?'仓库名称':card?'卡片标题':'知识库名称'}<input id="kcName" maxlength="100" value="${kcEscape(current?.title||'')}" placeholder="${repo?'如：支付服务':card?'如：接口错误处理约定':'如：产品规范与验收'}"></label><label>生效范围<select id="kcFormScope">${!repo?'<option value="all">全部工作空间</option>':''}${DATA.projects.map(x=>`<option value="${x.n}" ${x.n===(current?.scope||(K.scope==='all'?'codeagent-desktop':K.scope))?'selected':''}>${kcEscape(x.label)}</option>`).join('')}</select></label>${card?`<label>类型<select id="kcType">${['架构文档','代码规约','技术栈'].map(t=>`<option ${current?.type===t?'selected':''}>${t}</option>`).join('')}</select></label><label>正文<textarea id="kcContent" rows="7" placeholder="记录适用范围、核心约定与来源…">${kcEscape(current?.body||'')}</textarea></label>`:!repo?'<label>说明<textarea id="kcContent" rows="3" placeholder="这个知识库管理哪些资料？"></textarea></label>':''}`}${K.error?`<p role="alert" class="kc-error">${kcEscape(K.error)}</p>`:''}<div class="kc-dialog-foot">${kcButton('取消','kcClose')}${kcButton(gen?'开始生成':edit?'保存':'创建',gen?'kcGenerate':'kcSaveForm',gen?K.detail:'','plus')}</div></section></div>`;}
function knowledgeAction(action,v){
 if(action==='kcTab'){K.tab=v;K.detail=null;K.query='';K.filter='all';}
 if(action==='kcOpen'){K.detail=v;K.doc=0;K.file=0;}
 if(action==='kcBack')K.detail=null;
 if(action==='kcDoc'){K.doc=+v;K.file=+v;}
 if(action==='kcFilter')K.filter=v;
 if(action==='kcView')K.view=v;
 if(action==='kcReset'){K.query='';K.filter='all';K.scope='all';}
 if(action==='kcModal'){K.modal=v;K.error='';}
 if(action==='kcClose'){K.modal=null;K.error='';}
 if(action==='kcSaveForm'){
  const name=document.getElementById('kcName').value.trim();const scope=document.getElementById('kcFormScope').value;const body=document.getElementById('kcContent')?.value.trim()||'';
  if(!name||(K.modal==='card'||K.modal==='edit')&&!body){K.error=K.modal==='card'||K.modal==='edit'?'请填写标题与正文。':'请填写名称。';render();return;}
  if(K.modal==='repo')KC_DATA.repos.push({id:'r'+Date.now(),name,scope,branch:'main',status:'empty',updated:'尚未生成',auto:false,agent:true});
  if(K.modal==='base')KC_DATA.bases.push({id:'b'+Date.now(),name,scope,description:body,files:[]});
  if(K.modal==='card'||K.modal==='edit'){const item={id:K.modal==='edit'?K.detail:'c'+Date.now(),title:name,scope,body,type:document.getElementById('kcType').value,source:'手动维护',agent:true};if(K.modal==='edit')Object.assign(KC_DATA.cards.find(x=>x.id===K.detail),item);else KC_DATA.cards.push(item);}
  K.modal=null;K.error='';kcSave();
 }
 if(action==='kcGenerate'){
  const r=kcRepo();if(!r)return;
  if(K.modal==='generate'){r.branch=document.getElementById('kcBranch').value.trim()||'main';r.auto=document.getElementById('kcAuto').checked;r.agent=document.getElementById('kcAgent').checked;}
  K.modal=null;r.status='generating';kcSave();clearTimeout(K.timer);K.timer=setTimeout(()=>{r.status='ready';r.updated='刚刚';kcSave();if(S.page==='knowledge')render();},3500);
 }
 if(action==='kcPause'){clearTimeout(K.timer);kcRepo().status='paused';kcSave();}
 if(action==='kcUse'){
  const x=K.tab==='wiki'?kcRepo():K.tab==='cards'?KC_DATA.cards.find(x=>x.id===v):kcBase();
  if(K.tab==='wiki'&&x.status!=='ready'){toast('请先完成 Wiki 生成');return;}
  S.knowledgeRef=x.name||x.title;S.goal=`请参考「${S.knowledgeRef}」，`;S.page='new';K.modal=null;
 }
 if(action==='kcClearRef')S.knowledgeRef=null;
 render();
}
document.addEventListener('input',e=>{if(e.target.id!=='kcSearch')return;K.query=e.target.value;render();const input=document.getElementById('kcSearch');input?.focus();});
document.addEventListener('change',async e=>{
 if(e.target.id==='kcScope'){K.scope=e.target.value;render();}
 if(e.target.dataset.kcToggle){const r=kcRepo();if(r){r[e.target.dataset.kcToggle]=e.target.checked;kcSave();}}
 if(e.target.id==='kcFiles'){
  const base=kcBase();if(!base)return;
  const files=Array.from(e.target.files||[]);for(const file of files){if(file.size>2*1024*1024){toast('演示版本支持 2 MB 以内的文件');continue;}const textual=/\.(md|txt|csv|json)$/i.test(file.name);base.files.push({id:'f'+Date.now()+base.files.length,name:file.name,body:textual?await file.text():'',size:file.size});}kcSave();if(S.page==='knowledge')render();
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&K.modal){K.modal=null;render();}});
