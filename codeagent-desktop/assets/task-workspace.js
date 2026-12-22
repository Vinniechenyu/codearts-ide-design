/* ==========================================================================
   Single-Agent Task Detail & Unified Right Tool Panel
   Matches reference screenshots (dynamic tool tabs, 1px unified divider,
   3-segment context meter, split-view file explorer & code/preview viewer)
   ========================================================================== */
(function () {
  const TW = {
    lastTaskId: null,
    openTools: ['summary'],  // Dynamic tabs opened in right panel; starts with only 任务摘要!
    activeTool: 'summary',   // 'summary' | 'files' | 'browser' | 'terminal' | 'diff'
    addMenuOpen: false,
    // Context meter
    ctxCompressed: {},
    ctxSubTab: 'files',      // 'rules' | 'files' | 'other'
    // Files split view
    activeFilePath: null,
    fileQuery: '',
    fileTreeOpen: true,
    fileFoldersClosed: {},   // { [dirName]: boolean }
    filePreviewMode: false,
    fileReviewOpen: false,
    reviewersOpen: false,
    selectedLine: null,      // line number clicked for inline annotation
    comments: {},
    // Side chat tool
    sideChats: {},           // { [taskId]: Array<{ role:'user'|'ai', text:string, ts:string }> }
    // Observability trace tool (观测看板)
    obsTab: 'Overview',
    traceMode: 'turns',      // 'duration' | 'turns' | 'calls'
    traceQuery: '',
    traceKind: '',
    traceRange: null,
    traceAgent: '',
    obsAgentDetail: null,
    traceSelectedId: null,
    traceInspTab: 'summary', // 'summary' | 'preview' | 'raw'
    traceInspOpen: true,
    // Global Observability Dashboard (左侧导航 观测看板)
    obsRange: '7d',          // '1d' | '7d' | '30d'
    obsWs: 'all',            // 'all' | project.n
    obsWsMenu: false,
    obsTaskId: null,         // null = overview, string = drill-down into task execution detail
    // Workflow step selection
    wfStep: {},              // { [taskId]: stepId }
    foldedWorkflows: new Set(),
    workflowHeights: new Map(),
    traceWfStep: {},         // { [taskId]: 'all' | stepId }
    // Sites / Artifacts Hub (左侧导航 站点)
    sitesTab: 'all',         // 'all' | 'site' | 'page' | 'slide' | 'data'
    sitesView: 'grid',       // 'grid' | 'list'
    sitesQuery: '',
    sitesCreateMenu: false,
    sitesPreviewId: null,
    // Assistant Hub (左侧导航 助理：个人 Personal Agent / 团队 Super Agent & Agent Team)
    paName: (typeof localStorage !== 'undefined' && localStorage.getItem('codeagent.pa.name')) || '个人助理',
    paTeamName: '团队助理',
    paScope: 'team',         // 'personal' | 'team'
    paView: 'chat',          // 'chat' | 'tasks' | 'artifacts' | 'flow' | 'channel'
    paActiveAgent: 'team-super',
    paActiveChannel: 'github-repos',
    paPinnedOpen: true,
    paTeamGroupOpen: true,
    paChannelsOpen: true,
    paNewChannelOpen: false,
    paSideOpen: true,
    paSideTab: 'desk',       // 'desk' | 'memory'
    paRenameOpen: false,
    paChannels: [
      {
        id: 'github-repos',
        name: '仓库与PR动态',
        icon: 'nav-repo',
        desc: '自动追踪核心仓库 PR、开源工具精选与依赖变更，沉淀高信噪比动态。',
        routine: { title: '每周一 / 周四 14:15 仓库与 PR 精选', enabled: true, cap: '每次最多 6 次检索 · 无高价值更新则静默' },
        members: ['team-super', 'team-dev'],
        unread: 0,
        suggestions: [
          '把定时任务改成每周二、周五 10:00 推送',
          '帮我总结最近 24 小时最值得关注的 PR',
          '把这次结论同步到 #发布与灰度值守',
        ],
        msgs: [
          { role: 'system', ts: '昨天 14:15', text: '团队助理 更新了该频道的定时推送：', link: '「每周一 / 周四 14:15 仓库与 PR 精选」' },
          { role: 'ai', agentId: 'team-super', ts: '', text: '已调整完成。后续会在每周一和周四 14:15 自动推送仓库动态与开源工具精选，避开你的深度开发时段，周末保持静默。' },
          { role: 'ai', agentId: 'team-super', ts: '', text: '每次运行限制在 6 次检索以内控制 Token 消耗；如果本轮没有发现高价值变更，频道不会发送打扰消息。' },
          { role: 'system', ts: '昨天 19:02', text: '团队助理 收到来自其他频道的关联消息：', refChannel: 'spec-reviews' },
          { role: 'ai', agentId: 'team-dev', ts: '昨天 19:21', text: '已同步 #需求与原型评审 的最新交互规范，刚提交了 PR #418 修复三栏布局在窄屏下的自适应折叠，等待测试工程师回归。' },
        ],
      },
      {
        id: 'spec-reviews',
        name: '需求与原型评审',
        icon: 'doc',
        desc: '汇总新需求 Spec 草稿、原型评审意见与 Owner 确认门禁。',
        routine: { title: '新 Spec 提交后 10 分钟内自动初审', enabled: true, cap: '自动校验范围、边界与验收标准' },
        members: ['team-super', 'team-proto'],
        unread: 2,
        suggestions: [
          '汇总本周待 Owner 确认的 Spec 列表',
          '请产品原型工程师补充移动端子栏交互说明',
        ],
        msgs: [
          { role: 'system', ts: '今天 09:10', text: '团队助理 更新了该频道的定时推送：', link: '「新 Spec 提交后 10 分钟内自动初审」' },
          { role: 'ai', agentId: 'team-proto', ts: '', text: '「个人 / 团队助理三栏升级」原型稿已更新 v2，已将频道入口置于团队模式左侧栏，支持按主题订阅与定时推送。' },
          { role: 'ai', agentId: 'team-super', ts: '', text: '已自动通知 #仓库与PR动态 同步最新组件结构，并等待你确认是否需要补充频道权限配置。' },
        ],
      },
      {
        id: 'release-ops',
        name: '发布与灰度值守',
        icon: 'workflow',
        desc: '版本发布检查、灰度比例追踪与回归测试验收播报。',
        routine: { title: '每日 10:00 发布健康度巡检', enabled: true, cap: '异常阻塞时自动 @开发 与 @测试' },
        members: ['team-super', 'team-dev', 'team-qa'],
        unread: 0,
        suggestions: [
          '执行一次当前版本的发布前检查',
          '暂停今天的定时巡检',
        ],
        msgs: [
          { role: 'system', ts: '今天 10:00', text: '团队助理 执行了定时巡检：', link: '「每日 10:00 发布健康度巡检」' },
          { role: 'ai', agentId: 'team-qa', ts: '', text: '本次回归共执行 24 条核心用例，全部通过（0 阻塞缺陷）。默认浅/深色与 Obsidian Prism 主题对比度核查完成，具备灰度发布条件。' },
        ],
      },
      {
        id: 'incident-watch',
        name: '线上告警与排障',
        icon: 'alert',
        desc: '实时接入 P0/P1 告警，自动拉取最近发布 Diff 与日志做根因定位。',
        routine: { title: 'P0/P1 告警触发后 60 秒内自动归因', enabled: true, cap: '仅严重异常推送 · 误报自动折叠' },
        members: ['team-super', 'team-dev', 'team-qa'],
        unread: 1,
        suggestions: [
          '拉取过去 2 小时的异常错误栈汇总',
          '把当前排障结论同步到 #发布与灰度值守',
        ],
        msgs: [
          { role: 'system', ts: '今天 11:05', text: '团队助理 触发了实时告警响应：', link: '「接口 5xx 抖动自动归因」' },
          { role: 'ai', agentId: 'team-dev', ts: '', text: '已定位到上游模型网关超时重试未加退避导致的短暂毛刺，影响面 < 0.2%，已起草指数退避补丁并关联至 #仓库与PR动态。' },
        ],
      },
      {
        id: 'competitor-radar',
        name: '竞品与行业洞察',
        icon: 'spark',
        desc: '持续跟踪头部 AI IDE、Agent 协作平台与交互范式演进，沉淀周度拆解。',
        routine: { title: '每周一 09:30 竞品动态与交互拆解', enabled: true, cap: '每次精选 3 条核心变化 · 附原型参考' },
        members: ['team-super', 'team-proto'],
        unread: 0,
        suggestions: [
          '补充本周多 Agent 协同产品的新特性对比',
          '把定时任务改成每周三 10:00 推送',
        ],
        msgs: [
          { role: 'system', ts: '周一 09:30', text: '团队助理 执行了定时推送：', link: '「每周一 09:30 竞品动态与交互拆解」' },
          { role: 'ai', agentId: 'team-proto', ts: '', text: '本周重点拆解了 2 个方向：1）团队频道与定时 Routine 结合降低消息噪音；2）Super Agent 派单卡片直达专家会话，已同步沉淀到 #需求与原型评审。' },
        ],
      },
      {
        id: 'metrics-weekly',
        name: '效能与质量周报',
        icon: 'trace',
        desc: '自动汇总团队任务吞吐、PR 评审周期、回归覆盖率与 Token 成本趋势。',
        routine: { title: '每周五 17:30 自动生成团队效能周报', enabled: true, cap: '支持一键导出至工作台与站点' },
        members: ['team-super', 'team-qa'],
        unread: 0,
        suggestions: [
          '提前预览本周团队效能与质量指标',
          '对比上周 Token 消耗与任务完成率',
        ],
        msgs: [
          { role: 'system', ts: '上周五 17:30', text: '团队助理 执行了定时汇总：', link: '「每周五 17:30 自动生成团队效能周报」' },
          { role: 'ai', agentId: 'team-super', ts: '', text: '上周团队共完成 19 项研发交付任务，平均 PR 合并耗时缩短 28%，自动化回归覆盖率提升至 91.4%，详细明细已归档至产物空间。' },
        ],
      },
    ],
    paThreads: {
      'personal-main': [
        { role: 'user', ts: '今天 09:42', text: '你能为我做什么' },
        { role: 'ai', ts: '', text: '我基本能把「查、写、改、出」的事情都包下来：改代码修 bug、审 PR、查资料、做深度研究、写 PRD，也能生成 HTML 报告/站点、PPT 和文档，还能直接接 IM 助手、管理长期记忆以及设置定时任务。你也可以先给我起个名字，之后随时能改。' },
        { role: 'ai', ts: '', text: '想直接开工的话，两个方向都行：帮你看一眼手头待确认的 2 条任务，或者直接把某个想法拆成独立会话去执行。你给个方向就行。' },
      ],
      'team-super': [
        { role: 'user', ts: '今天 09:42', text: '产品迭代：持续跟进需求，按版本开发交付' },
        {
          role: 'ai',
          ts: '',
          replyTo: '产品迭代：持续跟进需求，按版本开发交付',
          text: '收到，现在我根据你选的「产品迭代」方向，为你派发并组建对应的 Agent 团队协同推进。',
          dispatches: [
            { id: 'team-proto', name: '产品原型工程师', desc: '产品原型与需求设计', icon: 'grid' },
            { id: 'team-dev', name: '开发工程师', desc: '功能开发与代码交付', icon: 'code' },
            { id: 'team-qa', name: '测试工程师', desc: '质量验证与缺陷跟踪', icon: 'check' },
          ],
          summary: {
            lead: '团队已经就位，围绕「产品迭代」方向配了三个角色：',
            bullets: [
              { title: '产品原型工程师', text: '跟进需求，输出原型与交互说明，拆版本范围并定义验收标准。' },
              { title: '开发工程师', text: '按版本实现功能，提交可审查的变更并给出验证步骤。' },
              { title: '测试工程师', text: '设计并执行测试用例，输出缺陷报告，把控发布前质量。' },
            ],
          },
        },
        { role: 'user', ts: '', text: '查看 SpecX 交付的当前卡点' },
        { role: 'ai', ts: '', text: '「SpecX: 从讨论到可确认的研发输入 · SpecX 交付」目前完成了 Stage 1 的 1.1 读取讨论和 1.2 生成 Spec 草稿，停在 1.3 等待 Owner 确认范围与灰度比例。确认后我会自动派发给开发工程师与测试工程师进入 Stage 2。' },
      ],
      'team-proto': [
        { role: 'ai', ts: '今天 07:34', text: '添加完成。团队可以使用我啦，需要时直接把需求背景发给我，或者由团队助理派单给我。我擅长需求拆解、信息架构梳理和交互原型出图。' },
        { role: 'user', ts: '', text: '先帮我看下新版个人/团队助理的交互信息层级' },
        { role: 'ai', ts: '', text: '已整理好三栏信息架构方案：左侧增加「个人 / 团队」切换与成员导航，中间聚焦对话与任务总览/产物空间/Agent Flow 视图，右侧保留工牌工作台与记忆面板。需要我直接同步给开发工程师吗？' },
      ],
      'team-dev': [
        { role: 'ai', ts: '今天 07:31', text: '我可以直接在 Excalidraw 与 CodeAgent Desktop 仓库里写代码、修 Bug、提 PR。收到原型或 Spec 后会自动按仓库规范拆解提交并补齐回归单测。' },
        { role: 'user', ts: '', text: '当前手头有哪些代码变更在跑？' },
        { role: 'ai', ts: '', text: '正在推进「任务列表首屏偶发白屏修复」与「工作线依赖图与 rebase 顺序提示」，两项改动均已通过本地构建与类型检查，等待测试工程师完成回归验收。' },
      ],
      'team-qa': [
        { role: 'ai', ts: '今天 07:31', text: '我可以按需求和原型先写测试用例，覆盖边界条件、异常态与多主题视觉回归；开发提交后自动执行验收并输出证据报告。' },
        { role: 'user', ts: '', text: '帮我准备 SpecX 交付 Stage 2 的验收清单' },
        { role: 'ai', ts: '', text: '已生成 12 条核心验收用例，涵盖：输入快照一致性、Owner 确认门禁阻断、灰度比例回滚以及旧客户端接口向后兼容检查。' },
      ],
    },
    paMemories: [
      { id: 'm1', tag: '偏好', text: '任务详情页优先保持单 Agent 纯净对话流，不需要小队标签' },
      { id: 'm2', tag: '工作流', text: '每周一 09:30 自动汇总 AI Agent 产品趋势周报并发送摘要' },
      { id: 'm3', tag: '工程', text: '代码修改优先保持旧客户端接口向后兼容，附带单测回归证据' },
    ],
    paTeamMemories: [
      { id: 'tm1', tag: '协作规范', text: '新需求统一先由团队助理拆解，再按「产品原型 → 开发 → 测试」顺序流转' },
      { id: 'tm2', tag: '代码库', text: '前端变更必须同步验证默认浅/深色与 Obsidian Prism 主题对比度' },
      { id: 'tm3', tag: '发布门禁', text: '高风险发布前需由测试工程师输出回归报告并经 Owner 确认后方可灰度' },
    ],
    // Workspace Detail enhancements
    wsTaskFilter: 'all',     // 'all' | 'wait' | 'run' | 'done' | 'fail'
    wsTaskQuery: '',
    wsItemQuery: '',
    wsArtFilter: 'all',      // 'all' | 'code' | 'doc'
    wsRules: {},             // { [wsId]: string }
    wsSkills: {},            // { [wsId]: { [skillId]: boolean } }
    // Browser tool
    brUrl: '',
    brHistory: [],
    brHistIdx: -1,
    brAnnotOpen: false,
    brMobile: false,
    brZoom: 100,
    brNotes: [],
    // Terminal tool
    termLogs: {},            // { [taskId]: string[] }
    // Diff tool
    diffScope: 'round',      // 'round' | 'all' | 'unread' | 'read'
    diffScopeMenu: false,
    diffMoreMenu: false,
    diffQuery: '',
    diffActiveFile: null,
    diffSplit: false,
    diffWrap: false,
    diffTreeOpen: true,
    diffFoldersClosed: {},
    diffHunkOpen: {},
    diffCollapsed: {},
    diffRead: {},
    // Demo advance & live follow-ups
    demoAdvanced: {},
    followups: {},
    savedRail: null,
  };

  const INLINE_ICONS = {
    diff: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M12 10v6"/><path d="M9 18h6"/></svg>`,
    folderOpen: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18V6a2 2 0 0 1 2-2h4l2 3h7a2 2 0 0 1 2 2v1M3 18l3-7h16l-3 8H5a2 2 0 0 1-2-1Z"/></svg>`,
    sideR: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M15 3v18"/></svg>`,
    down: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    copy: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    eye: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`,
    msg: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    edit: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`,
    up: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`,
    downVote: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>`,
    refresh: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
    trace: (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 16v-4M12 16V8M16 16v-6"/></svg>`,
  };
  function twIc(name, sz = 14) {
    return INLINE_ICONS[name] ? INLINE_ICONS[name](sz) : ic(name, sz);
  }

  const TOOL_META = {
    summary: ['任务摘要', 'doc'],
    files: ['文件', 'folder'],
    browser: ['浏览器', 'globe'],
    terminal: ['终端', 'term'],
    diff: ['变更', 'diff'],
    chat: ['侧边聊天', 'msg'],
    trace: ['观测看板', 'trace'],
  };
  const TOOL_ORDER = ['files', 'terminal', 'browser', 'diff', 'chat', 'trace'];

  function deliveryArtifacts(t) {
    const artifacts = (t.arts || []).filter(a => !a.boardId && !/文件变更/.test(a.n));
    if (artifacts.length || t.workbenchId) return artifacts;
    return [
      { n: 'analysis-report.md', t: 'doc', m: ['分析报告', 'V1'] },
      { n: 'evidence.csv', t: 'data', m: ['证据明细', '1 条'], prev: '项目,结果\n任务,"' + t.title.replaceAll('"', '""') + '"' }
    ];
  }

  const artifactPath = name => name.includes('/') ? name : 'docs/' + name;
  const artifactStorageKey = (task, path) => 'codeagent.artifact.' + JSON.stringify([task.id, path]);

  function getWorkspaceFiles(t) {
    const list = [];
    deliveryArtifacts(t).forEach((a) => {
      const path = artifactPath(a.n);
      list.push({
        path,
        name: a.n.split('/').pop(),
        kind: a.t || 'doc',
        st: a.st || 'done',
        content: localStorage.getItem(artifactStorageKey(t, path)) ?? (a.prev || `# ${a.n}\n\n## 概要\n\n任务「${t.title}」生成的交付产物。\n\n- 当前状态：${a.st === 'verify' ? '待验证' : '已验证'}\n- 关联工作空间：${P(t.proj).label}`),
      });
    });
    const codeSamples = [
      {
        path: 'src/task/list.ts',
        name: 'list.ts',
        kind: 'code',
        st: 'done',
        content: `export interface TaskItem {\n  id: string;\n  title: string;\n  status: 'run' | 'wait' | 'verify' | 'done';\n}\n\nexport function normalizeTaskList(items?: TaskItem[]): TaskItem[] {\n  if (!Array.isArray(items)) return [];\n  return items.filter(Boolean);\n}`,
      },
      {
        path: 'src/task/resource.ts',
        name: 'resource.ts',
        kind: 'code',
        st: 'done',
        content: `export async function batchResourceStatus(ids: string[]) {\n  const res = await api.post('/resources/status', { ids });\n  return Object.fromEntries(res.items.map((x) => [x.id, x.state]));\n}\n\n// 旧客户端仍走单条接口，保持兼容\nexport const getResourceStatus = (id: string) => api.get(\`/resources/\${id}/status\`);`,
      },
      {
        path: 'tests/task-list.spec.ts',
        name: 'task-list.spec.ts',
        kind: 'code',
        st: 'done',
        content: `import { normalizeTaskList } from '../src/task/list';\n\ndescribe('normalizeTaskList', () => {\n  it('handles undefined first-frame payload safely', () => {\n    expect(normalizeTaskList(undefined)).toEqual([]);\n  });\n});`,
      },
      {
        path: 'docs/notes.md',
        name: 'notes.md',
        kind: 'doc',
        st: 'verify',
        content: `# ${t.title}\n\n## 核心结论\n\n${t.now}\n\n## 验收要点\n- 结果完整、来源可追溯\n- 首屏与异常边界均已覆盖`,
      },
    ];
    codeSamples.forEach((f) => {
      if (!list.some((x) => x.path === f.path)) list.push(f);
    });
    if (!roundReverted(t)) return list;
    const changes = roundFileChanges(t, list);
    return list.flatMap(file => {
      const change = changes.find(item => item.path === file.path);
      if (!change || localStorage.getItem(artifactStorageKey(t, file.path)) !== null) return [file];
      const previousLines = change.lines.filter(([kind]) => kind !== 'add').map(line => line[2]);
      if (!previousLines.length) return [];
      const context = (change.ctxLines || []).map(line => line[1]);
      return [{...file, content: context.concat(previousLines).join('\n')}];
    });
  }

  function fileTypeBadge(path) {
    const ext = (path.split('.').pop() || '').toLowerCase();
    if (ext === 'ts' || ext === 'tsx') return '<i class="tw-fbadge ts">TS</i>';
    if (ext === 'js' || ext === 'jsx') return '<i class="tw-fbadge js">JS</i>';
    if (ext === 'md' || ext === 'mdx') return '<i class="tw-fbadge md">M↓</i>';
    if (ext === 'json') return '<i class="tw-fbadge json">{}</i>';
    return '<i class="tw-fbadge doc">F</i>';
  }

  const undoKey = t => 'codeagent.revertedRound.' + t.id;
  const roundReverted = t => localStorage.getItem(undoKey(t)) === '1';

  function getDiffFiles(t) {
    return roundReverted(t) ? [] : roundFileChanges(t, getWorkspaceFiles(t));
  }

  function roundFileChanges(t, files) {
    const docFile = files.find((f) => f.path.endsWith('.md')) || { path: 'docs/notes.md', name: 'notes.md' };
    return [
      {
        path: 'src/task/list.ts',
        name: 'list.ts',
        add: 4,
        del: 3,
        hiddenCtx: 2,
        ctxLines: [
          [1, "import { batchResourceStatus } from './resource';"],
          [2, "import type { Page } from './types';"],
        ],
        lines: [
          ['ctx', 3, 'export async function listTasks(page: Page) {'],
          ['del', 4, '  for (const task of page.items) {'],
          ['del', 5, '    task.resource = await getResourceStatus(task.id)'],
          ['del', 6, '  }'],
          ['add', 4, '  const ids = page.items.map(t => t.id)'],
          ['add', 5, '  // 20 次串行请求 → 1 次批量请求'],
          ['add', 6, '  const status = await batchResourceStatus(ids)'],
          ['add', 7, '  page.items.forEach(t => (t.resource = status[t.id]))'],
          ['ctx', 8, '  return page'],
          ['ctx', 9, '}'],
        ],
      },
      {
        path: 'src/task/resource.ts',
        name: 'resource.ts',
        add: 7,
        del: 0,
        hiddenCtx: 0,
        lines: [
          ['add', 1, 'export async function batchResourceStatus(ids: string[]) {'],
          ['add', 2, '  const res = await api.post("/resource/status:batch", { ids })'],
          ['add', 3, '  return Object.fromEntries(res.items.map(i => [i.id, i.status]))'],
          ['add', 4, '}'],
          ['add', 5, ''],
          ['add', 6, '// 旧客户端仍走单条接口，保持兼容'],
          ['add', 7, 'export const getResourceStatus = (id: string) => api.get(`/resource/${id}`)'],
        ],
      },
      {
        path: 'tests/task-list.spec.ts',
        name: 'task-list.spec.ts',
        add: 7,
        del: 0,
        hiddenCtx: 0,
        lines: [
          ['add', 1, 'describe("listTasks", () => {'],
          ['add', 2, '  it("翻页只发起 1 次资源状态请求", async () => {'],
          ['add', 3, '    const spy = jest.spyOn(api, "post")'],
          ['add', 4, '    await listTasks(makePage(20))'],
          ['add', 5, '    expect(spy).toHaveBeenCalledTimes(1)'],
          ['add', 6, '  })'],
          ['add', 7, '})'],
        ],
      },
      {
        path: docFile.path,
        name: docFile.name,
        add: 3,
        del: 1,
        hiddenCtx: 0,
        lines: [
          ['ctx', 1, `# ${t.title}`],
          ['del', 2, '- 原因：待排查'],
          ['add', 2, '- 原因：每条任务单独请求资源状态，翻页触发 20 次请求'],
          ['add', 3, '- 修复：改为批量接口，保留旧客户端兼容行为'],
          ['add', 4, '- 验证：回归 32 / 32 通过'],
        ],
      },
    ];
  }

  function ensureTaskSync(t) {
    if (TW.lastTaskId !== t.id) {
      TW.lastTaskId = t.id;
      resetObservation();
      S.messageDraft = '';
      TW.openTools = t.workbenchId ? ['browser','summary'] : ['summary'];
      TW.activeTool = TW.openTools[0];
      if (t.workbenchId || TW.brHistory.some(url=>personalWorkbenches.previewId(url))) {
        TW.brUrl=t.workbenchId ? personalWorkbenches.previewUrl(t.workbenchId) : '';
        TW.brHistory=TW.brUrl?[TW.brUrl]:[];TW.brHistIdx=TW.brHistory.length-1;
        TW.brAnnotOpen=false;TW.brNotes=[];
      }
      if (t.workbenchId) S.rOpen=true;
      TW.addMenuOpen = false;
      TW.activeFilePath = null;
      TW.filePreviewMode = false;
      TW.fileReviewOpen = false;
    }
  }

  function restoreRailIfSaved() {
    if (TW.savedRail !== null) {
      S.railOpen = TW.savedRail;
      TW.savedRail = null;
    }
  }

  function openTool(id) {
    if (!TW.openTools.includes(id)) TW.openTools.push(id);
    TW.activeTool = id;
    TW.addMenuOpen = false;
    if ((id === 'files' || id === 'diff' || id === 'trace') && S.domRW < 560) S.domRW = 600;
    // Auto-collapse left sidebar on narrow viewports when opening split tool views
    if ((id === 'files' || id === 'diff' || id === 'trace') && window.innerWidth < 1380) {
      if (TW.savedRail === null && S.railOpen) {
        TW.savedRail = true;
        S.railOpen = false;
      }
    } else if (id === 'summary') {
      restoreRailIfSaved();
    }
    S.rOpen = true;
  }

  function supportsFilePreview(name) {
    return /\.(md|markdown|html?|csv)$/i.test(name);
  }

  function openFileInTool(t, filePath) {
    const files = getWorkspaceFiles(t);
    const target = files.find((f) => f.path === filePath || f.name === filePath) || files[0];
    TW.activeFilePath = target.path;
    TW.filePreviewMode = supportsFilePreview(target.name);
    openTool('files');
  }

  async function artifactDialog(task, file, editing) {
    if (!editing) {
      const attachment = new File([file.content], file.name, {type: /\.csv$/i.test(file.name) ? 'text/csv' : 'text/plain'});
      const payload = {title: file.name, files: [attachment]};
      if (navigator.canShare?.(payload)) {
        try { await navigator.share(payload); return; }
        catch (error) { if (error.name === 'AbortError') return; }
      }
    }
    const dialog = document.createElement('dialog');
    dialog.className = 'board-pop task-action-dialog pb-dialog tw-art-dialog';
    dialog.setAttribute('aria-labelledby', 'tw-art-title');
    dialog.innerHTML = `<form><header><h2 id="tw-art-title">${editing ? '编辑产物' : '分享产物'}</h2>
      <button type="button" class="iconbtn" data-dismiss aria-label="关闭">${ic('x',16)}</button></header>
      <label>${esc(file.name)}<textarea rows="10" ${editing ? '' : 'readonly'}></textarea></label>
      <p role="alert" hidden></p><footer><button type="button" class="btn sec" data-dismiss>取消</button>
      <button type="submit" class="btn pri">${editing ? '保存' : '复制内容'}</button></footer></form>`;
    document.body.append(dialog);
    const field = dialog.querySelector('textarea');
    field.value = file.content;
    dialog.querySelectorAll('[data-dismiss]').forEach(button => button.onclick = () => dialog.close());
    dialog.onclose = () => dialog.remove();
    dialog.querySelector('form').onsubmit = async event => {
      event.preventDefault();
      try {
        if (editing) localStorage.setItem(artifactStorageKey(task, file.path), field.value);
        else await navigator.clipboard.writeText(field.value);
      } catch {
        const alert = dialog.querySelector('[role=alert]');
        alert.textContent = editing ? '保存失败，请重试。' : '请复制已选中的文件内容。';
        alert.hidden = false;
        if (!editing) { field.focus(); field.select(); }
        return;
      }
      dialog.close();
      if (editing) render();
      toast(editing ? '产物已保存' : '已复制产物内容');
    };
    dialog.showModal();
  }

  function highlightedLines(text, language) {
    const aliases = { htm:'markup', mjs:'javascript', cjs:'javascript', py:'python', sh:'bash', yml:'yaml' };
    const key = Object.hasOwn(aliases, language) ? aliases[language] : language;
    const grammar = Object.hasOwn(Prism.languages, key) && Prism.languages[key];
    if (!grammar || typeof grammar !== 'object') return text.split('\n').map(esc);
    const lines = [''];
    function append(token, classes) {
      if (Array.isArray(token)) {
        token.forEach(item => append(item, classes));
      } else if (typeof token === 'string') {
        token.split('\n').forEach((part, i) => {
          if (i) lines.push('');
          if (part) lines[lines.length - 1] += classes ? `<span class="${classes}">${esc(part)}</span>` : esc(part);
        });
      } else {
        append(token.content, [classes, ...[token.type].concat(token.alias || []).map(type => 'tw-syn-' + type)].filter(Boolean).join(' '));
      }
    }
    append(Prism.tokenize(text, grammar), '');
    return lines;
  }

  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    toast(msg);
  }

  function renderFilePreview(text, name) {
    const raw = String(text || '');
    if (/\.html?$/i.test(name)) {
      return `<iframe class="tw-html-preview" sandbox title="HTML 预览" srcdoc="${esc(raw).replaceAll('"', '&quot;')}"></iframe>`;
    }
    if (/\.csv$/i.test(name)) {
      const rows = raw.trim().split('\n').map((r) => r.split(','));
      return `<table style="width:100%;border-collapse:collapse;font-size:12px">
        ${rows.map((cols, ri) => `<tr>${cols.map((c) => `<${ri === 0 ? 'th' : 'td'} style="text-align:left;padding:7px 9px;border-bottom:1px solid var(--tw-bd);color:${ri === 0 ? 'var(--tw-fg)' : 'var(--tw-fg-2)'}">${esc(c)}</${ri === 0 ? 'th' : 'td'}>`).join('')}</tr>`).join('')}
      </table>`;
    }
    const lines = raw.split('\n');
    const blocks = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const fence = /^ {0,3}(`{3,}|~{3,})\s*([\w-]*)/.exec(line);
      if (fence) {
        const code = [];
        const end = new RegExp('^ {0,3}' + fence[1][0] + '{' + fence[1].length + ',}\\s*$');
        while (++i < lines.length && !end.test(lines[i])) code.push(lines[i]);
        blocks.push(`<pre class="tw-highlight"><code>${highlightedLines(code.join('\n'), fence[2].toLowerCase()).join('\n')}</code></pre>`);
      } else if (line.startsWith('## ')) blocks.push(`<h2>${esc(line.slice(3))}</h2>`);
      else if (line.startsWith('# ')) blocks.push(`<h1>${esc(line.slice(2))}</h1>`);
      else if (line.startsWith('- ')) blocks.push(`<li>${esc(line.slice(2))}</li>`);
      else if (line.trim()) blocks.push(`<p>${esc(line)}</p>`);
    }
    return `<div class="tw-md">${blocks.join('')}</div>`;
  }

  /* ---------------------- Center Stream (Reference Timeline) ---------------------- */
  function renderUnifiedStream(t) {
    const arts = t.arts || [];
    const workbench = arts.find(a=>a.boardId);
    const diffs = getDiffFiles(t);
    const files = getWorkspaceFiles(t);
    const stages = t.stages || [];
    const decided = DATA.rt.decided[t.id];
    const isRunning = t.st === 'run';
    const isPendingDecision = Boolean(t.intervene && decided === undefined);
    const parallelTask = t.launchConfig?.parallelStepId || t.workflow?.stages?.some(stage=>stage.steps.some(step=>step.parallel));
    const showDelivery = !isPendingDecision && (arts.length > 0 || (isRunning && !parallelTask) || t.st === 'done' || t.st === 'verify');

    const flowPre = (FLOW[t.id] && Array.isArray(FLOW[t.id].pre)) ? FLOW[t.id].pre : [];
    const twStepIc = (kind) => {
      switch (kind) {
        case 'think':
          return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 5.5a2 2 0 1 1 2.5-1.94A2 2 0 1 1 10.5 5.5a2 2 0 1 1 0 5 2 2 0 1 1-2.5 1.94A2 2 0 1 1 5.5 10.5a2 2 0 1 1 0-5Z"/><circle cx="8" cy="8" r="1.1"/></svg>';
        case 'eye':
          return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.75 8s2.25-4 6.25-4 6.25 4 6.25 4-2.25 4-6.25 4-6.25-4-6.25-4Z"/><circle cx="8" cy="8" r="1.75"/></svg>';
        case 'file':
          return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2H4.75A1.25 1.25 0 0 0 3.5 3.25v9.5A1.25 1.25 0 0 0 4.75 14h6.5a1.25 1.25 0 0 0 1.25-1.25V5L9.5 2Z"/><path d="M9.5 2v3h3"/></svg>';
        case 'sub':
          return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="5.2" r="2.4"/><path d="M3.2 13.4c.55-2.3 2.35-3.6 4.8-3.6s4.25 1.3 4.8 3.6"/></svg>';
        case 'wrench':
        default:
          return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.4 2.6a3.1 3.1 0 0 0-3.7 4.2L2.8 10.7a1.35 1.35 0 1 0 1.9 1.9l3.9-3.9a3.1 3.1 0 0 0 4.2-3.7l-1.8 1.8-1.8-.4-.4-1.8 1.6-2Z"/></svg>';
      }
    };
    const renderRichProse = (text) => esc(text || '')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="tw-inline-code">$1</code>');
    const findFileDiff = (fileName, detailStr) => {
      const mAdd = String(detailStr || '').match(/\+(\d+)/);
      const mDel = String(detailStr || '').match(/[−-](\d+)/);
      if (mAdd || mDel) return { add: mAdd ? Number(mAdd[1]) : 0, del: mDel ? Number(mDel[1]) : 0 };
      if (!fileName || !Array.isArray(t.files)) return null;
      const hit = t.files.find((f) => Array.isArray(f) && (f[1] === fileName || f[1].endsWith('/' + fileName) || fileName.endsWith('/' + f[1])));
      if (!hit) return null;
      return { add: Number(hit[2] || 0), del: Number(hit[3] || 0) };
    };
    const normalizeToolStep = (act, detail) => {
      const a = String(act || '');
      const d = String(detail || '');
      if (/已思考|思考/.test(a)) {
        return { icon: 'think', kindLabel: '思考', catLabel: '思考', detail: d };
      }
      if (/读取文件/.test(a)) {
        const fn = d.split('·')[0].trim();
        return { icon: 'eye', kindLabel: '已读取文件', catLabel: '已读取文件', detail: fn || d, fileName: fn };
      }
      if (/编辑文件|修改文件|写入文件|新建文件/.test(a)) {
        const fn = d.split('·')[0].trim();
        return { icon: 'file', kindLabel: '已修改文件', catLabel: '已修改文件', detail: fn || d, fileName: fn, diff: findFileDiff(fn, d) };
      }
      const cleanDetail = d ? `${a} · ${d}` : a;
      return { icon: 'wrench', kindLabel: '已调用工具', catLabel: '调用工具', detail: /调用工具/.test(a) ? d : cleanDetail };
    };
    const renderFlowItems = (items) => {
      const blocks = [];
      let curGroup = null;
      const pushStep = (step) => {
        if (!curGroup) {
          curGroup = { type: 'group', steps: [] };
          blocks.push(curGroup);
        }
        curGroup.steps.push(step);
      };
      items.forEach((blk) => {
        if (!Array.isArray(blk)) return;
        const kind = blk[0];
        if (kind === 'say') {
          curGroup = null;
          blocks.push({ type: 'say', text: blk[1] });
          return;
        }
        if (kind === 'think') {
          pushStep({ icon: 'think', kindLabel: '思考', catLabel: '思考', detail: blk[1] });
          return;
        }
        if (kind === 'sub') {
          const isSubRun = blk[3] === 'run';
          pushStep({
            icon: 'sub',
            kindLabel: '已协调子智能体',
            catLabel: '协调子智能体',
            detail: blk[2] ? `${blk[1]} · ${blk[2]}` : blk[1],
            isSub: true,
            isRunning: isSubRun,
          });
          return;
        }
        if (kind === 'tools' && Array.isArray(blk[2])) {
          blk[2].forEach(([act, detail]) => pushStep(normalizeToolStep(act, detail)));
        }
      });

      return blocks.map((b) => {
        if (b.type === 'say') {
          return `<p class="tw-prose">${renderRichProse(b.text)}</p>`;
        }
        const cats = [];
        b.steps.forEach((st) => {
          if (st.catLabel && !cats.includes(st.catLabel)) cats.push(st.catLabel);
        });
        const summaryTitle = `${b.steps.length} 步 · ${cats.slice(0, 3).join('、')}`;
        return `<details class="tw-tool-group" open>
          <summary>${ic('chevd', 11)}<span>${esc(summaryTitle)}</span></summary>
          <div class="tw-tool-steps">
            ${b.steps.map((st) => {
              const trail = st.isSub
                ? `<span class="tw-step-trail tw-step-arrow" aria-hidden="true">↗</span>`
                : (st.diff && (st.diff.add || st.diff.del))
                  ? `<span class="tw-step-trail tw-step-diff">${st.diff.add ? `<em class="add">+${st.diff.add}</em>` : ''}${st.diff.del ? `<em class="del">-${st.diff.del}</em>` : ''}</span>`
                  : '';
              const inner = `
                <span class="tw-tool-step-ico ${st.isRunning ? 'run' : ''}">${twStepIc(st.icon)}</span>
                <span class="tw-step-text" title="${esc(st.kindLabel + (st.detail ? ' · ' + st.detail : ''))}">
                  <span class="tw-step-kind">${esc(st.kindLabel)}</span>${st.detail ? `<span class="tw-step-sep">·</span><span class="tw-step-detail">${esc(st.detail)}</span>` : ''}
                </span>
                ${trail}
              `;
              if (st.fileName) {
                return `<button type="button" class="tw-tool-step is-clickable" data-act="twOpenFile" data-v="${esc(st.fileName)}">${inner}</button>`;
              }
              if (st.isSub) {
                return `<button type="button" class="tw-tool-step is-clickable" data-act="twOpenTool" data-v="trace">${inner}</button>`;
              }
              return `<div class="tw-tool-step">${inner}</div>`;
            }).join('')}
          </div>
        </details>`;
      }).join('');
    };

    const fallbackFlow = [
      ['think', '需要读取授权资料，先确认输入范围与依赖。'],
      ['say', `我先核对「${t.title}」的目标与可用资料，再按计划逐步执行。`],
      ['tools', `执行工具 ${Math.max(2, stages.length)} 次`, [
        ['读取文件', files[0]?.path || 'src/task/list.ts'],
        ['调用工具', t.kind === 'code' ? 'repo.search · 定位核心模块' : 'space.search · 检索上下文资料'],
        ['已思考', '已抽取关键信息与影响面，准备输出结构化结果。'],
      ]],
      ['say', t.now || '已确认需要处理的要点，开始执行并汇总证据。'],
    ];

    const activeWf = t.workflow ? getActiveWfStep(t) : null;
    if (activeWf?.st === 'pend' || (parallelTask && t.st === 'pending')) {
      return `
        <div class="tw-user-bubble">${esc(activeWf?.prompt || t.title)}</div>
        <div class="tw-wf-pend-card">
          ${wfStatusIcon('pend')}
          <div>
            <b>${esc(activeWf?.label || t.title)} · 待执行</b>
            <p>${esc(activeWf?.summary || '前置步骤完成后自动触发执行。')}</p>
          </div>
        </div>`;
    }

    const traceLabel = workbench ? '工作台搭建专家' : activeWf?.st === 'run'
      ? `${activeWf.label} · ${activeWf.parallel ? '并行执行中' : '执行中'}`
      : activeWf?.parallel
      ? `${activeWf.label} · ${activeWf.summary}`
      : activeWf
      ? `${activeWf.label} · ${activeWf.dur==='—'?'已完成':'用时 '+(activeWf.dur || '4.2s')}`
      : isRunning
      ? '执行中 · 已耗时 4m18s'
      : `已完成 ${t.execDur || (t.kind === 'code' ? '6m42s' : '3m15s')}`;

    const wfFlow = activeWf ? [
      ['think', `当前执行 Workflow 步骤「${activeWf.label}」，先核对输入上下文与依赖。`],
      ['say', `我先核对「${t.title}」的目标与可用资料，按步骤 ${activeWf.id} 推进执行。`],
      ['tools', '执行工具 3 次', [
        ['读取文件', 'task-spec.md'],
        ['调用工具', activeWf.id === '1.1' ? 'space.search · 检索话题讨论' : 'doc.extract · 抽取结构化 Spec 草稿'],
        ['已思考', activeWf.summary || '已确认需要处理的要点，开始执行并汇总证据。'],
      ]],
      ['say', activeWf.summary || t.now],
    ] : null;

    const rawFlow = parallelTask ? [
      ['say', activeWf?.st==='run' && !t.launchConfig?.parallelStepId ? t.now : activeWf?.prompt || stages[0]?.[2] || t.title]
    ] : wfFlow || (flowPre.length ? flowPre : fallbackFlow);
    const execShouldOpen = isRunning || isPendingDecision;
    let execItems = rawFlow;
    let finalSummaryText = '';
    if (!execShouldOpen && rawFlow.length > 1 && Array.isArray(rawFlow[rawFlow.length - 1]) && rawFlow[rawFlow.length - 1][0] === 'say') {
      finalSummaryText = rawFlow[rawFlow.length - 1][1];
      execItems = rawFlow.slice(0, -1);
    }

    return `
      <div class="tw-user-bubble">${esc(t.workflow && t.launchConfig ? t.launchConfig.prompt : activeWf ? (activeWf.prompt || t.title) : workbench ? t.launchConfig.prompt : t.title)}</div>

      <details class="tw-exec-root" ${execShouldOpen ? 'open' : ''}>
        <summary>
          <span>${traceLabel}</span>
          ${ic('chevd', 12)}
        </summary>
        <div class="tw-exec-body">
          ${renderFlowItems(execItems)}
        </div>
      </details>

      ${finalSummaryText ? `<p class="tw-prose tw-final-prose">${renderRichProse(finalSummaryText)}</p>` : ''}

      ${isPendingDecision ? `
        <div class="tw-decision">
          <div class="tw-decision-head">
            <span class="chip wait"><i class="d"></i>需要确认</span>
            <span>3 分钟前 · 等待你拍板后继续</span>
          </div>
          <h3>${esc(t.intervene.q)}</h3>
          <p class="tw-decision-why">${esc(t.intervene.why || t.intervene.d || '')}</p>
          ${t.intervene.scope ? `<div class="tw-decision-scope">${esc(t.intervene.scope)}</div>` : ''}
          <div class="tw-decision-opts">
            ${t.intervene.opts.map(([title, desc], oi) => `
              <button type="button" class="tw-opt-btn" data-act="twDecide" data-v="${oi}">
                <span class="tw-opt-radio"></span>
                <span class="tw-opt-copy">
                  <b>${esc(title)}</b>
                  <small>${esc(desc)}</small>
                </span>
              </button>`).join('')}
          </div>
        </div>` : ''}

      ${t.st === 'fail' ? `
        <div class="tw-fail-card">
          <div class="tw-fail-copy">
            <b>任务执行中断</b>
            <p>${esc(t.now || '上游依赖或环境检查未通过，可一键重新发起执行。')}</p>
          </div>
          <button type="button" class="btn sm acc" data-act="twRetryTask">${twIc('refresh', 12)}重新发起</button>
        </div>` : ''}

      ${(t.workbenchTurns || TW.followups[t.id] || []).map((f) => `
        <div class="tw-user-bubble">${esc(f.q)}</div>
        ${workbench ? `<p class="tw-prose">${esc(f.reply)}</p>` : f.pending
          ? `<div class="tw-tool-step"><span class="tw-tool-step-ico run">${ic('clock', 12)}</span><div><b>正在处理追问…</b> <span class="ter">· 检索当前任务上下文</span></div></div>`
          : `<details class="tw-tool-group" open>
              <summary>${ic('chevd', 11)}<span>执行工具 1 次</span></summary>
              <div class="tw-tool-steps">
                <div class="tw-tool-step"><span class="tw-tool-step-ico">${ic('check', 12)}</span><div><b>${esc(f.tool)}</b> <span class="ter">· 已结合当前任务上下文完成补充</span></div></div>
              </div>
            </details>
            <p class="tw-prose">${esc(f.reply)}</p>`}
      `).join('')}

      ${workbench ? `<button type="button" class="tw-deliv-art-card" data-act="benchOpen" data-v="${workbench.boardId}">
        <span class="tw-deliv-art-badge doc">${ic('nav-home',16)}</span><span class="tw-deliv-art-copy"><b>${esc(workbench.n)}</b><small>打开工作台</small></span>${ic('chev',14)}</button>` : showDelivery ? (() => {
        const totalAdd = diffs.reduce((s, f) => s + f.add, 0);
        const totalDel = diffs.reduce((s, f) => s + f.del, 0);
        const shownArts = deliveryArtifacts(t).slice(0, 2);
        return `<div class="tw-deliv-wrap">
          <div class="tw-deliv-label">产物汇总：</div>
          <div class="tw-deliv-edits">
            <div class="tw-deliv-edits-h">
              <span class="tw-deliv-edit-ico">${ic('change-summary', 21)}</span>
              <div class="tw-deliv-edit-title">
                <b>${diffs.length ? '已编辑 ' + diffs.length + ' 个文件' : '已撤销本轮变更'}</b>
                <span class="tw-deliv-edit-stats">
                  <span class="tw-diff-stat-add">+${totalAdd}</span>
                  ${totalDel ? `<span class="tw-diff-stat-del">−${totalDel}</span>` : ''}
                </span>
              </div>
              <button type="button" class="tw-deliv-undo" data-act="${diffs.length ? 'twUndoRound' : 'twRestoreRound'}" data-v="${esc(t.id)}">${diffs.length ? '撤销' : '恢复'}${ic('undo-round', 14)}</button>
              <button type="button" class="tw-deliv-diff-btn" data-act="twOpenTool" data-v="diff">查看变更</button>
            </div>
            <div class="tw-deliv-edit-list">
              ${diffs.map((f) => `
                <button type="button" class="tw-deliv-edit-row" data-act="twOpenFile" data-v="${esc(f.path)}">
                  <span>${esc(f.path)}</span>
                  <span class="tw-deliv-edit-stats">
                    <span class="tw-diff-stat-add">+${f.add}</span>
                    ${f.del ? `<span class="tw-diff-stat-del">−${f.del}</span>` : ''}
                  </span>
                </button>`).join('')}
            </div>
          </div>

          ${shownArts.map((a) => {
            const cls = a.t === 'data' || String(a.n).endsWith('.csv') ? 'data' : a.t === 'code' ? 'code' : 'doc';
            const ico = artifactIcon(a);
            const sub = (a.m && a.m.length) ? a.m.join(' · ') : (cls === 'data' ? '数据明细' : '文档产物 · V1');
            const path = esc(artifactPath(a.n)).replaceAll('"', '&quot;');
            return `<div class="tw-deliv-art-card">
              <button type="button" class="tw-art-open" data-act="twOpenFile" data-v="${path}" title="${path}">
                <span class="tw-deliv-art-badge ${cls}">${ic(ico, 16)}</span>
                <span class="tw-deliv-art-copy"><b>${esc(a.n)}</b><small>${esc(sub)}</small></span>
              </button>
              <div class="tw-art-actions">
                <button type="button" class="tw-icon-btn tip" data-act="twArtifactFolder" data-v="${path}" data-tip="打开文件夹" aria-label="打开文件夹">${twIc('folderOpen', 16)}</button>
                <button type="button" class="tw-icon-btn tip" data-act="twArtifactEdit" data-v="${path}" data-tip="编辑" aria-label="编辑">${twIc('edit', 16)}</button>
                <button type="button" class="btn sm acc" data-act="twArtifactShare" data-v="${path}">${ic('art-share', 15)}分享</button>
              </div>
            </div>`;
          }).join('')}

          <button type="button" class="tw-deliv-more" data-act="twOpenTool" data-v="files">
            <span>查看更多产物 ${files.length}</span>${ic('chev', 12)}
          </button>

          <div class="tw-deliv-foot">
            <div class="tw-deliv-acts">
              <button type="button" data-act="toast" data-v="已收到正面反馈" title="赞">${twIc('up', 13)}</button>
              <button type="button" data-act="toast" data-v="已收到反馈，将持续优化" title="踩">${twIc('downVote', 13)}</button>
              <button type="button" data-act="toast" data-v="已复制产物汇总" title="复制">${twIc('copy', 13)}</button>
              <button type="button" data-act="toast" data-v="已重新生成产物汇总" title="重试">${twIc('refresh', 13)}</button>
            </div>
            <span class="tw-deliv-time">2026-10-27 21:10:00</span>
            <span class="tw-deliv-ai-note">内容由 AI 生成，仅供参考</span>
          </div>
          ${(typeof isPostTaskRecEnabled !== 'function' || isPostTaskRecEnabled()) && (t.st === 'done' || t.st === 'verify' || (Array.isArray(t.nextRecs) && t.nextRecs.length)) ? (() => {
            const allRecs = (Array.isArray(t.nextRecs) && t.nextRecs.length) ? t.nextRecs : [
              { kind: 'skill', skill: '编写计划', label: `使用 /编写计划 技能，拆解「${t.title.slice(0, 14)}」后续迭代`, prompt: `使用 /编写计划 技能，基于「${t.title}」的交付结果拆解下一步迭代计划` },
              { kind: 'expert', expert: '编码规范与静态告警修复专家', label: '@编码规范与静态告警修复专家 复核本次代码变更', prompt: `@编码规范与静态告警修复专家 复核「${t.title}」涉及的全部代码变更与边界条件` },
              { kind: 'prompt', label: '生成本次任务的变更说明与验收清单', prompt: `请基于「${t.title}」的改动输出一份简洁的发布变更说明与回归验收清单` },
              { kind: 'skill', skill: '代码库结构分析', label: `使用 /代码库结构分析 技能，检查「${t.title.slice(0, 12)}」上下游依赖`, prompt: `使用 /代码库结构分析 技能，分析「${t.title}」改动对上下游模块的影响面` },
              { kind: 'expert', expert: '前端性能优化专家', label: '@前端性能优化专家 评估本次改动的渲染与内存开销', prompt: `@前端性能优化专家 评估「${t.title}」本次代码变更的性能表现并提出优化建议` },
              { kind: 'prompt', label: '把本次交付要点整理成一页周报摘要', prompt: `请将「${t.title}」的核心产出、关键指标与下一步计划整理成 3 条要点周报摘要` },
            ];
            const page = (TW.nextRecPage && TW.nextRecPage[t.id]) || 0;
            const totalPages = Math.max(1, Math.ceil(allRecs.length / 3));
            const start = (page % totalPages) * 3;
            const recs = allRecs.slice(start, start + 3);
            return `<div class="tw-next-recs" role="region" aria-label="下一步智能推荐">
              ${recs.map((rec, ri) => {
                const absIdx = start + ri;
                let htmlLabel = esc(rec.label);
                if (rec.kind === 'skill' && rec.skill) {
                  const tok = `<span class="tw-rec-inline-tok">${ic('skill', 12)}<b>${esc(rec.skill)}</b></span>`;
                  htmlLabel = htmlLabel.includes('/' + esc(rec.skill))
                    ? htmlLabel.replace('/' + esc(rec.skill), tok)
                    : `使用 ${tok} 技能，${htmlLabel}`;
                } else if (rec.kind === 'expert' && rec.expert) {
                  const avSrc = window.codeagentBridge?.expertAvatar ? window.codeagentBridge.expertAvatar(rec.expert) : '';
                  const tok = `<span class="tw-rec-inline-tok is-exp">${avSrc ? `<img src="${avSrc}" width="16" height="16" alt="">` : ''}<b>${esc(rec.expert)}</b></span>`;
                  htmlLabel = htmlLabel.includes('@' + esc(rec.expert))
                    ? htmlLabel.replace('@' + esc(rec.expert), `请 ${tok}`)
                    : `请 ${tok} ${htmlLabel}`;
                }
                return `<button type="button" class="tw-next-rec-pill" data-act="twLaunchRec" data-v="${esc(t.id + '|' + absIdx)}">
                  <span class="tw-next-rec-txt">${htmlLabel}</span><i class="tw-next-rec-arr" aria-hidden="true">↗</i>
                </button>`;
              }).join('')}
              ${totalPages > 1 ? `<button type="button" class="tw-next-rec-shuffle" data-act="twNextRecShuffle" data-v="${esc(t.id)}">${twIc('refresh', 12)}<span>换一换</span></button>` : ''}
            </div>`;
          })() : ''}
        </div>`;
      })() : ''}`;
  }

  /* ---------------------- Right Panel: 任务摘要 ---------------------- */
  function artifactTarget(artifact, action, value) {
    return `data-act="${artifact.boardId?'benchOpen':action}" data-v="${esc(artifact.boardId || value).replaceAll('"','&quot;')}"`;
  }
  function artifactIcon(a) {
    if (a.boardId) return 'nav-home';
    if (/\.mdx?$/i.test(a.n)) return 'art-markdown';
    return ({data:'art-table', media:'art-image', code:'code'})[a.t] || 'doc';
  }

  const collapsedSummarySections = new Set();
  function renderToolSummary(t) {
    function sectionToggle(id, label, count = '') {
      const expanded = !collapsedSummarySections.has(t.id + '/' + id);
      return `<button type="button" class="tw-summary-toggle" data-act="twToggleSummary" data-v="${id}" aria-expanded="${expanded}"><span>${label}</span>${ic('chevd',13)}${count === '' ? '' : `<small>${count}</small>`}</button>`;
    }
    const files = getWorkspaceFiles(t);
    const arts = t.arts || [];
    const steps = getWfAllSteps(t);
    const stages = steps.length
      ? steps.map(step=>[step.st,step.label,step.summary || step.prompt,step.parallel])
      : t.stages || [];
    const doneCnt = stages.filter((s) => s[0] === 'done').length;
    const compressed = !!TW.ctxCompressed[t.id];
    const pct = compressed ? 18 : 34;
    const segRules = compressed ? 5 : 8;
    const segFiles = compressed ? 9 : 19;
    const segOther = compressed ? 4 : 7;

    const ctxList =
      TW.ctxSubTab === 'rules'
        ? [{ path: 'CLAUDE.md', label: 'CLAUDE.md', meta: '工作区规约' }, { path: 'DESIGN.md', label: 'DESIGN.md', meta: '客户端规范' }]
        : TW.ctxSubTab === 'files'
          ? files.slice(0, 3).map((f) => ({ path: f.path, label: f.path, meta: '' }))
          : [{ path: '', label: '系统指令与工具定义', meta: '14.2k Token' }, { path: '', label: '后台检索索引', meta: '4.6k Token' }];

    return `<div class="tw-sum-wrap">
      <div>
        <div class="tw-sum-title-row">
          <h2 class="tw-sum-title">${esc(t.title)}</h2>
          ${chip(t.st)}
        </div>
        <dl class="tw-kv">
          <dt>负责</dt><dd>Vinnie · ${t.kind === 'code' ? 'CodeAgent' : 'OfficeACE'}</dd>
          <dt>触发</dt><dd>${esc(t.trigger || '临时触发 · Vinnie')}</dd>
          <dt>来源</dt><dd>${esc(P(t.proj).label)} / 我的任务 · ${esc(t.launchConfig?.target || (isCloudTask(t) ? '云端' : '本地'))}</dd>
          <dt>验收</dt><dd>结果完整、来源可追溯，按当前目标版本确认。</dd>
        </dl>
      </div>

      <div class="tw-sec-block">
        <div class="tw-sec-head">${sectionToggle('progress','进展',doneCnt+' / '+stages.length)}</div>
        <ol class="tw-steps">
          ${stages.map(([st, name, desc, parallel]) => `
            <li class="${st}">
              <span class="tw-step-ico">${ic(st === 'done' ? 'check' : st === 'run' ? 'clock' : 'more', 14)}</span>
              <details>
                <summary>
                  <span>${esc(name)}</span>
                  ${st === 'run' ? `<span class="tw-step-pct">${parallel?'并行执行中':steps.length || t.launchConfig?.parallelStepId?'执行中':'90%'}</span>` : ''}
                </summary>
                <p>${esc(desc)}</p>
              </details>
            </li>`).join('')}
        </ol>
      </div>

      <div class="tw-sec-block">
        <div class="tw-sec-head">${sectionToggle('artifacts','任务产物',arts.length)}</div>
        ${arts.length
          ? `<div>${arts.map((a) => `
              <button type="button" class="tw-file-row" ${artifactTarget(a,'twOpenFile',a.n)}>
                ${ic(artifactIcon(a), 14)}
                <span>${esc(a.n)}</span>
                <small>${a.st === 'verify' ? '待验证' : '已验证'}</small>
              </button>`).join('')}</div>`
          : `<div class="tw-art-empty">${ic('doc', 24)}<span>执行完成后，产物会出现在这里</span></div>`}
      </div>

      <div class="tw-sec-block">
        <div class="tw-sec-head">
          ${sectionToggle('context','上下文')}
          <button type="button" class="tw-pill-btn ${compressed ? 'on' : ''}" data-act="twCompressCtx" ${compressed ? 'disabled' : ''}>
            ${compressed ? '已压缩' : '压缩'}
          </button>
        </div>
        <div class="tw-ctx-meter-row">
          <div class="tw-ctx-track" title="上下文窗口 200k Token">
            <span class="tw-ctx-seg-rules" style="width:${segRules}%"></span>
            <span class="tw-ctx-seg-files" style="width:${segFiles}%"></span>
            <span class="tw-ctx-seg-other" style="width:${segOther}%"></span>
          </div>
          <span class="tw-ctx-pct">${pct}%</span>
        </div>
        <div class="tw-ctx-tabs">
          <button type="button" class="${TW.ctxSubTab === 'rules' ? 'on' : ''}" data-act="twCtxTab" data-v="rules"><i class="tw-ctx-dot" style="background:var(--tw-primary)"></i>规则</button>
          <button type="button" class="${TW.ctxSubTab === 'files' ? 'on' : ''}" data-act="twCtxTab" data-v="files"><i class="tw-ctx-dot" style="background:color-mix(in srgb,var(--tw-primary) 42%,var(--tw-fg-3))"></i>文件</button>
          <button type="button" class="${TW.ctxSubTab === 'other' ? 'on' : ''}" data-act="twCtxTab" data-v="other"><i class="tw-ctx-dot" style="background:var(--tw-fg-3)"></i>其他</button>
        </div>
        <div>
          ${ctxList.map((item) => item.path
            ? `<button type="button" class="tw-file-row" data-act="twOpenFile" data-v="${esc(item.path)}">${ic('doc', 13)}<span>${esc(item.label)}</span>${item.meta ? `<small>${esc(item.meta)}</small>` : ''}</button>`
            : `<div class="tw-file-row" style="cursor:default">${ic('info', 13)}<span>${esc(item.label)}</span><small>${esc(item.meta)}</small></div>`).join('')}
        </div>
      </div>
    </div>`;
  }

  /* ---------------------- Right Panel: 文件 (Full-Width Bar + Tree) ---------------------- */
  function renderToolFiles(t) {
    const files = getWorkspaceFiles(t);
    const active = files.find((f) => f.path === TW.activeFilePath) || files[0];
    TW.activeFilePath = active.path;
    const q = TW.fileQuery.trim().toLowerCase();
    const filtered = files.filter((f) => !q || f.path.toLowerCase().includes(q));
    const wsLabel = P(t.proj).label;
    const parts = [wsLabel, ...active.path.split('/')];
    const canPreview = supportsFilePreview(active.name);
    const language = active.name.split('.').pop().toLowerCase();
    const cmtKey = `${t.id}:${active.path}`;
    const cmts = TW.comments[cmtKey] || [
      { who: '林知夏', time: '5 分钟前', text: '建议核对边界空态与兼容性注释。' },
    ];

    // Group filtered files by top-level directory for hierarchical tree
    const dirMap = new Map();
    filtered.forEach((f) => {
      const segs = f.path.split('/');
      const dir = segs.length > 1 ? segs.slice(0, -1).join('/') : '';
      if (!dirMap.has(dir)) dirMap.set(dir, []);
      dirMap.get(dir).push(f);
    });
    const treeHtml = [...dirMap.entries()].map(([dir, items]) => {
      if (!dir) {
        return items.map((f) => `
          <button type="button" class="tw-tree-item ${f.path === active.path ? 'on' : ''}" data-act="twOpenFile" data-v="${esc(f.path)}">
            ${ic(f.kind === 'code' ? 'code' : 'doc', 13)}
            <span>${esc(f.name)}</span>
          </button>`).join('');
      }
      const closed = !q && !!TW.fileFoldersClosed[dir];
      return `<div class="tw-tree-group">
        <button type="button" class="tw-tree-dir ${closed ? 'closed' : ''}" data-act="twToggleFolder" data-v="${esc(dir)}" aria-expanded="${!closed}">
          ${ic(closed ? 'chev' : 'chevd', 11)}
          <span>${esc(dir)}</span>
        </button>
        ${closed ? '' : `<div class="tw-tree-children">${items.map((f) => `
          <button type="button" class="tw-tree-item ${f.path === active.path ? 'on' : ''}" data-act="twOpenFile" data-v="${esc(f.path)}">
            ${ic(f.kind === 'code' ? 'code' : 'doc', 13)}
            <span>${esc(f.name)}</span>
          </button>`).join('')}</div>`}
      </div>`;
    }).join('') || '<div class="t-11 ter" style="padding:12px 6px">没有匹配文件</div>';

    return `<div class="tw-files-wrap">
      <div class="tw-file-toolbar">
        <div class="tw-breadcrumb-pill" title="${esc(parts.join(' / '))}">
          ${parts.map((p, i) => (i === parts.length - 1 ? `<b>${esc(p)}</b>` : `<span>${esc(p)}</span><span class="tw-bc-slash">/</span>`)).join('')}
        </div>
        <div class="tw-file-actions">
          ${canPreview ? `<div class="tw-file-modes" role="tablist" aria-label="文件视图">
            ${[['source', '源码', 'code'], ['preview', '预览', 'eye']].map(([mode, label, icon]) => {
              const selected = TW.filePreviewMode === (mode === 'preview');
              return `<button type="button" class="tw-icon-btn" role="tab" id="tw-mode-${mode}" aria-selected="${selected}" aria-controls="tw-file-content" tabindex="${selected ? 0 : -1}" data-act="twFilePreview" data-v="${mode}" title="${label}" aria-label="${label}">${twIc(icon, 15)}</button>`;
            }).join('')}
          </div>` : ''}
          <button type="button" class="tw-icon-btn" data-act="twCopyFile" title="复制文件内容">${twIc('copy', 14)}</button>
          <button type="button" class="tw-icon-btn" data-act="twDownloadFile" title="下载文件" aria-label="下载文件">${twIc('down', 14)}</button>
          <button type="button" class="tw-icon-btn" data-act="twFileTree" aria-expanded="${TW.fileTreeOpen}" title="${TW.fileTreeOpen ? '收起文件树' : '展开文件树'}">${twIc(TW.fileTreeOpen ? 'folderOpen' : 'folder', 15)}</button>
        </div>
      </div>

      <div class="tw-files-split">
        <div class="tw-files-main">
          <div class="tw-files-body" id="tw-file-content" ${canPreview ? `role="tabpanel" aria-labelledby="tw-mode-${TW.filePreviewMode ? 'preview' : 'source'}"` : ''}>
            ${canPreview && TW.filePreviewMode
              ? renderFilePreview(active.content, active.name)
              : `<div class="tw-src tw-highlight">${highlightedLines(active.content, language).map((ln, i) => {
                  const lnNo = i + 1;
                  const isHl = TW.selectedLine === lnNo;
                  return `<div class="tw-src-line ${isHl ? 'hl' : ''}"><button type="button" class="tw-src-ln" data-act="twSelectLine" data-v="${lnNo}" title="点击第 ${lnNo} 行发起行内批注">${lnNo}</button><span class="tw-src-code">${ln}</span></div>`;
                }).join('')}</div>`}
          </div>
        </div>

        ${TW.fileReviewOpen ? `<aside class="tw-review-pane">
          <div class="tw-review-head">
            <div style="display:flex;align-items:center;justify-content:space-between">
              <b>批注检视</b>
              <span class="chip wait"><i class="d"></i>检视中（1/3）</span>
            </div>
            <button type="button" class="tw-pill-btn" data-act="twReviewers" style="justify-content:space-between;width:100%">
              <span>检视人（1/3）</span><span>${TW.reviewersOpen ? '收起' : '展开'}</span>
            </button>
            ${TW.reviewersOpen ? `<div style="display:flex;flex-direction:column;gap:4px;font-size:11px;padding-top:4px">
              <div style="display:flex;justify-content:space-between"><span>Vinnie</span><span style="color:var(--tw-ok)">已检视</span></div>
              <div style="display:flex;justify-content:space-between"><span>林知夏</span><span style="color:var(--tw-warn)">检视中</span></div>
            </div>` : ''}
          </div>
          <div class="tw-review-list">
            ${cmts.map((c) => `<div class="tw-cmt"><div style="display:flex;justify-content:space-between"><span>${c.line ? `<i class="tw-cmt-line">L${c.line}</i>` : ''}<b>${esc(c.who)}</b></span><span class="t-11 ter">${esc(c.time)}</span></div><p>${esc(c.text)}</p></div>`).join('')}
          </div>
          <div class="tw-review-foot">
            ${TW.selectedLine ? `<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px"><span class="tw-cmt-line">针对第 ${TW.selectedLine} 行</span><button type="button" class="ter" data-act="twClearLine">清除</button></div>` : ''}
            <textarea id="twCmtInput" placeholder="${TW.selectedLine ? `针对第 ${TW.selectedLine} 行输入批注意见…` : '输入批注意见，或点击左侧代码行号定位…'}"></textarea>
            <div style="display:flex;gap:6px">
              <button type="button" class="tw-pill-btn on" style="flex:1;justify-content:center" data-act="twAddCmt">提交</button>
              <button type="button" class="tw-pill-btn" data-act="toast" data-v="已触发续聊">触发续聊</button>
            </div>
          </div>
        </aside>` : ''}

        ${TW.fileTreeOpen ? `<aside class="tw-files-tree">
          <div class="tw-tree-search-row">
            <div class="tw-search">
              ${ic('search', 12)}
              <input type="search" id="twFileSearch" placeholder="筛选文件…" value="${esc(TW.fileQuery)}">
            </div>
            <button type="button" class="tw-icon-btn" data-act="toast" data-v="已刷新工作空间文件树" title="刷新文件树">${twIc('refresh', 13)}</button>
          </div>
          <div class="tw-files-tree-list">${treeHtml}</div>
        </aside>` : ''}
      </div>
    </div>`;
  }

  /* ---------------------- Right Panel: Browser / Terminal / Diff ---------------------- */
  function renderToolBrowser() {
    const zoomIcon = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>';
    const canBack = TW.brHistIdx > 0;
    const canFwd = TW.brHistIdx < TW.brHistory.length - 1;
    return `<div class="tw-browser-pane" style="--br-scale:${TW.brZoom / 100}">
      <form class="tw-br-bar" id="twBrForm">
        <div class="tw-br-nav" role="group" aria-label="网页导航">
          <button type="button" class="tw-icon-btn" data-act="twBrBack" ${canBack ? '' : 'disabled'} aria-label="后退">${ic('back', 15)}</button>
          <button type="button" class="tw-icon-btn" data-act="twBrFwd" ${canFwd ? '' : 'disabled'} aria-label="前进">${ic('back', 15)}</button>
          <button type="button" class="tw-icon-btn" data-act="twBrReload" ${TW.brUrl ? '' : 'disabled'} aria-label="刷新">${twIc('refresh', 15)}</button>
        </div>
        <div class="tw-br-address"><input class="tw-br-url" id="twBrInput" aria-label="网址" placeholder="输入 URL…" value="${esc(TW.brUrl).replaceAll('"','&quot;')}">
          <button type="button" class="tw-icon-btn" data-act="twBrExternal" ${TW.brUrl ? '' : 'disabled'} aria-label="在外部浏览器打开">${ic('ne', 15)}</button>
        </div>
        <div class="tw-br-actions" role="group" aria-label="页面评审">
          <button type="button" class="tw-icon-btn" data-act="twBrPick" ${TW.brUrl ? '' : 'disabled'} aria-label="选择元素"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 3l5 17 3.3-6.2L19 11z"/></svg></button>
          <button type="button" class="tw-icon-btn" data-act="twToggleAnnot" aria-pressed="${TW.brAnnotOpen}" ${TW.brUrl ? '' : 'disabled'} aria-label="评论">${twIc('msg', 15)}</button>
          <button type="button" class="tw-icon-btn" data-act="twBrCss" ${TW.brUrl ? '' : 'disabled'} aria-label="CSS 检查器">${ic('code', 15)}</button>
        </div>
        <div class="tw-br-actions tw-br-view" role="group" aria-label="浏览器工具">
          <button type="button" class="tw-icon-btn" popovertarget="twBrScale" popovertargetaction="show" aria-label="浏览器缩放（${TW.brZoom}%）">${zoomIcon}</button>
          <button type="button" class="tw-icon-btn" popovertarget="twBrMore" aria-label="更多浏览器操作">${ic('more', 15)}</button>
        </div>
        <div popover role="group" aria-label="浏览器缩放工具栏" id="twBrScale" class="board-pop tw-br-scale">
          <div class="tw-br-stepper">
            <span class="tw-br-scale-label">${zoomIcon}缩放</span>
            <button type="button" data-act="twBrZoom" data-v="-10" aria-label="缩小" ${TW.brZoom <= 50 ? 'disabled' : ''}>−</button>
            <button type="button" data-act="twBrZoom" data-v="0" aria-label="重置缩放为 100%" title="重置缩放">${TW.brZoom}%</button>
            <button type="button" data-act="twBrZoom" data-v="10" aria-label="放大" ${TW.brZoom >= 200 ? 'disabled' : ''}>+</button>
            <span class="tw-br-scale-divider" aria-hidden="true"></span>
            <button type="button" data-act="rfull" aria-label="${S.rFull ? '退出全屏' : '全屏展示'}" title="${S.rFull ? '退出全屏' : '全屏展示'}">${twIc(S.rFull ? 'shrink' : 'expand', 14)}</button>
          </div>
        </div>
        <div popover id="twBrMore" class="board-pop tw-br-more">
          <button type="button" data-act="twBrShare" ${TW.brUrl ? '' : 'disabled'}>${ic('link', 15)}分享链接</button>
          <button type="button" data-act="twBrDevTools">${ic('term', 15)}打开开发者工具</button>
          <button type="button" data-act="twBrMobile" aria-pressed="${TW.brMobile}">${ic('monitor', 15)}设备工具栏<span>${TW.brMobile ? '移动端 375px' : '桌面'}</span></button>
        </div>
      </form>
      ${TW.brUrl
        ? `<iframe title="浏览器页面" class="tw-br-frame ${TW.brMobile ? 'mobile' : ''}" src="${esc(TW.brUrl).replaceAll('"','&quot;')}" sandbox="allow-scripts allow-same-origin"></iframe>`
        : `<div class="tw-br-empty">
            <img class="tw-br-empty-art" src="assets/editorial-art/browser.webp" alt="">
            <div>输入网址，或打开对话中的链接</div>
          </div>`}
      ${TW.brAnnotOpen ? `
        <div class="tw-annot-box">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <b>元素批注</b>
            <button type="button" class="t-11 ter" data-act="twToggleAnnot">关闭批注</button>
          </div>
          ${TW.brNotes.map((n) => `<div class="tw-cmt"><b>Vinnie</b><p>${esc(n)}</p></div>`).join('')}
          <div style="display:flex;gap:6px">
            <input class="tw-br-url" id="twBrNoteInput" placeholder="输入批注意见…">
            <button type="button" class="tw-pill-btn on" data-act="twBrAddNote">添加</button>
          </div>
        </div>` : ''}
    </div>`;
  }

  function getTermLogs(t) {
    if (!TW.termLogs[t.id]) {
      const raw = (t.log && t.log.length)
        ? t.log.map((item) => (typeof item === 'string' ? item : Array.isArray(item) ? item.join(' ') : String(item)))
        : [
            '$ git status --short',
            ' M src/task/list.ts',
            ' M src/task/resource.ts',
            '$ pnpm test --run',
            '✓ task-list.spec.ts (14 tests) 312ms',
            '$ pnpm lint',
            '✓ 0 errors, 0 warnings',
          ];
      TW.termLogs[t.id] = raw;
    }
    return TW.termLogs[t.id];
  }

  function renderToolTerminal(t) {
    const logs = getTermLogs(t);
    return `<div class="tw-term-pane">
      <div class="tw-term-screen" onclick="const el=document.getElementById('twTermInput');if(el&&!window.getSelection().toString())el.focus()">
        ${logs.map((line) => {
          const text = String(line || '');
          if (text.startsWith('$ ')) {
            return `<div class="tw-term-line"><span class="tw-term-prompt">vinnie@codeagent %</span> <span class="tw-term-cmd">${esc(text.slice(2))}</span></div>`;
          }
          const cls = text.startsWith('✓') ? 'tw-term-ok' : text.startsWith('×') || /error|fail/i.test(text) ? 'tw-term-err' : 'tw-term-out';
          return `<div class="tw-term-line ${cls}">${esc(text)}</div>`;
        }).join('') || '<div class="tw-term-line tw-term-dim"># 终端已清空，可直接输入命令（git status / pnpm test / ls / clear）</div>'}
        <form class="tw-term-input-row" id="twTermForm">
          <span class="tw-term-prompt">vinnie@codeagent %</span>
          <input id="twTermInput" autocomplete="off" spellcheck="false" placeholder="输入命令按 Enter 执行…">
        </form>
      </div>
    </div>`;
  }

  function renderToolChat(t) {
    const msgs = TW.sideChats[t.id] || [];
    return `<div class="tw-chat-pane">
      <div class="tw-chat-head">
        <span class="t-12" style="font-weight:500;color:var(--tw-fg)">侧边聊天</span>
        <span class="t-11 ter">独立上下文 · 不打断主任务</span>
        <div style="flex:1"></div>
        <button type="button" class="tw-pill-btn" data-act="twClearSideChat">清空</button>
      </div>
      <div class="tw-chat-list scroll">
        ${msgs.map((m) => `
          <div class="tw-chat-msg ${m.role === 'user' ? 'me' : 'ai'}">
            <div class="tw-chat-bubble">${esc(m.text)}</div>
          </div>`).join('')}
      </div>
      <div class="tw-chat-foot">
        <div class="tw-chat-box">
          <textarea id="twSideChatInput" rows="2" placeholder="在侧边临时提问…（Enter 发送）"></textarea>
          <button type="button" class="tw-composer-send" data-act="twSendSideChat" aria-label="发送">${ic('send', 13)}</button>
        </div>
      </div>
    </div>`;
  }

  function renderToolDiff(t) {
    const files = getDiffFiles(t);
    const totalAdd = files.reduce((s, f) => s + f.add, 0);
    const totalDel = files.reduce((s, f) => s + f.del, 0);
    const q = TW.diffQuery.trim().toLowerCase();
    const visibleFiles = files.filter((f) => {
      if (TW.diffScope === 'unread' && TW.diffRead[f.path]) return false;
      if (TW.diffScope === 'read' && !TW.diffRead[f.path]) return false;
      return true;
    });
    const treeFiles = visibleFiles.filter((f) => !q || f.path.toLowerCase().includes(q));
    const allCollapsed = visibleFiles.length > 0 && visibleFiles.every((f) => TW.diffCollapsed[f.path]);
    const scopeLabels = { round: '本轮变更', all: '全部变更', unread: '未查看', read: '已查看' };
    const activePath = TW.diffActiveFile || (visibleFiles[0] && visibleFiles[0].path);

    // Group tree files by directory
    const dirMap = new Map();
    treeFiles.forEach((f) => {
      const segs = f.path.split('/');
      const dir = segs.length > 1 ? segs.slice(0, -1).join('/') : '';
      if (!dirMap.has(dir)) dirMap.set(dir, []);
      dirMap.get(dir).push(f);
    });
    const treeHtml = [...dirMap.entries()].map(([dir, items]) => {
      const closed = !q && !!TW.diffFoldersClosed[dir];
      const rows = items.map((f) => `
        <button type="button" class="tw-dtree-item ${f.path === activePath ? 'on' : ''}" data-act="twDiffJumpFile" data-v="${esc(f.path)}">
          ${fileTypeBadge(f.path)}
          <span class="tw-dtree-name">${esc(f.name)}</span>
          <span class="tw-dtree-stat"><i class="a">+${f.add}</i> <i class="d">−${f.del}</i></span>
        </button>`).join('');
      if (!dir) return rows;
      return `<div class="tw-tree-group">
        <button type="button" class="tw-tree-dir" data-act="twDiffToggleDir" data-v="${esc(dir)}" aria-expanded="${!closed}">
          ${ic(closed ? 'chev' : 'chevd', 11)}
          ${ic('folder', 12)}
          <span>${esc(dir)}</span>
        </button>
        ${closed ? '' : `<div class="tw-tree-children">${rows}</div>`}
      </div>`;
    }).join('') || '<div class="t-11 ter" style="padding:10px 6px">无匹配文件</div>';

    return `<div class="tw-diff-wrap">
      <div class="tw-diff-toolbar">
        <div class="tw-diff-scope-wrap">
          <button type="button" class="tw-diff-scope-pill" data-act="twDiffScopeMenu">
            <span>${scopeLabels[TW.diffScope] || '本轮变更'}</span>
            ${ic('chevd', 11)}
            <span class="tw-diff-stat-add">+${totalAdd}</span>
            <span class="tw-diff-stat-del">−${totalDel}</span>
          </button>
          ${TW.diffScopeMenu ? `<div class="tw-menu tw-menu-left" data-stop>
            ${Object.entries(scopeLabels).map(([k, lbl]) => `
              <button type="button" class="${TW.diffScope === k ? 'on' : ''}" data-act="twDiffScope" data-v="${k}">
                <span>${lbl}</span>
              </button>`).join('')}
          </div>` : ''}
        </div>

        <div class="tw-file-actions">
          <div class="tw-diff-more-wrap">
            <button type="button" class="tw-icon-btn" data-act="twDiffMoreMenu" title="更多变更操作">${ic('more', 14)}</button>
            ${TW.diffMoreMenu ? `<div class="tw-menu" data-stop>
              <button type="button" data-act="twDiffCopyPatch">${twIc('copy', 13)}<span>复制全部补丁</span></button>
              <button type="button" data-act="twDiffMarkAllRead">${ic('check', 13)}<span>全部标为已查看</span></button>
            </div>` : ''}
          </div>
          <button type="button" class="tw-icon-btn" data-act="toast" data-v="已刷新变更列表" title="刷新变更">${twIc('refresh', 13)}</button>
          <button type="button" class="tw-icon-btn" aria-pressed="${TW.diffWrap}" data-act="twDiffWrap" title="${TW.diffWrap ? '取消自动换行' : '自动换行'}">${ic('list', 13)}</button>
          <button type="button" class="tw-icon-btn" data-act="twDiffCollapseAll" title="${allCollapsed ? '展开全部文件' : '折叠全部文件'}">${ic(allCollapsed ? 'chevd' : 'chev', 13)}</button>
          <button type="button" class="tw-icon-btn" aria-pressed="${TW.diffSplit}" data-act="twDiffSplit" title="${TW.diffSplit ? '切换为统一视图' : '切换为并排对比'}">${twIc('sideR', 13)}</button>
          <button type="button" class="tw-icon-btn" aria-expanded="${TW.diffTreeOpen}" data-act="twDiffTree" title="${TW.diffTreeOpen ? '收起已更改文件树' : '展开已更改文件树'}">${twIc(TW.diffTreeOpen ? 'folderOpen' : 'folder', 15)}</button>
        </div>
      </div>

      <div class="tw-diff-split-body">
        <div class="tw-diff-stream scroll">
          ${files.length ? '' : '<p class="tw-art-empty">已撤销本轮变更</p>'}
          ${visibleFiles.map((f, idx) => {
            const collapsed = !!TW.diffCollapsed[f.path];
            const hunkOpen = !!TW.diffHunkOpen[f.path];
            const read = !!TW.diffRead[f.path];
            return `<section class="tw-diff-section ${f.path === activePath ? 'is-active' : ''}" id="tw-diff-sec-${idx}">
              <div class="tw-diff-fh">
                <button type="button" class="tw-diff-fh-title" data-act="twDiffToggleFile" data-v="${esc(f.path)}">
                  ${ic(collapsed ? 'chev' : 'chevd', 11)}
                  ${fileTypeBadge(f.path)}
                  <span>${esc(f.path)}</span>
                  ${read ? '<em class="tw-diff-read-tag">已看</em>' : ''}
                </button>
                <span class="tw-diff-stat-add">+${f.add}</span>
                <span class="tw-diff-stat-del">−${f.del}</span>
                <button type="button" class="tw-icon-btn" data-act="twOpenFile" data-v="${esc(f.path)}" title="在文件面板打开">${ic('doc', 13)}</button>
                <button type="button" class="tw-icon-btn" data-act="twDiffCopyPath" data-v="${esc(f.path)}" title="复制文件路径">${twIc('copy', 13)}</button>
              </div>
              ${collapsed ? '' : `
                ${f.hiddenCtx ? `<div class="tw-hunk-row">
                  <button type="button" class="tw-hunk-toggle" data-act="twDiffHunk" data-v="${esc(f.path)}">
                    ${ic(hunkOpen ? 'chevd' : 'chev', 11)}
                    <span>${f.hiddenCtx} 行未修改</span>
                  </button>
                  <button type="button" class="tw-hunk-link" data-act="twDiffHunk" data-v="${esc(f.path)}">${hunkOpen ? '收起' : '展开'}</button>
                </div>` : ''}
                ${hunkOpen && f.ctxLines ? `<div class="tw-diff-code ${TW.diffWrap ? 'wrap' : ''}">
                  ${f.ctxLines.map(([ln, code]) => `<div class="tw-diff-line ctx"><span class="tw-dl-no">${ln}</span><span class="tw-dl-sign"></span><span class="tw-dl-code tw-highlight">${highlightedLines(code, f.path.split('.').pop())[0]}</span></div>`).join('')}
                </div>` : ''}
                ${TW.diffSplit
                  ? `<div class="tw-diff-split">
                      <div class="tw-diff-code ${TW.diffWrap ? 'wrap' : ''}">${f.lines.filter((l) => l[0] !== 'add').map(([tp, ln, code]) => `<div class="tw-diff-line ${tp}"><span class="tw-dl-no">${ln}</span><span class="tw-dl-sign">${tp === 'del' ? '−' : ''}</span><span class="tw-dl-code tw-highlight">${highlightedLines(code, f.path.split('.').pop())[0]}</span></div>`).join('')}</div>
                      <div class="tw-diff-code ${TW.diffWrap ? 'wrap' : ''}">${f.lines.filter((l) => l[0] !== 'del').map(([tp, ln, code]) => `<div class="tw-diff-line ${tp}"><span class="tw-dl-no">${ln}</span><span class="tw-dl-sign">${tp === 'add' ? '+' : ''}</span><span class="tw-dl-code tw-highlight">${highlightedLines(code, f.path.split('.').pop())[0]}</span></div>`).join('')}</div>
                    </div>`
                  : `<div class="tw-diff-code ${TW.diffWrap ? 'wrap' : ''}">
                      ${f.lines.map(([tp, ln, code]) => `<div class="tw-diff-line ${tp}"><span class="tw-dl-no">${ln}</span><span class="tw-dl-sign">${tp === 'add' ? '+' : tp === 'del' ? '−' : ''}</span><span class="tw-dl-code tw-highlight">${highlightedLines(code, f.path.split('.').pop())[0]}</span></div>`).join('')}
                    </div>`}`}
            </section>`;
          }).join('') || '<div class="t-12 ter" style="padding:28px;text-align:center">当前筛选下没有变更文件</div>'}
        </div>

        ${TW.diffTreeOpen ? `<aside class="tw-diff-tree-pane">
          <div class="tw-search" style="height:28px;border-radius:999px;margin-bottom:8px">
            ${ic('search', 12)}
            <input type="search" id="twDiffSearch" placeholder="筛选文件…" value="${esc(TW.diffQuery)}">
          </div>
          <div class="tw-dtree-head">
            <span>▾ 已更改的文件</span>
            <b>${treeFiles.length}</b>
          </div>
          <div class="tw-files-tree-list">${treeHtml}</div>
        </aside>` : ''}
      </div>
    </div>`;
  }

  /* ---------------------- Workflow Fixed Header ---------------------- */
  function getWfAllSteps(t) {
    if (!t.workflow) return [];
    const steps = t.workflow.stages?.flatMap(stg => stg.steps || []) || t.workflow.steps || [];
    return steps.map(step => {
      if (!step.parallel) return step;
      const child = T(step.childTaskId);
      if (!child || child.deleted) return {...step, st:'deleted', summary:'子任务已删除'};
      return {...step, st:child.st==='pending'?'pend':child.st, summary:child.title+' · '+taskListLabel(child.st)};
    });
  }

  function getActiveWfStep(t) {
    const steps = getWfAllSteps(t);
    if (!steps.length) return null;
    const saved = TW.wfStep[t.id];
    const found = steps.find((s) => s.id === saved);
    if (found) return found;
    return steps.find(s=>!s.parallel && (s.st==='wait'||s.st==='run')) || steps.find(s=>s.st==='run') || steps[0];
  }

  function wfStatusIcon(st) {
    if (st === 'done') return '<i class="tw-wf-ic done">✓</i>';
    if (st === 'wait') return '<i class="tw-wf-ic wait">−</i>';
    if (st === 'run') return '<i class="tw-wf-ic run">●</i>';
    return '<i class="tw-wf-ic pend"></i>';
  }

  function renderWorkflowHeader(t) {
    const wf = t.workflow;
    if (!wf) return '';
    const active = getActiveWfStep(t);
    const steps = getWfAllSteps(t);
    const columns = workflowColumns(steps);
    const stageNames = new Map();
    const headings = new Map();
    const statusText = {done:'已完成',run:'进行中',wait:'待确认',verify:'待验收',pend:'待执行',fail:'失败',deleted:'已删除',cancelled:'已取消',queued:'排队中'};
    const statusIcons = {done:'check',run:'running',wait:'pause',verify:'user',pend:'clock',fail:'alert',deleted:'trash',cancelled:'x',queued:'clock'};
    function groupState(group) {
      return ['fail','wait','verify','run','queued','cancelled','deleted','pend'].find(st=>group.some(step=>step.st===st)) || 'done';
    }
    const folded = TW.foldedWorkflows.has(t.id);
    const toggleText = folded ? '展开 Workflow' : '收起 Workflow';
    const statusTag = state => `<small class="${state}">${ic(statusIcons[state],12)}${statusText[state]}</small>`;
    for(const stage of wf.stages || []){
      if(!stage.steps.length)continue;
      stage.steps.forEach(step=>stageNames.set(step.id,stage.label));
      const members=steps.filter(step=>stage.steps.some(s=>s.id===step.id));
      const state=groupState(members);
      const completed=members.filter(step=>step.st==='done').length;
      headings.set(stage.steps[0].id,`<div class="tw-stage-label" title="已完成 ${completed} / ${members.length} 步">
        <span>${esc(stage.label)}</span>${statusTag(state)}
      </div>`);
    }

    function progressSummary() {
      // Show live progress even if the user was inspecting another step.
      const state = groupState(steps);
      const current = state === 'done' ? steps.at(-1) : steps.find(s => s.st === state);
      if (!current) return '';
      const running = steps.filter(s => s.st === 'run');
      const detail = running.length > 1 && state === 'run'
        ? `${running.length} 个步骤并行执行` : current.label;
      return `<div class="tw-wf-summary tw-stage-label">
        ${stageNames.has(current.id) ? `<span>${esc(stageNames.get(current.id))}</span>` : ''}
        ${statusTag(state)}
        <span class="tw-wf-current">${esc(detail)}</span>
        <span>已完成 ${steps.filter(s => s.st === 'done').length} / ${steps.length} 步</span>
      </div>`;
    }

    function stepHint(step, openChild=false) {
      const child = step.parallel && T(step.childTaskId);
      const status = statusText[step.st] || taskListLabel(step.st);
      return [stageNames.get(step.id),step.label,child?.workflow?.name,status,openChild && '打开子任务']
        .filter(Boolean).map(esc).join(' · ').replace(/"/g,'&quot;');
    }

    function indexDot(group) {
      const parallel = group.length>1;
      const selected = group.find(step=>step.id===active?.id);
      const state = groupState(group);
      const target = group.find(step=>step.id===selected?.id && step.st!=='deleted') || group.find(step=>step.st===state && step.st!=='deleted') || group.find(step=>step.st!=='deleted');
      const hint = (parallel ? group.length+' 个并行步骤&#10;' : '')+group.map(step=>stepHint(step)).join('&#10;');
      return `<button type="button" class="tw-wf-dot ${state} ${selected?'on':''}" aria-current="${selected?'step':'false'}"
        data-act="twWfSelectStep" data-v="${esc(target?.id || '')}" ${target?'':'disabled'} title="${hint}" aria-label="${hint}">
        ${parallel?`<span class="tw-wf-count" aria-hidden="true">${group.length}</span>`:''}
      </button>`;
    }

    function node(step) {
      const child = step.parallel && T(step.childTaskId);
      const openChild = child && !child.deleted;
      const hint = stepHint(step,openChild);
      const current = step.id===active?.id;
      const card = step.card;
      const avatar = card && workflowAvatars[card.role];
      const hasIcon = card?.icon && document.getElementById('i-' + card.icon);
      const content = card ? `
        ${hasIcon ? `<span class="tw-step-icon">${ic(card.icon,16)}</span>` : ''}
        <strong>${esc(step.label.replace(/^\d+\.\d+\s+/,''))}</strong>
        <span class="tw-step-role">${avatar ? `<img src="${avatar}" width="16" height="16" alt="">` : ''}${esc(card.role)}</span>
        <span class="tw-step-desc">${esc(card.desc)}</span>` :
        `<i class="tw-chain-dot"></i><span>${esc(step.label)}</span>`;
      return `<button type="button" class="tw-chain-node${step.parallel?' tw-wf-branch':''} ${step.st} ${current?'on':''}" aria-current="${current?'step':'false'}"
        data-act="${openChild?'task':'twWfSelectStep'}" data-v="${esc(openChild?child.id:step.id)}" ${step.st==='deleted'?'disabled':''}
        title="${hint}" aria-label="${hint}${card?.role ? ' · '+esc(card.role) : ''}">${content}</button>`;
    }

    function parallelNodes(group) {
        const center=group.length*24;
        const curves=`<svg class="tw-chain-fork" aria-hidden="true" viewBox="0 0 48 ${center*2}" preserveAspectRatio="none">
          ${group.map((_,j)=>{
            const y=j*48+24;
            return `<path d="M0 ${y} C32 ${y} 16 ${center} 48 ${center}" vector-effect="non-scaling-stroke"/>`;
          }).join('')}
        </svg>`;
        return `<div class="tw-chain-group" style="--lanes:${group.length}" role="group" aria-label="${group.length} 个并行步骤">
          ${curves}<div class="tw-chain-lanes">${group.map(node).join('')}</div>${curves}
        </div>`;
    }

    function chain() {
      const divider=`<div class="tw-stage-divider" aria-hidden="true">${ic('chev',14)}</div>`;
      return columns.map((group,i)=>{
        const labels=group.map(step=>headings.get(step.id)).filter(Boolean).join('<span class="tw-stage-next" aria-hidden="true">→</span>');
        const serial=group.length===1 && columns[i-1]?.length===1;
        const line=i && labels ? divider : serial ? '<i class="tw-chain-link"></i>' : '';
        return `${line}<div class="tw-chain-column">
          <div class="tw-stage-head">${labels}</div>
          ${group.length===1?node(group[0]):parallelNodes(group)}
        </div>`;
      }).join('');
    }

    const height = !folded && TW.workflowHeights.get(t.id);
    return `<div class="tw-wf-bar${folded?' folded':''}" ${height ? 'style="--wf-height:'+height+'px"' : ''}>
      <div class="tw-wf-top">
        <span class="tw-wf-title">${esc(wf.name||wf.group||'Workflow')}</span>
        <div class="tw-wf-dots" role="group" aria-label="Workflow 步骤进度">${columns.map(indexDot).join('')}</div>
        <button type="button" class="tw-icon-btn tw-wf-toggle" data-act="twToggleWorkflow"
          aria-expanded="${!folded}" aria-controls="twWorkflowGraph" aria-label="${toggleText}" title="${toggleText}">${ic('chevd',16)}</button>
      </div>
      ${folded ? progressSummary() : ''}
      <div id="twWorkflowGraph" class="tw-chain-scroll${wf.cards?' tw-card-flow':''}" role="group" aria-label="Workflow 执行流程" ${folded?'hidden':''}>
        ${folded ? '' : `<div class="tw-chain">${chain()}</div>`}
      </div>
      ${folded ? '' : `<div class="tw-wf-resize" role="separator" tabindex="0" aria-orientation="horizontal"
        aria-controls="twWorkflowGraph" aria-label="调整 Workflow 高度" aria-description="上下拖动调整高度，双击恢复默认"></div>`}
    </div>`;
  }

  function resizeWorkflow(handle, height) {
    const bar = handle.parentElement;
    if (height == null) {
      TW.workflowHeights.delete(S.taskId);
      bar.style.removeProperty('--wf-height');
    } else {
      const px = Math.round(Math.max(104, Math.min(height, innerHeight * .6)));
      TW.workflowHeights.set(S.taskId, px);
      bar.style.setProperty('--wf-height', px+'px');
    }
    handle.setAttribute('aria-valuenow', Math.round(bar.offsetHeight/innerHeight*100));
  }
  document.addEventListener('pointerdown', e => {
    const handle = e.target.closest('.tw-wf-resize');
    if (!handle || e.button !== 0 || !e.isPrimary) return;
    const initial = handle.parentElement.offsetHeight;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('dragging');
    handle.onpointermove = move => {
      if (move.pointerId === e.pointerId) resizeWorkflow(handle, initial + move.clientY - e.clientY);
    };
    handle.onlostpointercapture = () => {
      handle.classList.remove('dragging');
      handle.onpointermove = null;
    };
  });
  document.addEventListener('dblclick', e => {
    if (e.target.matches('.tw-wf-resize')) resizeWorkflow(e.target, null);
  });
  document.addEventListener('keydown', e => {
    if (!e.target.matches('.tw-wf-resize') || !['ArrowUp','ArrowDown','Home'].includes(e.key)) return;
    e.preventDefault();
    resizeWorkflow(e.target, e.key === 'Home' ? null : e.target.parentElement.offsetHeight + (e.key === 'ArrowUp' ? -20 : 20));
  });

  /* ---------------------- Right Panel: 观测看板 (Trace Trajectory) ---------------------- */
  function getTraceSteps(t) {
    const ws = P(t.proj).label;
    const files = getWorkspaceFiles(t);
    const f0 = 'src/task/list.ts', f1 = 'src/task/resource.ts';
    if (t.workflow) {
      const wfSteps = [
        { id: 'w1', wfStep: '1.1', turn: 1, step: 1, role: 'user', lane: 'input', status: 'ok', dur: 0.1, tok: 118, reasonTok: 0, outTok: 118, ttft: '-', gen: '-', tps: '-', started: '14:05:01.020', text: '把 话题 讨论整理为目标、范围、约束和验收，经 Owner 确认后进入开发与测试。', thinking: '', tool: '', args: '', result: '' },
        { id: 'w2', wfStep: '1.1', turn: 1, step: 2, role: 'assistant', lane: 'model', status: 'ok', dur: 1.9, tok: 860, reasonTok: 620, outTok: 240, ttft: '0.68 s', gen: '1.22 s', tps: '91.4 tok/s', started: '14:05:01.150', text: '先核对「SpecX: 从讨论到可确认的研发输入 · SpecX 交付」的目标与可用资料，读取话题讨论记录。', thinking: '需要读取话题讨论与 task-spec.md，先确认输入范围与依赖。', tool: 'read', args: '{"file_path": "task-spec.md"}', result: '' },
        { id: 'w3', wfStep: '1.1', turn: 1, step: 3, role: 'tool', lane: 'tools', status: 'ok', dur: 0.24, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.24 s', tps: '-', started: '14:05:03.080', text: '', tool: 'read', args: '{"file_path": "task-spec.md"}', result: '142 lines read · task-spec.md' },
        { id: 'w4', wfStep: '1.1', turn: 1, step: 4, role: 'tool', lane: 'tools', status: 'ok', dur: 0.56, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.56 s', tps: '-', started: '14:05:03.350', text: '', tool: 'space.search', args: '{"query": "SpecX 话题讨论"}', result: '24 threads matched · 6 key requirements extracted' },
        { id: 'w5', wfStep: '1.2', turn: 2, step: 5, role: 'assistant', lane: 'model', status: 'ok', dur: 3.6, tok: 1480, reasonTok: 1020, outTok: 460, ttft: '1.05 s', gen: '2.55 s', tps: '94.2 tok/s', started: '14:05:04.010', text: '开始整理输入快照与 Spec 草稿，按目标、范围、非目标、约束与验收口径结构化输出。', thinking: '需要整理输入快照与 Spec 草稿，并校验是否存在未决边界。', tool: 'doc.extract', args: '{"source": "topic-24"}', result: '' },
        { id: 'w6', wfStep: '1.2', turn: 2, step: 6, role: 'tool', lane: 'tools', status: 'ok', dur: 0.48, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.48 s', tps: '-', started: '14:05:07.650', text: '', tool: 'doc.extract', args: '{"source": "topic-24", "schema": "specx"}', result: 'Extracted snapshot · 3 goals, 4 constraints' },
        { id: 'w7', wfStep: '1.2', turn: 2, step: 7, role: 'tool', lane: 'tools', status: 'ok', dur: 0.35, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.35 s', tps: '-', started: '14:05:08.160', text: '', tool: 'write', args: '{"file_path": "docs/specx-draft.md"}', result: 'Created docs/specx-draft.md (+68 −0)' },
        { id: 'w8', wfStep: '1.3', turn: 3, step: 8, role: 'assistant', lane: 'model', status: 'ok', dur: 1.7, tok: 640, reasonTok: 410, outTok: 230, ttft: '0.72 s', gen: '0.98 s', tps: '89.1 tok/s', started: '14:05:08.550', text: '已确认需要处理的要点，汇总 2 项范围边界待 Owner 确认后流转至 1.4 开发与测试。', thinking: '首期灰度比例与扩展配置范围需 Owner 拍板。', tool: 'owner.confirm', args: '{"options": 2}', result: '' },
        { id: 'w9', wfStep: '1.3', turn: 3, step: 9, role: 'tool', lane: 'tools', status: 'warn', dur: 0.15, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.15 s', tps: '-', started: '14:05:10.280', text: '', tool: 'owner.confirm', args: '{"assignee": "Vinnie"}', result: 'Waiting for Owner confirmation (1.3)' },
      ];
      if (DATA.rt.decided[t.id] !== undefined) {
        wfSteps.push(
          { id: 'w10', wfStep: '1.4', turn: 4, step: 10, role: 'assistant', lane: 'model', status: 'ok', dur: 2.9, tok: 980, reasonTok: 640, outTok: 340, ttft: '0.91 s', gen: '1.99 s', tps: '92.0 tok/s', started: '14:06:12.100', text: 'Owner 已确认范围，开始按 docs/specx-draft.md 推进开发与测试。', thinking: '实现核心变更并运行单测回归。', tool: 'bash', args: '{"command": "pnpm test --run"}', result: '' },
          { id: 'w11', wfStep: '1.4', turn: 4, step: 11, role: 'tool', lane: 'tools', status: 'ok', dur: 0.84, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.84 s', tps: '-', started: '14:06:15.050', text: '', tool: 'bash', args: '{"command": "pnpm test --run"}', result: '✓ 28 / 28 passed' }
        );
      }
      return wfSteps;
    }
    const steps = [
      { id: 's1', turn: 1, step: 1, role: 'user', lane: 'input', status: 'ok', dur: 0.1, tok: 142, reasonTok: 0, outTok: 142, ttft: '-', gen: '-', tps: '-', started: '14:12:03.112', text: t.title, thinking: '', tool: '', args: '', result: '' },
      { id: 's2', turn: 1, step: 2, role: 'assistant', lane: 'model', status: 'ok', dur: 2.8, inputTok: 3840, cacheRead: 2688, tok: 684, reasonTok: 512, outTok: 172, ttft: '0.84 s', gen: '1.96 s', tps: '87.8 tok/s', started: '14:12:03.240', text: `先定位「${ws}」下的相关源码与上下游调用链，确认改动边界与兼容性约束。`, thinking: `用户目标：${t.title}。先读取核心入口文件与上下文规则，避免盲改。`, tool: 'read', args: JSON.stringify({file_path:f0}), result: '' },
      { id: 's3', fileStart:1, turn: 1, step: 3, role: 'tool', lane: 'tools', status: 'ok', dur: 0.22, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.22 s', tps: '-', started: '14:12:06.140', text: '', tool: 'read', args: JSON.stringify({file_path:f0}), result: `Read ${f0}` },
      { id: 's4', fileStart:1, turn: 1, step: 4, role: 'tool', lane: 'tools', status: 'ok', dur: 0.19, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.19 s', tps: '-', started: '14:12:06.360', text: '', tool: 'read', args: JSON.stringify({file_path:f1}), result: `Read ${f1}` },
      { id: 's5', agent:'dev', turn: 1, step: 5, role: 'assistant', lane: 'model', status: 'ok', dur: 4.1, inputTok: 6272, cacheRead: 5376, tok: 1120, reasonTok: 840, outTok: 280, ttft: '1.12 s', gen: '2.98 s', tps: '93.9 tok/s', started: '14:12:06.550', text: `已确认问题根因：逐条串行拉取导致延迟放大。现改为批量接口并保留旧签名兼容。`, thinking: `需要同时修改 ${f0} 和 ${f1}，并补充单元测试防止回归。`, tool: 'edit', args: JSON.stringify({file_path:f0}), result: '' },
      { id: 's6', agent:'dev', fileStart:4, added:4, removed:3, turn: 1, step: 6, role: 'tool', lane: 'tools', status: 'ok', dur: 0.34, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.34 s', tps: '-', started: '14:12:10.650', text: '', tool: 'edit', args: JSON.stringify({file_path:f0}), result: `Updated ${f0} (+4 −3)` },
      { id: 's7', agent:'dev', fileStart:1, added:7, turn: 1, step: 7, role: 'tool', lane: 'tools', status: 'ok', dur: 0.28, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.28 s', tps: '-', started: '14:12:11.010', text: '', tool: 'edit', args: JSON.stringify({file_path:f1}), result: `Updated ${f1} (+7 −0)` },
      { id: 's8', agent:'qa', inefficient:'首 Token 等待超过 1.4 秒', turn: 2, step: 8, role: 'assistant', lane: 'model', status: 'ok', dur: 3.4, inputTok: 5376, cacheRead: 3712, tok: 997, reasonTok: 858, outTok: 139, ttft: '1.44 s', gen: '1.96 s', tps: '92.5 tok/s', started: '14:12:11.350', text: '所有编辑已完成，现运行单元测试与静态检查验证回归结果。', thinking: '执行 pnpm test --run 与 pnpm lint，确认 0 报错后再汇总产物。', tool: 'bash', args: '{"command": "pnpm test --run"}', result: '' },
      { id: 's9', agent:'qa', turn: 2, step: 9, role: 'tool', lane: 'tools', status: 'warn', dur: 0.92, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.92 s', tps: '-', started: '14:12:14.790', text: '', tool: 'bash', args: '{"command": "pnpm test --run"}', result: '1 failed (mock payload undefined) → retrying edge guard' },
      { id: 's10', agent:'qa', fileStart:1, added:7, turn: 2, step: 10, role: 'tool', lane: 'tools', status: 'ok', dur: 0.31, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.31 s', tps: '-', started: '14:12:15.740', text: '', tool: 'edit', args: '{"file_path": "tests/task-list.spec.ts"}', result: 'Updated tests/task-list.spec.ts (+7 −0)' },
      { id: 's11', agent:'qa', turn: 2, step: 11, role: 'tool', lane: 'tools', status: 'ok', dur: 0.86, tok: 0, reasonTok: 0, outTok: 0, ttft: '-', gen: '0.86 s', tps: '-', started: '14:12:16.080', text: '', tool: 'bash', args: '{"command": "pnpm test --run && pnpm lint"}', result: '✓ 32 / 32 passed · 0 errors, 0 warnings' },
      { id: 's12', turn: 2, step: 12, role: 'assistant', lane: 'model', status: 'ok', dur: 2.1, inputTok: 7424, cacheRead: 6656, tok: 540, reasonTok: 310, outTok: 230, ttft: '0.78 s', gen: '1.32 s', tps: '96.4 tok/s', started: '14:12:16.960', text: `已完成全部修改与回归验证，产物与变更已整理就绪，等待确认。`, thinking: '所有检查通过，整理最终产物摘要与变更列表输出给用户。', tool: '', args: '', result: '' },
    ];
    // Keep the sample execution, file records and navigation on the same event IDs.
    const documentStep = (id, tool, path, started, turn) => ({
      id, turn, role:'tool', lane:'tools', status:'ok', dur:0.1, tok:0, tool, started,
      args:JSON.stringify({file_path:path}), result:(tool==='read'?'Read ':'Created ')+path
    });
    if (files.some(f=>f.path==='docs/notes.md')) {
      steps.splice(2,0,documentStep('notes','read','docs/notes.md','14:12:06.040',1));
    }
    deliveryArtifacts(t).forEach((artifact,i)=>{
      const path = artifactPath(artifact.n);
      if (files.some(f=>f.path===path)) {
        const start = new Date(Date.UTC(2000,0,1,14,12,19,100+i*120));
        steps.push(documentStep('output'+i,'write',path,start.toISOString().slice(11,23),2));
      }
    });
    return steps.map((s,i)=>({agent:'main', ...s, step:i+1}));
  }

  const observationTabs = ['Overview', 'Trace', 'Agent', 'File'];
  function resetObservation() {
    TW.obsTab = 'Overview';
    TW.obsAgentDetail = null;
    clearTraceFilters();
  }

  function clearTraceFilters() {
    TW.traceQuery = '';
    TW.traceKind = '';
    TW.traceRange = null;
    TW.traceAgent = '';
    TW.traceSelectedId = null;
    TW.traceInspOpen = true;
    TW.traceInspTab = 'summary';
  }

  function renderObservationInfo(t) {
    const workspace = P(railWorkspaceId(t)) || P(t.proj);
    return `<section class="tw-obs-info" aria-label="任务信息">
      <div><strong title="${esc(t.title).replaceAll('"','&quot;')}">${esc(t.title)}</strong>${chip(t.st)}</div>
      <div><span aria-label="工作空间">${workspaceGlyph(workspace,14,'folder')}${esc(workspace.label)}</span>
        <span aria-label="运行环境">${taskRuntimeIndicator(t,14)}</span></div>
    </section>`;
  }

  function renderTaskObservation(t) {
    if (t.workflow) return renderToolTrace(t);
    const tabs = observationTabs.map(name => `
      <button type="button" role="tab" id="obs-${name}" aria-controls="obs-panel"
        aria-selected="${TW.obsTab === name}" tabindex="${TW.obsTab === name ? 0 : -1}"
        data-act="twObsTab" data-v="${name}">${name}</button>`).join('');
    return `<div class="tw-observation">
      ${renderObservationInfo(t)}
      <div class="tw-obs-tabs" role="tablist" aria-label="任务观测">${tabs}</div>
      <div id="obs-panel" role="tabpanel" aria-labelledby="obs-${TW.obsTab}">
        ${TW.obsTab === 'Trace' ? renderToolTrace(t) : renderObservationSummary(t)}
      </div>
    </div>`;
  }

  function modelUsage(calls) {
    const sum = key => calls.reduce((total, call) => total + parseFloat(call[key]), 0);
    const mean = key => sum(key) / calls.length;
    const input = sum('inputTok'), cached = sum('cacheRead');
    return {
      input, cached, output:sum('tok'),
      speed:mean('tps').toFixed(1), ttft:(mean('ttft') + Number.EPSILON).toFixed(2),
      duration:mean('dur').toFixed(2), hitRate:input ? (cached * 100 / input).toFixed(1) : '0'
    };
  }

  function renderObservationOverview(calls) {
    if (!calls.length) return '<div class="tw-obs-summary">暂无模型调用</div>';
    const count = n => n.toLocaleString('en-US');
    const {input,output,cached,ttft,speed,duration,hitRate} = modelUsage(calls);
    const times = calls.map(c => Date.parse('2000-01-01T'+c.started+'Z'));
    const span = times.at(-1) - times[0];
    const x = i => span > 0 ? 100 * (times[i] - times[0]) / span : 50;

    function panel(title, metrics, chart, series, unit, max, color) {
      const y = value => 100 - value * 100 / max;
      const paths = series.map(([label, values], j) => {
        const points = values.map((v,i) => x(i) + ',' + y(v)).join(' ');
        return `${j ? '' : `<polygon points="0,100 ${points} 100,100" fill="url(#obs-${color}-fill)"/>`}
          <polyline points="${points}" fill="none" stroke="${j ? 'var(--tw-warn)' : 'currentColor'}"
            stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
      }).join('');
      const points = calls.map((call,i) => {
        const tooltip = series.map(([label,values]) => label + ' ' + values[i] + unit).join(' · ');
        return `<button type="button" class="tw-trend-hit" style="left:${x(i)}%" data-act="twObsStep" data-v="${call.id}"
          aria-label="查看第 ${i+1} 次请求 · ${tooltip}">
          ${series.map(([,values]) => `<i style="top:${y(values[i])}%"></i>`).join('')}
          <span>${call.started.slice(0,8)}</span><em>${tooltip}</em>
        </button>`;
      }).join('');
      return `<section class="tw-obs-panel ${color}">
        <h3>${title}</h3>
        <dl>${metrics.map(([name,value,suffix]) => `<div><dt>${name}</dt><dd>${value}<small>${suffix || ''}</small></dd></div>`).join('')}</dl>
        <div class="tw-trend-title">${chart}${series.length > 1 ? series.map(([label]) => `<span>${label}</span>`).join('') : ''}</div>
        <div class="tw-trend" role="group" aria-label="${chart}">
          ${[max,max/2,0].map(v => `<div class="tw-trend-grid" style="top:${y(v)}%"><span>${fmtTok(v)}${unit}</span></div>`).join('')}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="obs-${color}-fill" x2="0" y2="1">
              <stop stop-color="currentColor" stop-opacity=".18"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/>
            </linearGradient></defs>${paths}
          </svg>
          ${points}
        </div>
      </section>`;
    }
    return `<div class="tw-overview scroll">
      ${panel('Token 用量', [
        ['总消耗 Token',count(input+output)],['输入 Token',count(input)],['输出 Token',count(output)]
      ], '输入 Token 趋势', [['输入 Token',calls.map(c=>c.inputTok)]], '', Math.ceil(Math.max(...calls.map(c=>c.inputTok))/2000)*2000, 'tokens')}
      ${panel('模型调用性能', [
        ['输出速率',speed,'tok/s'],['平均 TTFT',ttft,'s'],['模型平均用时',duration,'s']
      ], '模型请求响应趋势', [['响应耗时',calls.map(c=>c.dur)],['TTFT',calls.map(c=>parseFloat(c.ttft))]], 's', Math.ceil(Math.max(...calls.map(c=>c.dur))), 'latency')}
      ${panel('上下文缓存', [
        ['非缓存输入',count(input-cached)],['缓存读取',count(cached)],['缓存命中率',hitRate,'%']
      ], '缓存命中趋势', [['缓存命中率',calls.map(c=>c.inputTok ? +(100*c.cacheRead/c.inputTok).toFixed(1) : 0)]], '%', 100, 'cache')}
      <small>示例数据 · 输出 Token 含推理用量</small>
    </div>`;
  }

  function observationMetrics(items) {
    return `<dl class="tw-obs-stats">${items.map(([label,n,tone])=>
      `<div><dt>${label}</dt><dd class="${tone||''}">${n.toLocaleString('en-US')}</dd></div>`).join('')}</dl>`;
  }

  function executionAgents(t) {
    return {
      main:{name:t.launchConfig?.expertName || 'CodeAgent', avatar:'team-super', task:t.title, status:t.st},
      dev:{name:'开发工程师', avatar:'team-dev', task:'将资源查询改为批量请求，保留旧接口', status:'done'},
      qa:{name:'测试工程师', avatar:'team-qa', task:'补充边界用例并执行回归测试', status:'done'}
    };
  }

  function agentLabel(agent) {
    return `<span class="tw-executor">${paBotAvatar(20, PA_AVATARS[agent.avatar])}${esc(agent.name)}</span>`;
  }

  function renderAgentRecords(t, steps) {
    const agents = executionAgents(t);
    const active = [...new Set(steps.map(s=>s.agent))];
    const metrics = observationMetrics([
      ['子 Agent 数量',active.filter(id=>id!=='main').length],
      ['工具调用次数',steps.filter(s=>s.role==='tool').length],
      ['执行异常次数',steps.filter(s=>s.status==='warn').length,'err']
    ]);
    const rows = active.map(id=>{
      const agent = agents[id];
      const events = steps.filter(s=>s.agent===id);
      const tools = events.filter(s=>s.role==='tool');
      const calls = events.filter(s=>s.role==='assistant');
      const {input,output} = modelUsage(calls);
      const open = TW.obsAgentDetail === id;
      const duration = events.reduce((n,s)=>n+s.dur,0);
      const errors = events.filter(s=>s.status==='warn');
      return `<tr>
        <td>${id==='main'?'主会话':'子 Agent'}</td>
        <td>${agentLabel(agent)}</td>
        <td class="description" title="${esc(agent.task).replaceAll('"','&quot;')}">${esc(agent.task)}</td>
        <td>${duration.toFixed(2)} s</td>
        <td>${tools.length}</td>
        <td>${(input+output).toLocaleString('en-US')}</td>
        <td>${chip(agent.status)}</td>
        <td class="actions"><button data-act="twObsAgentDetail" aria-expanded="${open}" data-v="${id}">${open?'收起详情':'查看详情'}</button>
          <button data-act="twObsAgentTrace" data-v="${id}">查看轨迹</button></td>
      </tr>${open?`<tr class="expanded"><td colspan="8">
        <div>开始时间 ${events[0].started} · 模型调用 ${calls.length} 次 · 输入 ${input.toLocaleString('en-US')} · 输出 ${output.toLocaleString('en-US')} Token</div>
        <div>调用工具　${[...new Set(tools.map(s=>s.tool))].map(esc).join('、') || '—'}</div>
        ${errors.map(s=>`<div class="err">异常　${esc(s.result)}</div>`).join('')}
      </td></tr>`:''}`;
    }).join('');
    return `${metrics}<h3>Agent 执行列表</h3><div class="tw-obs-grid scroll" tabindex="0"><table class="tw-obs-table agents">
      <thead><tr><th>类型</th><th>Agent 名称</th><th>任务描述</th><th>耗时</th><th>工具调用次数</th><th>总 Token</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  }

  function renderFileRecords(t, steps) {
    const agents = executionAgents(t);
    const actions = {read:'读取',edit:'修改',write:'新建'};
    const records = steps.filter(s=>s.role==='tool' && actions[s.tool]).map(s=>{
      const path = JSON.parse(s.args).file_path;
      const code = /\.(?:[jt]sx?|html?|css|py|go|rs|java|c|cpp|h|sh|vue)$/i.test(path);
      return {...s,path,code};
    });
    const count = filter => new Set(records.filter(filter).map(s=>s.path)).size;
    const lines = key => records.reduce((n,s)=>n+(s.code && s[key] || 0),0);
    const metrics = observationMetrics([
      ['使用文档数',count(s=>s.tool==='read'&&!s.code)],['产物文件数',count(s=>s.tool==='write')],
      ['新增代码行',lines('added'),'ok'],['修改代码文件数',count(s=>s.code&&s.tool==='edit')],['删除代码行',lines('removed'),'err']
    ]);
    const rows = records.map(s=>{
      const range = !s.code ? '—' : !s.added ? '全文' : 'L'+s.fileStart+'–'+(s.fileStart+s.added-1);
      return `<tr>
        <td>${s.code?'代码类':'文本类'}</td>
        <td class="description" title="${esc(s.path).replaceAll('"','&quot;')}"><b>${esc(s.path.split('/').pop())}</b><small>${esc(s.path)}</small></td>
        <td>${agentLabel(agents[s.agent])}</td>
        <td>${actions[s.tool]}</td>
        <td>${s.started.slice(0,8)}</td>
        <td>${range}</td>
        <td class="actions"><button data-act="twObsFile" data-v="${s.id}">打开文件</button>
          <button data-act="twObsStep" data-v="${s.id}">追踪轨迹</button></td>
      </tr>`;
    }).join('');
    return `${metrics}<h3>文件记录</h3><div class="tw-obs-grid scroll" tabindex="0"><table class="tw-obs-table files">
      <thead><tr><th>文件类型</th><th>文档名 / 路径</th><th>操作 Agent</th><th>操作类型</th><th>时间</th><th>代码行范围</th><th>操作</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  }

  function renderObservationSummary(t) {
    const steps = getTraceSteps(t);
    if (TW.obsTab === 'Overview') return renderObservationOverview(steps.filter(s=>s.role==='assistant'));
    return `<div class="tw-obs-summary scroll">
      ${TW.obsTab === 'File' ? renderFileRecords(t,steps) : renderAgentRecords(t,steps)}
    </div>`;
  }

  const traceTypes = {user:'用户输入',assistant:'模型调用',tool:'工具调用',warn:'异常',slow:'低效'};

  function traceControls(steps, agents) {
    const select = (label,key,options) => `<select id="${key}" aria-label="${label}">
      <option value="">${label}</option>
      ${Object.entries(options).map(([value,text])=>`<option value="${value}" ${TW[key]===value?'selected':''}>${esc(text)}</option>`).join('')}
    </select>`;
    const names = Object.fromEntries(Object.entries(agents).map(([key,a])=>[key,a.name]));
    return `${observationMetrics([
      ['执行轮次',new Set(steps.map(s=>s.turn)).size],
      ['模型调用',steps.filter(s=>s.role==='assistant').length],
      ['工具调用',steps.filter(s=>s.role==='tool').length],
      ['异常',steps.filter(s=>s.status==='warn').length,'err'],
      ['低效',steps.filter(s=>s.inefficient).length,'warn']
    ])}
    <div class="tw-tr-filters">
      <label>${ic('search',14)}<input id="twTraceSearch" type="search" aria-label="搜索轨迹" placeholder="搜索轨迹" value="${esc(TW.traceQuery).replaceAll('"','&quot;')}"></label>
      ${select('轨迹类型','traceKind',traceTypes)}${select('执行 Agent','traceAgent',names)}
      <button data-act="twTraceReset" aria-label="重置筛选">${ic('reload',13)}重置</button>
    </div>`;
  }

  function renderTrajectory(events, selected, agents, list) {
    const turns = new Map();
    for (const s of events) turns.set(s.turn,(turns.get(s.turn)||0)+1);
    const widths = events.map(s=>TW.traceMode==='duration' ? s.dur : TW.traceMode==='turns' ? 1/turns.get(s.turn) : 1);
    const label = s=>s.status==='warn'?'异常':s.inefficient?'低效':traceTypes[s.role];
    const timeline = `<div class="tw-trajectory" role="group" aria-label="轨迹时间线" aria-description="点击定位事件，左右拖动框选范围">
      <div class="tw-lane-names"><span>输入</span><span>模型</span><span>工具</span></div>
      ${events.map((s,i)=>`<button class="${s.lane} ${TW.traceRange ? (list.includes(s)?'in-range':'') : s.id===selected.id?'on':''} ${i && events[i-1].turn!==s.turn?'boundary':''}"
        style="flex:${widths[i]} 1 0;--ttft:${(parseFloat(s.ttft)||0)*100/s.dur}%"
        title="第 ${s.turn} 轮 · 步骤 ${s.step} · ${label(s)} · ${s.dur} s"
        data-act="twTracePoint" data-v="${s.id}" aria-pressed="${TW.traceRange ? list.includes(s) : s.id===selected.id}"><i class="${s.status}"></i></button>`).join('')}
    </div>`;
    const badge = {user:'用户',assistant:'助手',tool:'工具'};
    const rows = list.map((s,i)=>{
      const first = list[i-1]?.turn!==s.turn;
      const flag = s.status==='warn'||s.inefficient;
      return `<button class="tw-tr-row ${first?'first':''} ${s.id===selected.id?'on':''}"
        data-act="twTraceSelect" data-v="${s.id}" title="${esc(agents[s.agent || 'main'].name).replaceAll('"','&quot;')} · ${s.started}">
        <span class="tw-turn-index">${first?'T'+s.turn:''}</span>
        <span class="tw-tr-badge ${s.lane}">${ic({user:'user',assistant:'bot',tool:'term'}[s.role],12)}${badge[s.role]}</span>
        <span class="tw-tr-content">${s.role==='tool'?`<b>${esc(s.tool)}</b> ${esc(s.args)} → ${esc(s.result)}`:esc(s.text)}</span>
        ${flag?`<span class="${s.inefficient?'warn':'err'}">${label(s)}</span>`:''}
        <span class="tw-tr-dur">${s.dur.toFixed(2)}s</span>
      </button>`;
    }).join('');
    return {timeline,rows};
  }

  function renderToolTrace(t) {
    const allSteps = getTraceSteps(t);
    const wfFilter = t.workflow ? (TW.traceWfStep[t.id] || 'all') : 'all';
    const steps = wfFilter === 'all' ? allSteps : allSteps.filter((s) => s.wfStep === wfFilter);
    const q = TW.traceQuery.trim().toLowerCase();
    const agents = executionAgents(t);
    const controls = t.workflow ? '' : traceControls(steps,agents);
    const visible = steps.filter(s=>{
      if (!t.workflow) {
        if (TW.traceAgent && s.agent!==TW.traceAgent) return false;
        if (TW.traceKind && !(TW.traceKind==='warn' ? s.status==='warn' : TW.traceKind==='slow' ? s.inefficient : s.role===TW.traceKind)) return false;
      }
      return !q || [s.role,traceTypes[s.role],s.tool,s.args,s.result,s.text,s.started,agents[s.agent]?.name,s.inefficient,s.status==='warn'?'异常':''].join(' ').toLowerCase().includes(q);
    });
    const from = visible.findIndex(s=>s.id===TW.traceRange?.[0]);
    const to = visible.findIndex(s=>s.id===TW.traceRange?.[1]);
    if (from<0 || to<from) TW.traceRange = null;
    const list = TW.traceRange ? visible.slice(from,to+1) : visible;
    const sel = list.find(s=>s.id===TW.traceSelectedId) || list[0];
    if (!t.workflow && !sel) return `<div class="tw-trace-wrap">${controls}<div class="tw-trace-empty">没有匹配的轨迹</div></div>`;
    if (sel) TW.traceSelectedId = sel.id;

    const llmDur = steps.filter((s) => s.role === 'assistant').reduce((a, s) => a + s.dur, 0);
    const toolDur = steps.filter((s) => s.role === 'tool').reduce((a, s) => a + s.dur, 0);
    const totalTurns = steps.length ? Math.max(...steps.map((s) => s.turn)) : 0;
    const usage = t.workflow ? {ttft:'1.05', speed:92, hitRate:94} : modelUsage(steps.filter(s=>s.role==='assistant'));

    const wfAllSteps = getWfAllSteps(t);
    const wfBarHtml = t.workflow ? `<div class="tw-trace-wf-bar">
      <button type="button" class="tw-trace-wf-pill ${wfFilter === 'all' ? 'on' : ''}" data-act="twTraceWfStep" data-v="all">全部步骤</button>
      ${wfAllSteps.map((s) => `
        <button type="button" class="tw-trace-wf-pill ${wfFilter === s.id ? 'on' : ''}" data-act="twTraceWfStep" data-v="${esc(s.id)}">
          <i class="tw-wf-dot-sm ${s.st}"></i>
          <span>${esc(s.label)}</span>
        </button>`).join('')}
    </div>` : '';

    if (!steps.length) {
      const curStep = wfAllSteps.find((s) => s.id === wfFilter);
      return `<div class="tw-trace-wrap">
        ${wfBarHtml}
        <div class="tw-trace-empty">
          ${twIc('trace', 26)}
          <b>${curStep ? esc(curStep.label) : '当前步骤'} 尚未执行</b>
          <span>待前置 Workflow 步骤完成后，将在此自动记录模型推理与工具调用轨迹</span>
        </div>
      </div>`;
    }

    if (!sel) return `<div class="tw-trace-wrap">${wfBarHtml}<div class="tw-trace-bar">
      <input type="search" aria-label="搜索轨迹" id="twTraceSearch" value="${esc(TW.traceQuery).replaceAll('"','&quot;')}">
      <button data-act="twTraceReset">重置</button></div><div class="tw-trace-empty">没有匹配的轨迹</div></div>`;
    const {timeline,rows} = renderTrajectory(visible,sel,agents,list);
    const meta = `<div class="tw-tr-kv"><span>执行 Agent</span>${agentLabel(agents[sel.agent || 'main'])}</div>
      ${sel.inefficient?`<div class="warn">低效 · ${sel.inefficient}</div>`:''}
      ${sel.status==='warn'?`<div class="err">${esc(sel.result)}</div>`:''}`;
    const inspBody = TW.traceInspTab === 'raw'
      ? `<pre class="tw-tr-raw">${esc(JSON.stringify(sel, null, 2))}</pre>`
      : TW.traceInspTab === 'preview'
      ? `<div class="tw-tr-prev">${meta}
          ${sel.thinking ? `<div class="tw-tr-prev-sec"><div class="tw-tr-k">思考</div><p>${esc(sel.thinking)}</p></div>` : ''}
          ${sel.text ? `<div class="tw-tr-prev-sec"><div class="tw-tr-k">${sel.role==='user'?'输入':'输出'}</div><p>${esc(sel.text)}</p></div>` : ''}
          ${sel.tool ? `<div class="tw-tr-prev-sec"><div class="tw-tr-k">工具调用 · ${esc(sel.tool)}</div><pre>${esc(sel.args)}</pre>${sel.result ? `<div class="tw-tr-k" style="margin-top:6px">结果</div><pre>${esc(sel.result)}</pre>` : ''}</div>` : ''}
        </div>`
      : `<div class="tw-tr-sum">
          ${meta}
          <div class="tw-tr-kv"><span>来源</span><b>第 ${sel.turn} 轮 · 步骤 ${sel.step}</b></div>
          <div class="tw-tr-kv"><span>状态</span><b style="color:${sel.status === 'warn' ? 'var(--tw-warn)' : 'var(--tw-ok)'}">${sel.status === 'warn' ? (t.workflow?'待确认':'异常') : '已完成'}</b></div>
          ${sel.inputTok ? `<div class="tw-tr-kv"><span>输入 Token</span><b>${sel.inputTok}</b></div><div class="tw-tr-kv sub"><span>缓存读取</span><span>${sel.cacheRead}</span></div>` : ''}
          ${sel.role==='assistant' && sel.tok ? `
            <div class="tw-tr-kv"><span>输出 Token</span><b>${sel.tok} tok</b></div>
            <div class="tw-tr-kv sub"><span>推理</span><span>${sel.reasonTok} tok</span></div>
            <div class="tw-tr-kv sub"><span>内容</span><span>${sel.outTok} tok</span></div>
          ` : ''}
          <div class="tw-tr-sec-title">预览</div>
          ${sel.text ? `<p>${esc(sel.text)}</p>` : ''}
          ${sel.result && sel.status!=='warn' ? `<p>${esc(sel.result)}</p>` : ''}
          ${sel.thinking ? `<div class="tw-tr-mini-box"><b>思考</b><p>${esc(sel.thinking)}</p></div>` : ''}
          ${sel.tool ? `<div class="tw-tr-mini-code">${esc(sel.tool)}(${esc(sel.args)})</div>` : ''}
          <div class="tw-tr-sec-title">请求计时</div>
          <div class="tw-tr-kv"><span>开始时间</span><span>${sel.started}</span></div>
          <div class="tw-tr-kv"><span>总时长</span><b>${sel.dur.toFixed(2)} s</b></div>
          ${sel.role==='assistant' ? `<div class="tw-tr-kv"><span>TTFT</span><span>${sel.ttft}</span></div>
          <div class="tw-tr-kv"><span>生成</span><span>${sel.gen}</span></div>
          <div class="tw-tr-kv"><span>吞吐量</span><span>${sel.tps}</span></div>` : ''}
        </div>`;

    return `<div class="tw-trace-wrap">
      ${wfBarHtml}${controls}
      <div class="tw-trace-bar">
        <div class="tw-trace-modes">
          <button type="button" class="tw-trace-mode ${TW.traceMode === 'duration' ? 'on' : ''}" data-act="twTraceMode" data-v="duration">实际时间</button>
          <button type="button" class="tw-trace-mode ${TW.traceMode === 'turns' ? 'on' : ''}" data-act="twTraceMode" data-v="turns">轮次</button>
          <button type="button" class="tw-trace-mode ${TW.traceMode === 'calls' ? 'on' : ''}" data-act="twTraceMode" data-v="calls">等幅</button>
        </div>
        ${TW.traceRange ? `<button class="tw-clear-range" data-act="twTraceClearRange" aria-label="清除选区">已选 ${list.length} 条 ${ic('x',12)}</button>` : ''}
        ${t.workflow ? `<div class="tw-search" style="width:156px;height:26px;margin:0 0 0 auto;border-radius:999px">
          ${ic('search', 12)}
          <input type="search" id="twTraceSearch" placeholder="搜索轨迹…" value="${esc(TW.traceQuery).replaceAll('"','&quot;')}">
        </div>` : `<span class="tw-match-count">${list.length} / ${steps.length} 条</span>`}
        <button type="button" class="tw-pill-btn" data-act="twTraceExport" title="导出轨迹日志">${twIc('down', 12)}日志</button>
      </div>

      ${timeline}
      <div class="tw-trace-split">
        <div class="tw-trace-list scroll">${rows}</div>
        ${TW.traceInspOpen ? `<aside class="tw-trace-insp">
          <div class="tw-tr-insp-head">
            <span class="tw-tr-badge ${sel.role === 'user' ? 'user' : sel.role === 'assistant' ? 'asst' : 'tool'}">${traceTypes[sel.role]}</span>
            <span class="t-11 ter">第 ${sel.turn} 轮 · 步骤 ${sel.step}</span>
            <div style="flex:1"></div>
            <button type="button" class="tw-icon-btn" data-act="twTraceCloseInsp" title="关闭详情">${ic('x', 12)}</button>
          </div>
          <div class="tw-tr-insp-tabs">
            <button type="button" class="${TW.traceInspTab === 'summary' ? 'on' : ''}" data-act="twTraceInspTab" data-v="summary">概要</button>
            <button type="button" class="${TW.traceInspTab === 'preview' ? 'on' : ''}" data-act="twTraceInspTab" data-v="preview">预览</button>
            <button type="button" class="${TW.traceInspTab === 'raw' ? 'on' : ''}" data-act="twTraceInspTab" data-v="raw">原始</button>
          </div>
          <div class="tw-tr-insp-body scroll">${inspBody}</div>
        </aside>` : ''}
      </div>

      <div class="tw-trace-foot">
        <span>${totalTurns} 轮 · ${steps.length} 步</span>
        <span>LLM ${llmDur.toFixed(1)}s · 工具调用 ${toolDur.toFixed(1)}s</span>
        <span>首 Token 平均 ${usage.ttft}s · ${usage.speed} tok/s</span>
        <span>缓存命中 ${usage.hitRate}%</span>
      </div>
    </div>`;
  }

  /* ---------------------- Global Page: 观测看板 (All Workspaces & Tasks) ---------------------- */
  function getTaskMetrics(t, idx = 0) {
    const seed = (t.id || '').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) + idx * 17;
    const turns = 2 + (seed % 5);
    const steps = turns * 4 + (seed % 5);
    const toolCalls = Math.max(3, steps - turns - 2);
    const llmSec = +(6.2 + (seed % 18) * 1.1).toFixed(1);
    const toolSec = +(1.4 + (seed % 9) * 0.45).toFixed(1);
    const totalSec = +(llmSec + toolSec).toFixed(1);
    const inputTok = 4200 + (seed % 14) * 1850;
    const reasonTok = 1100 + (seed % 9) * 420;
    const outTok = 680 + (seed % 7) * 210;
    const totalTok = inputTok + reasonTok + outTok;
    const cacheRate = 82 + (seed % 16);
    const ttft = +(0.72 + (seed % 8) * 0.14).toFixed(2);
    const tps = 78 + (seed % 26);
    return { turns, steps, toolCalls, llmSec, toolSec, totalSec, inputTok, reasonTok, outTok, totalTok, cacheRate, ttft, tps };
  }

  function fmtTok(n) {
    return n >= 1000000 ? `${(n / 1000000).toFixed(2)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
  }

  window.pObs = function pObsPage() {
    const allTasks = DATA.tasks || [];
    const rangeMul = TW.obsRange === '1d' ? 1 : TW.obsRange === '7d' ? 3 : 8;

    // Drill-down view for a specific task
    if (TW.obsTaskId) {
      const t = allTasks.find((x) => x.id === TW.obsTaskId);
      if (t) {
        const m = getTaskMetrics(t);
        return `<div class="obs-drill">
          <div class="obs-drill-head">
            <button type="button" class="obs-back" data-act="twObsBack">${ic('chev', 13)}<span>观测看板</span></button>
            <button type="button" class="btn sm" data-act="twObsOpenTask" data-v="${esc(t.id)}">进入任务对话 ›</button>
          </div>
          ${t.workflow ? `${renderObservationInfo(t)}<div class="obs-drill-kpis">
            <div class="obs-mini-kpi"><span>执行耗时</span><b>${m.totalSec}s</b><small>LLM ${m.llmSec}s · 工具 ${m.toolSec}s</small></div>
            <div class="obs-mini-kpi"><span>Token 消耗</span><b>${fmtTok(m.totalTok)}</b><small>输入 ${fmtTok(m.inputTok)} · 思考 ${fmtTok(m.reasonTok)}</small></div>
            <div class="obs-mini-kpi"><span>轮次与工具</span><b>${m.turns} 轮 / ${m.steps} 步</b><small>工具调用 ${m.toolCalls} 次</small></div>
            <div class="obs-mini-kpi"><span>延迟与缓存</span><b>${m.cacheRate}% 命中</b><small>TTFT ${m.ttft}s · ${m.tps} tok/s</small></div>
          </div>` : ''}
          <div class="obs-drill-trace">${renderTaskObservation(t)}</div>
        </div>`;
      }
      TW.obsTaskId = null;
    }

    const enriched = allTasks.map((t, i) => ({ t, m: getTaskMetrics(t, i) }));
    const wsStats = (DATA.projects || []).map((p, idx) => {
      const items = enriched.filter((x) => x.t.proj === p.n);
      const tok = items.reduce((s, x) => s + x.m.totalTok, 0) * rangeMul;
      const inTok = items.reduce((s, x) => s + x.m.inputTok, 0) * rangeMul;
      const reTok = items.reduce((s, x) => s + x.m.reasonTok, 0) * rangeMul;
      const outTok = items.reduce((s, x) => s + x.m.outTok, 0) * rangeMul;
      const calls = items.reduce((s, x) => s + x.m.toolCalls, 0) * rangeMul;
      const avgSec = items.length ? +(items.reduce((s, x) => s + x.m.totalSec, 0) / items.length).toFixed(1) : 0;
      const avgCache = items.length ? Math.round(items.reduce((s, x) => s + x.m.cacheRate, 0) / items.length) : 0;
      const fails = items.filter((x) => x.t.st === 'fail').length;
      const spark = [34, 58, 46, 72, 65, 88, 76].map((v, k) => Math.max(18, Math.min(96, ((v + idx * 19 + k * 7) % 75) + 20)));
      return { p, count: items.length, tok, inTok, reTok, outTok, calls, avgSec, avgCache, fails, spark };
    });

    const shown = enriched.filter((x) => TW.obsWs === 'all' || x.t.proj === TW.obsWs);
    const totalRuns = shown.length * rangeMul;
    const totalTok = shown.reduce((s, x) => s + x.m.totalTok, 0) * rangeMul;
    const totalIn = shown.reduce((s, x) => s + x.m.inputTok, 0) * rangeMul;
    const totalReason = shown.reduce((s, x) => s + x.m.reasonTok, 0) * rangeMul;
    const totalOut = shown.reduce((s, x) => s + x.m.outTok, 0) * rangeMul;
    const totalCalls = shown.reduce((s, x) => s + x.m.toolCalls, 0) * rangeMul;
    const avgSec = shown.length ? (shown.reduce((s, x) => s + x.m.totalSec, 0) / shown.length).toFixed(1) : '0.0';
    const avgTtft = shown.length ? (shown.reduce((s, x) => s + x.m.ttft, 0) / shown.length).toFixed(2) : '0.00';
    const avgTps = shown.length ? Math.round(shown.reduce((s, x) => s + x.m.tps, 0) / shown.length) : 0;
    const avgCache = shown.length ? Math.round(shown.reduce((s, x) => s + x.m.cacheRate, 0) / shown.length) : 0;
    const failCount = shown.filter((x) => x.t.st === 'fail').length;
    const okRate = shown.length ? Math.round(((shown.length - failCount) / shown.length) * 100) : 100;

    // Visual chart data: 7-bucket trend & Token composition donut
    const trendLabels = TW.obsRange === '1d'
      ? ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00']
      : TW.obsRange === '7d'
      ? ['周一', '周二', '周三', '周四', '周五', '周六', '今日']
      : ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', '本周'];
    const baseTrend = [42, 68, 54, 86, 74, 62, 92];
    const wsBias = TW.obsWs === 'all' ? 0 : (TW.obsWs.length * 11) % 24;
    const trendVals = baseTrend.map((v, i) => Math.max(20, Math.min(98, v - wsBias + ((i % 2) ? 6 : -4))));
    const polyPts = trendVals.map((v, i) => `${Math.round(24 + i * 52)},${Math.round(98 - v * 0.82)}`).join(' ');
    const areaPts = `24,98 ${polyPts} 336,98`;

    const tokSum = Math.max(1, totalIn + totalReason + totalOut);
    const inPct = Math.round((totalIn / tokSum) * 100);
    const rePct = Math.round((totalReason / tokSum) * 100);
    const outPct = Math.max(1, 100 - inPct - rePct);
    const circ = 2 * Math.PI * 36;
    const inDash = (inPct / 100) * circ;
    const reDash = (rePct / 100) * circ;
    const outDash = (outPct / 100) * circ;

    const ringSvg = (pct) => {
      const r = 13;
      const c = 2 * Math.PI * r;
      const off = c * (1 - pct / 100);
      return `<svg class="obs-ring" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <circle cx="17" cy="17" r="${r}" fill="none" stroke="var(--tw-bd)" stroke-width="2.6"/>
        <circle class="obs-ring-fg" cx="17" cy="17" r="${r}" fill="none" stroke-width="2.6" stroke-linecap="round"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 17 17)"/>
        <text x="17" y="19.5" text-anchor="middle" font-size="8.5" font-weight="600" fill="var(--tw-fg-2)">${pct}%</text>
      </svg>`;
    };

    return `<div class="phead">
      <div class="phead-row">
        <div>
          <h1 class="t-h20" style="margin:0">观测看板</h1>
          <p class="t-12 ter" style="margin:4px 0 0">聚合全部工作空间与任务的执行轨迹、Token 消耗、耗时与缓存命中率，点击任意任务下钻查看详情</p>
        </div>
        <div class="sp"></div>
        <div class="tw-trace-modes" role="group" aria-label="时间范围">
          <button type="button" class="tw-trace-mode ${TW.obsRange === '1d' ? 'on' : ''}" data-act="twObsRange" data-v="1d">今日</button>
          <button type="button" class="tw-trace-mode ${TW.obsRange === '7d' ? 'on' : ''}" data-act="twObsRange" data-v="7d">近 7 天</button>
          <button type="button" class="tw-trace-mode ${TW.obsRange === '30d' ? 'on' : ''}" data-act="twObsRange" data-v="30d">近 30 天</button>
        </div>
        <button type="button" class="btn sm" data-act="toast" data-v="已导出全局观测报告（JSON）">${twIc('down', 13)}导出报告</button>
      </div>
    </div>

    <div class="pbody scroll obs-body">
      <section class="obs-kpi-grid">
        <div class="obs-kpi-card">
          <div class="obs-kpi-lbl">任务执行总览</div>
          <div class="obs-kpi-val">${totalRuns} <small>次</small></div>
          <div class="obs-kpi-sub">成功率 <b>${okRate}%</b> · 异常 ${failCount} 条</div>
        </div>
        <div class="obs-kpi-card">
          <div class="obs-kpi-lbl">Token 总消耗</div>
          <div class="obs-kpi-val">${fmtTok(totalTok)}</div>
          <div class="obs-kpi-sub">输入 ${fmtTok(totalIn)} · 思考 ${fmtTok(totalReason)} · 输出 ${fmtTok(totalOut)}</div>
        </div>
        <div class="obs-kpi-card">
          <div class="obs-kpi-lbl">平均端到端耗时</div>
          <div class="obs-kpi-val">${avgSec} <small>s</small></div>
          <div class="obs-kpi-sub">首 Token ${avgTtft}s · 吞吐 ${avgTps} tok/s</div>
        </div>
        <div class="obs-kpi-card">
          <div class="obs-kpi-lbl">工具调用与缓存</div>
          <div class="obs-kpi-val">${avgCache}% <small>命中</small></div>
          <div class="obs-kpi-sub">工具调用共 <b>${totalCalls}</b> 次</div>
        </div>
      </section>

      <section class="obs-charts-grid">
        <div class="obs-chart-card">
          <div class="obs-chart-head">
            <b>Token 消耗与执行活跃趋势</b>
            <span class="t-11 ter">${TW.obsWs === 'all' ? '全部工作空间' : esc(P(TW.obsWs).label)}</span>
          </div>
          <svg class="obs-area-svg" aria-hidden="true">
            <svg viewBox="0 0 360 120" preserveAspectRatio="none">
              <defs>
                <linearGradient id="obsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--tw-primary)" stop-opacity="0.16"/>
                  <stop offset="100%" stop-color="var(--tw-primary)" stop-opacity="0.01"/>
                </linearGradient>
              </defs>
              <line x1="16" y1="26" x2="344" y2="26" stroke="var(--tw-bd)" stroke-dasharray="3 3"/>
              <line x1="16" y1="62" x2="344" y2="62" stroke="var(--tw-bd)" stroke-dasharray="3 3"/>
              <line x1="16" y1="98" x2="344" y2="98" stroke="var(--tw-bd)"/>
              <polygon points="${areaPts}" fill="url(#obsAreaGrad)"/>
              <polyline points="${polyPts}" fill="none" stroke="var(--tw-primary)" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/>
            </svg>
            ${trendVals.map((v, i) => {
              const cx = (24 + i * 52) / 360 * 100;
              const cy = Math.round(98 - v * 0.82) / 120 * 100;
              return `<circle cx="${cx}%" cy="${cy}%" r="2.8" fill="var(--tw-card)" stroke="var(--tw-primary)" stroke-width="1.75"/>
                <text x="${cx}%" y="95%" text-anchor="middle" font-size="11" fill="var(--tw-fg-3)">${trendLabels[i]}</text>`;
            }).join('')}
          </svg>
        </div>

        <div class="obs-chart-card">
          <div class="obs-chart-head">
            <b>Token 构成与缓存效率</b>
            <span class="t-11 ter">总计 ${fmtTok(totalTok)}</span>
          </div>
          <div class="obs-donut-layout">
            <svg class="obs-donut-svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
              <circle cx="48" cy="48" r="36" fill="none" stroke="var(--tw-bd)" stroke-width="9"/>
              <circle cx="48" cy="48" r="36" fill="none" stroke="var(--tw-primary)" stroke-width="9"
                stroke-dasharray="${inDash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 48 48)"/>
              <circle cx="48" cy="48" r="36" fill="none" stroke="color-mix(in srgb, var(--tw-primary) 52%, transparent)" stroke-width="9"
                stroke-dasharray="${reDash.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-inDash).toFixed(1)}" transform="rotate(-90 48 48)"/>
              <circle cx="48" cy="48" r="36" fill="none" stroke="color-mix(in srgb, var(--tw-primary) 22%, transparent)" stroke-width="9"
                stroke-dasharray="${outDash.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-(inDash + reDash)).toFixed(1)}" transform="rotate(-90 48 48)"/>
              <text x="48" y="46" text-anchor="middle" font-size="14" font-weight="600" fill="var(--tw-fg)">${avgCache}%</text>
              <text x="48" y="59" text-anchor="middle" font-size="9" fill="var(--tw-fg-3)">缓存命中</text>
            </svg>
            <div class="obs-donut-legend">
              <div><i style="background:var(--tw-primary)"></i><span>输入上下文</span><b>${inPct}%</b><small>${fmtTok(totalIn)}</small></div>
              <div><i style="background:color-mix(in srgb, var(--tw-primary) 52%, transparent)"></i><span>推理思考</span><b>${rePct}%</b><small>${fmtTok(totalReason)}</small></div>
              <div><i style="background:color-mix(in srgb, var(--tw-primary) 24%, transparent)"></i><span>生成输出</span><b>${outPct}%</b><small>${fmtTok(totalOut)}</small></div>
            </div>
          </div>
        </div>
      </section>

      <section class="obs-section">
        <div class="obs-sec-head">
          <h2 class="t-h14" style="margin:0">任务执行明细</h2>
          <span class="t-12 ter">${shown.length} 条任务 · 点击行下钻查看执行轨迹</span>
          <div style="flex:1"></div>
          <div class="obs-ws-select-wrap">
            <button type="button" class="tw-diff-scope-pill" data-act="twObsWsMenu">
              ${ic('folder', 12)}
              <span>${TW.obsWs === 'all' ? '全部工作空间' : esc(P(TW.obsWs).label)}</span>
              ${ic('chevd', 11)}
            </button>
            ${TW.obsWsMenu ? `<div class="tw-menu" data-stop>
              <button type="button" class="${TW.obsWs === 'all' ? 'on' : ''}" data-act="twObsWs" data-v="all"><span>全部工作空间</span></button>
              ${(DATA.projects || []).map((p) => `<button type="button" class="${TW.obsWs === p.n ? 'on' : ''}" data-act="twObsWs" data-v="${esc(p.n)}"><span>${esc(p.label)}</span></button>`).join('')}
            </div>` : ''}
          </div>
        </div>
        <div class="obs-table-wrap">
          <table class="tbl obs-table">
            <thead>
              <tr>
                <th style="width:28%">任务名称</th>
                <th style="width:15%">工作空间</th>
                <th style="width:10%">状态</th>
                <th style="width:11%">轮次 / 步数</th>
                <th style="width:14%">耗时 (LLM/工具)</th>
                <th style="width:10%">Token</th>
                <th style="width:8%">缓存</th>
                <th style="width:10%;text-align:right">执行详情</th>
              </tr>
            </thead>
            <tbody>
              ${shown.map(({ t, m }) => `
                <tr class="obs-row" data-act="twObsDrill" data-v="${esc(t.id)}">
                  <td><span class="obs-task-title">${esc(t.title)}${t.workflow ? '<em class="tw-wf-badge sm">Workflow</em>' : ''}</span></td>
                  <td><span class="t-12 ter">${esc(P(t.proj).label)}</span></td>
                  <td>${chip(t.st)}</td>
                  <td class="obs-mono">${m.turns} 轮 / ${m.steps} 步</td>
                  <td class="obs-mono">${m.totalSec}s <span class="ter">(${m.llmSec}/${m.toolSec})</span></td>
                  <td class="obs-mono">${fmtTok(m.totalTok)}</td>
                  <td class="obs-mono">${m.cacheRate}%</td>
                  <td style="text-align:right"><span class="obs-drill-link">查看轨迹 ›</span></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>`;
  };

  /* ---------------------- Global Page: 站点 (Sites & Artifacts Hub) ---------------------- */
  const SITE_ITEMS = [
    {
      id: 'site-1',
      title: 'AgentSpace Design System',
      kind: 'site',
      kindLabel: '站点',
      url: 'https://agentspace.codearts.site/design-system',
      scope: '所有人',
      ts: '6 小时前',
      owner: '你',
      taskId: 'T-2108',
      thumb: 'design-system',
      desc: 'CodeArts 0.2.3 客户端设计规范、语义 Token 与组件交互实时预览站点。',
    },
    {
      id: 'site-2',
      title: 'AgentSpace 2.0 · 交互原型',
      kind: 'site',
      kindLabel: '站点',
      url: 'https://agentspace.codearts.site/v2-preview',
      scope: '所有人',
      ts: '昨天',
      owner: '你',
      taskId: 'T-2109',
      thumb: 'prototype',
      desc: '单 Agent 任务详情、右侧动态工具面板与 Workflow 多阶段执行原型。',
    },
    {
      id: 'site-3',
      title: '算子开发 Agent 交互设计模式',
      kind: 'slide',
      kindLabel: '幻灯片',
      url: 'https://agentspace.codearts.site/decks/operator-agent',
      scope: '工作空间',
      ts: '11月27日',
      owner: '你',
      taskId: 'T-2041',
      thumb: 'slides',
      desc: '面向算子研发场景的 Agent 编排范式、人机确认边界与可视化验收汇报。',
    },
    {
      id: 'site-4',
      title: '开发者学习中心 DLC',
      kind: 'site',
      kindLabel: '站点',
      url: 'https://dlc.codearts.site/home',
      scope: '所有人',
      ts: '11月25日',
      owner: '你',
      taskId: 'T-2108',
      thumb: 'learning',
      desc: '面向内部研发团队的 CodeAgent 快速上手指南、Skill 案例与最佳实践门户。',
    },
    {
      id: 'site-5',
      title: 'DeepSeek Super-agent 洞察报告',
      kind: 'page',
      kindLabel: '页面',
      url: 'https://agentspace.codearts.site/docs/super-agent',
      scope: '工作空间',
      ts: '11月23日',
      owner: '林知夏',
      taskId: 'T-2041',
      thumb: 'insights',
      desc: 'Super-agent 与轨迹观测体验拆解，对比 AgentSpace 2.0 机会点。',
    },
    {
      id: 'site-6',
      title: '研发效能与 Token 观测大盘',
      kind: 'data',
      kindLabel: '数据看板',
      url: 'https://agentspace.codearts.site/dash/telemetry',
      scope: '所有人',
      ts: '11月21日',
      owner: '你',
      taskId: 'T-2109',
      thumb: 'telemetry',
      desc: '实时聚合各工作空间任务成功率、延迟分布与上下文缓存命中率。',
    },
  ];

  function renderSiteThumb(item) {
    return `<span class="site-cover-frame">${coverArt(item.thumb)}</span>`;
  }

  window.pSites = function pSitesPage() {
    const q = TW.sitesQuery.trim().toLowerCase();
    const tabs = [
      ['all', '全部'],
      ['site', '站点'],
      ['page', '页面'],
      ['slide', '幻灯片'],
      ['data', '数据看板'],
    ];
    const items = SITE_ITEMS.filter((x) => {
      if (TW.sitesTab !== 'all' && x.kind !== TW.sitesTab) return false;
      if (q && !`${x.title} ${x.desc} ${x.url} ${x.kindLabel}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const preview = TW.sitesPreviewId ? SITE_ITEMS.find((x) => x.id === TW.sitesPreviewId) : null;

    return `<div class="phead">
      <div class="phead-row">
        <h1 class="t-h20" style="margin:0">站点</h1>
        <div class="sp"></div>
        <div class="tw-search sites-search">
          ${ic('search', 13)}
          <input type="search" id="twSitesSearch" placeholder="搜索站点、页面或产物…" value="${esc(TW.sitesQuery)}">
        </div>
        <div class="sites-create-wrap">
          <button type="button" class="sites-create-btn" aria-expanded="${TW.sitesCreateMenu}" data-act="twSitesCreateMenu">${ic('plus', 13)}<span>创建</span>${ic('chevd', 11)}</button>
          ${TW.sitesCreateMenu ? `<div class="tw-menu" data-stop>
            <button type="button" data-act="twSitesCreate" data-v="创建一个可分享的产品文档站点">${ic('globe', 13)}<span>新建站点</span></button>
            <button type="button" data-act="twSitesCreate" data-v="创建一个可交互原型页面并发布">${ic('doc', 13)}<span>新建交互页面</span></button>
            <button type="button" data-act="twSitesCreate" data-v="生成一套项目方案汇报幻灯片">${ic('board', 13)}<span>新建汇报幻灯片</span></button>
            <button type="button" data-act="twSitesCreate" data-v="生成一个可视化数据观测看板">${twIc('trace', 13)}<span>新建数据看板</span></button>
          </div>` : ''}
        </div>
      </div>
      <div class="sites-subbar">
        <div class="sites-pills" role="tablist" aria-label="站点分类">
          ${tabs.map(([k, lbl]) => `<button type="button" class="sites-pill ${TW.sitesTab === k ? 'on' : ''}" role="tab" aria-selected="${TW.sitesTab === k}" data-act="twSitesTab" data-v="${k}">${lbl}</button>`).join('')}
        </div>
        <div class="sites-view-toggle" role="group" aria-label="切换视图">
          <button type="button" class="tw-icon-btn ${TW.sitesView === 'grid' ? 'on' : ''}" aria-pressed="${TW.sitesView === 'grid'}" data-act="twSitesView" data-v="grid" title="网格视图">${ic('nav-home', 14)}</button>
          <button type="button" class="tw-icon-btn ${TW.sitesView === 'list' ? 'on' : ''}" aria-pressed="${TW.sitesView === 'list'}" data-act="twSitesView" data-v="list" title="列表视图">${ic('list', 14)}</button>
        </div>
      </div>
    </div>

    <div class="pbody scroll sites-body">
      ${items.length
        ? (TW.sitesView === 'grid'
            ? `<div class="sites-grid">
                ${items.map((item) => `
                  <article class="site-card" data-act="twSitesPreview" data-v="${esc(item.id)}">
                    <div class="site-card-thumb">${renderSiteThumb(item)}</div>
                    <div class="site-card-meta">
                      <div class="site-card-title">${esc(item.title)}</div>
                      <div class="site-card-sub">
                        <span>${esc(item.kindLabel)}</span>
                        <span>·</span>
                        <span>${esc(item.ts)}</span>
                        <span style="flex:1"></span>
                        <span>${ic('globe', 11)} ${esc(item.scope)}</span>
                      </div>
                    </div>
                  </article>`).join('')}
              </div>`
            : `<div class="sites-list">
                ${items.map((item) => `
                  <div class="site-row" data-act="twSitesPreview" data-v="${esc(item.id)}">
                    <div class="site-row-thumb">${renderSiteThumb(item)}</div>
                    <div class="site-row-copy">
                      <b>${esc(item.title)}</b>
                      <small>${ic('globe', 11)} ${esc(item.scope)} · ${esc(item.ts)} · ${esc(item.kindLabel)}</small>
                    </div>
                    <div class="site-row-owner">${av(item.owner === '你' ? '我' : item.owner[0], '', 22)}<span>${esc(item.owner)}</span></div>
                    <button type="button" class="tw-icon-btn" data-act="twSitesCopyUrl" data-v="${esc(item.url)}" data-stop title="复制访问链接">${twIc('copy', 13)}</button>
                  </div>`).join('')}
              </div>`)
        : `<div class="empty">${ic('globe', 26)}<p>没有匹配的站点或产物</p></div>`}

      ${preview ? `<div class="sites-modal-mask" data-act="twSitesClosePreview">
        <div class="sites-modal" data-stop>
          <div class="sites-modal-head">
            <div style="min-width:0">
              <b>${esc(preview.title)}</b>
              <div class="t-11 ter" style="font-family:var(--tw-mono)">${esc(preview.url)}</div>
            </div>
            <div style="flex:1"></div>
            <button type="button" class="btn sm" data-act="twSitesCopyUrl" data-v="${esc(preview.url)}">${twIc('copy', 12)}复制链接</button>
            <button type="button" class="btn sm pri" data-act="twSitesOpenTask" data-v="${esc(preview.taskId)}">在任务中迭代 ›</button>
            <button type="button" class="tw-icon-btn" data-act="twSitesClosePreview" title="关闭">${ic('x', 14)}</button>
          </div>
          <div class="sites-modal-stage">${renderSiteThumb(preview)}</div>
          <div class="sites-modal-foot">
            <span>${ic('globe', 12)} 可见范围：${esc(preview.scope)} · 最近更新：${esc(preview.ts)}</span>
            <span>${esc(preview.desc)}</span>
          </div>
        </div>
      </div>` : ''}
    </div>`;
  };

  /* ---------------------- Enhanced Global Page: Workspace Detail ---------------------- */
  const WS_DEFAULT_SKILLS = [
    { id: 'sk-review', name: '代码检视规范', desc: '提交前自动核对空态兜底、类型约束与命名规范', on: true },
    { id: 'sk-test', name: '单测自动回归', desc: '改动源码后自动运行关联测试并附带通过率证据', on: true },
    { id: 'sk-mr', name: 'CodeHub MR 同步', desc: '自动拉取待检视 MR 上下文并生成评审建议', on: true },
    { id: 'sk-doc', name: '文档与纪要回写', desc: '任务完成后自动整理结构化摘要并同步至知识库', on: false },
  ];

  function getWsSkills(wsId) {
    if (!TW.wsSkills[wsId]) {
      TW.wsSkills[wsId] = Object.fromEntries(WS_DEFAULT_SKILLS.map((s) => [s.id, s.on]));
    }
    return TW.wsSkills[wsId];
  }

  function getWsRules(p) {
    if (TW.wsRules[p.n] === undefined) {
      TW.wsRules[p.n] = `# ${p.label} · Agent 执行规范\n\n1. 所有代码修改必须保留旧接口兼容，并补充边界空态单元测试。\n2. 涉及界面样式调整时严格遵循语义 Design Token，兼容深浅主题。\n3. 输出最终产物时附带可追溯的改动文件清单与验证结果。`;
    }
    return TW.wsRules[p.n];
  }

  window.pWorkspace = function pWorkspaceEnhanced() {
    const p = P(S.workspaceId);
    const tasks = tasksInWorkspace(p);
    const arts = tasks.flatMap((t) =>
      (t.arts || []).filter((a) => !/文件变更/.test(a.n)).map((art, index) => ({ art, task: t, index }))
    );
    const connections = S.wsConnections[p.n] || (S.wsConnections[p.n] = WORKSPACE_SYSTEMS.map((x) => x.id));
    const connected = WORKSPACE_SYSTEMS.filter((x) => connections.includes(x.id));
    const system = connected.find((x) => x.id === S.wsSystem) || connected[0];
    const totalPendingSys = connected.reduce((sum, sys) => sum + sys.rows.filter((r) => r.pending).length, 0);
    const waitTasks = tasks.filter((t) => t.st === 'wait' || t.st === 'fail').length;
    const avgCache = tasks.length
      ? Math.round(tasks.reduce((s, t, i) => s + getTaskMetrics(t, i).cacheRate, 0) / tasks.length)
      : 92;

    const iq = TW.wsItemQuery.trim().toLowerCase();
    const sysRows = system
      ? system.rows.filter((x) => (S.wsFilter === 'all' || x.pending) && (!iq || `${x.id} ${x.title} ${x.meta} ${x.owner}`.toLowerCase().includes(iq)))
      : [];

    const tq = TW.wsTaskQuery.trim().toLowerCase();
    const filteredTasks = tasks.filter((t) => {
      if (TW.wsTaskFilter !== 'all' && t.st !== TW.wsTaskFilter) return false;
      if (tq && !`${t.title} ${t.branch || ''} ${t.now || ''}`.toLowerCase().includes(tq)) return false;
      return true;
    });

    const filteredArts = arts.filter(({ art }) => {
      if (TW.wsArtFilter === 'code') return art.t === 'code';
      if (TW.wsArtFilter === 'doc') return art.t !== 'code';
      return true;
    });

    const skillsMap = getWsSkills(p.n);
    const wsTabs = [
      ['overview', '总览', null],
      ['tasks', '任务', tasks.length],
      ['artifacts', '任务产物', arts.length],
      ['rules', '规则与上下文', null],
      ['settings', '设置', null],
    ];

    const overviewHtml = `
      <section class="ws-kpi-strip">
        <button type="button" class="ws-kpi" data-act="workspaceTab" data-v="tasks">
          <span>空间任务</span>
          <b>${tasks.length}</b>
          <small>${waitTasks ? `${waitTasks} 条待确认` : '全部运行正常'}</small>
        </button>
        <div class="ws-kpi">
          <span>研发待办</span>
          <b>${totalPendingSys}</b>
          <small>来自 ${connected.length} 个已连系统</small>
        </div>
        <button type="button" class="ws-kpi" data-act="workspaceTab" data-v="artifacts">
          <span>交付产物</span>
          <b>${arts.length}</b>
          <small>文档与代码变更</small>
        </button>
        <button type="button" class="ws-kpi" data-act="twWsOpenObs" data-v="${esc(p.n)}">
          <span>观测健康度</span>
          <b>${avgCache}%</b>
          <small>上下文缓存命中 ›</small>
        </button>
      </section>

      <section class="workspace-systems">
        <div class="wb-sec-h">
          <h2 class="t-h14">已连接的研发系统</h2>
          <span class="note">${connected.length} 个系统</span>
          <span class="sp"></span>
          <button class="btn sm" data-act="wsManage" aria-expanded="${S.wsManage}">${ic('plug', 13)}管理连接</button>
        </div>
        ${S.wsManage ? `<div class="card system-connections">
          <div class="t-12 ter">选择此工作空间连接的研发作业系统</div>
          ${WORKSPACE_SYSTEMS.map((x) => `
            <div>
              <span>${ic(x.icon, 16)}<b>${x.name}</b><small>${x.kind}</small></span>
              <button role="switch" aria-label="连接 ${x.name}" aria-checked="${connections.includes(x.id)}" class="system-switch ${connections.includes(x.id) ? 'on' : ''}" data-act="wsConnect" data-v="${x.id}">${connections.includes(x.id) ? '已连接' : '连接'}</button>
            </div>`).join('')}
          <div><span class="t-11 ter">示例连接，支持一键将事项指派给 Agent</span><button class="btn sm" data-act="wsManage">完成</button></div>
        </div>` : ''}
        <div class="system-selector" role="tablist" aria-label="研发作业系统">
          ${connected.map((x) => `
            <button role="tab" aria-selected="${system && system.id === x.id}" class="system-tile ${system && system.id === x.id ? 'on' : ''}" data-act="wsSystem" data-v="${x.id}">
              <span class="system-mark">${ic(x.icon, 20)}</span>
              <span><b>${x.name}</b><small>${x.kind}</small></span>
              <span class="system-count">${x.rows.filter((r) => r.pending).length}<small>待我处理</small></span>
            </button>`).join('')}
        </div>
      </section>

      ${system ? `<section class="card system-work-items">
        <div class="system-work-header">
          <div>
            <h2 class="t-h14">${system.name} · ${system.kind}</h2>
            <p>${esc(p.label)} · ${system.description}</p>
          </div>
          <span class="sp"></span>
          <div class="tw-search" style="width:190px;height:28px;margin:0;border-radius:999px">
            ${ic('search', 12)}
            <input type="search" id="twWsItemSearch" placeholder="筛选 ${system.name} 事项…" value="${esc(TW.wsItemQuery)}">
          </div>
        </div>
        <div class="system-work-toolbar">
          <div class="integration-tabs" role="tablist" aria-label="作业范围">
            ${[['pending', system.pending], ['all', system.all]].map(([key, label]) => `
              <button role="tab" aria-selected="${S.wsFilter === key}" class="${S.wsFilter === key ? 'on' : ''}" data-act="wsFilter" data-v="${key}">
                ${label}<span>${key === 'pending' ? system.rows.filter((x) => x.pending).length : system.rows.length}</span>
              </button>`).join('')}
          </div>
          <span class="sp"></span>
          <div class="system-view-toggle" role="group" aria-label="作业视图">
            ${[['list', 'list', '列表视图'], ['cards', 'grid', '卡片视图']].map(([key, icon, label]) => `
              <button aria-label="${label}" aria-pressed="${S.wsView === key}" class="${S.wsView === key ? 'on' : ''}" data-act="wsView" data-v="${key}">${ic(icon, 15)}</button>`).join('')}
          </div>
        </div>
        <div class="system-items ${S.wsView}">
          ${sysRows.map((x) => `
            <article class="system-item ${S.wsItem === x.id ? 'expanded' : ''}">
              <button class="system-item-main" data-act="wsItem" data-v="${x.id}" aria-expanded="${S.wsItem === x.id}">
                <span class="system-item-icon">${ic(system.icon, 17)}</span>
                <span class="system-item-copy">
                  <span class="system-item-id">${x.id}</span>
                  <b>${x.title}</b>
                  <small>${x.meta}</small>
                </span>
                <span class="system-item-status">${x.status}</span>
                <span class="system-item-owner">${x.owner}<small>${x.time}</small></span>
                ${ic('chevd', 13)}
              </button>
              ${S.wsItem === x.id ? `<div class="system-item-detail">
                <p>${x.detail}</p>
                <div class="ws-item-actions">
                  <span class="t-12 ter">所属空间：${esc(p.label)}</span>
                  <div style="flex:1"></div>
                  <button type="button" class="tw-pill-btn on" data-act="twWsDispatch" data-v="${esc(`${x.id} ${x.title}：${x.detail}`)}">${ic('spark', 12)}交给 Agent 处理</button>
                </div>
              </div>` : ''}
            </article>`).join('') || '<div class="t-12 ter" style="padding:24px;text-align:center">没有匹配的研发事项</div>'}
        </div>
      </section>` : `<section class="card empty">${ic('plug', 28)}<h2 class="t-h16">尚未连接研发系统</h2><p>连接代码仓、需求管理或研发作业系统，集中查看待处理事项。</p><button class="btn" data-act="wsManage">连接研发系统</button></section>`}`;

    const tasksHtml = `
      <div class="ws-toolbar">
        <div class="sites-pills">
          ${[['all', '全部'], ['wait', '待确认'], ['run', '进行中'], ['verify', '待验收'], ['done', '已完成']].map(([k, lbl]) => `
            <button type="button" class="sites-pill ${TW.wsTaskFilter === k ? 'on' : ''}" data-act="twWsTaskFilter" data-v="${k}">${lbl}</button>`).join('')}
        </div>
        <div class="tw-search" style="width:210px;height:30px;margin:0;border-radius:999px">
          ${ic('search', 12)}
          <input type="search" id="twWsTaskSearch" placeholder="搜索空间内任务…" value="${esc(TW.wsTaskQuery)}">
        </div>
      </div>
      <div class="ws-task-list">
        ${filteredTasks.map((t) => `
          <div class="ws-task-row" data-act="task" data-v="${esc(t.id)}">
            <div class="ws-task-main">
              <div class="ws-task-title">
                <b>${esc(t.title)}</b>
                ${t.branch ? `<span class="ws-branch-tag">${esc(t.branch)}</span>` : ''}
              </div>
              <small>${esc(t.now || t.trigger || '')}</small>
            </div>
            ${chip(t.st)}
            <span class="t-12 ter" style="min-width:56px;text-align:right">${esc(t.ts)}</span>
            <button type="button" class="tw-pill-btn" data-act="twWsTaskTrace" data-v="${esc(t.id)}" data-stop>轨迹 ›</button>
          </div>`).join('') || '<div class="empty"><p>当前筛选下没有任务</p></div>'}
      </div>`;

    const artifactsHtml = `
      <div class="ws-toolbar">
        <div class="sites-pills">
          ${[['all', '全部产物'], ['doc', '文档'], ['code', '代码']].map(([k, lbl]) => `
            <button type="button" class="sites-pill ${TW.wsArtFilter === k ? 'on' : ''}" data-act="twWsArtFilter" data-v="${k}">${lbl}</button>`).join('')}
        </div>
        <span class="t-12 ter">共 ${filteredArts.length} 份可预览产物</span>
      </div>
      <div class="cards2">
        ${filteredArts.map(({ art, task }) => `
          <button class="card workspace-artifact" ${artifactTarget(art,'twPaOpenArt',task.id+'|'+art.n)}>
            ${fileTypeBadge(art.n)}
            <span>
              <b>${esc(art.n)}</b>
              <small>${esc(task.title)} · ${art.st === 'verify' ? '待验证' : '已验证'}</small>
            </span>
            ${ic('chev', 14)}
          </button>`).join('') || '<p class="ter">暂无匹配产物</p>'}
      </div>`;

    const rulesHtml = `
      <div class="ws-rules-grid">
        <section class="card ws-panel">
          <div class="ws-panel-head">
            <div>
              <h2 class="t-h14" style="margin:0">空间指令（AGENTS.md）</h2>
              <p class="t-12 ter" style="margin:3px 0 0">在此空间下发起的所有任务都会自动注入以下规则</p>
            </div>
            <button type="button" class="tw-pill-btn on" data-act="twWsSaveRules">保存规则</button>
          </div>
          <textarea id="twWsRulesInput" class="ws-rules-textarea" rows="7">${esc(getWsRules(p))}</textarea>
          <div class="ws-index-bar">
            <span>${ic('check', 12)} 代码与文档上下文已索引（142 个文件 · 2 分钟前同步）</span>
            <button type="button" class="tw-pill-btn" data-act="toast" data-v="已触发工作空间上下文增量重建">${twIc('refresh', 12)}重建索引</button>
          </div>
        </section>

        <section class="card ws-panel">
          <div class="ws-panel-head">
            <div>
              <h2 class="t-h14" style="margin:0">已挂载技能与自动化</h2>
              <p class="t-12 ter" style="margin:3px 0 0">按工作空间维度启停 Agent 扩展能力</p>
            </div>
          </div>
          <div class="ws-skill-list">
            ${WS_DEFAULT_SKILLS.map((sk) => {
              const on = !!skillsMap[sk.id];
              return `<div class="ws-skill-row">
                <div>
                  <b>${esc(sk.name)}</b>
                  <small>${esc(sk.desc)}</small>
                </div>
                <button type="button" role="switch" aria-checked="${on}" class="system-switch ${on ? 'on' : ''}" data-act="twWsToggleSkill" data-v="${sk.id}">${on ? '已启用' : '启用'}</button>
              </div>`;
            }).join('')}
          </div>
        </section>
      </div>`;

    const settingsHtml = `
      <div class="ws-rules-grid">
        <section class="card workspace-info">
          <h2 class="t-h14" style="margin:0">基本设置</h2>
          <label class="t-13 sec" for="workspaceName">工作空间名称</label>
          <input id="workspaceName" class="workspace-name-input" value="${esc(p.label)}">
          <label class="t-13 sec" for="workspaceDescription">空间描述</label>
          <textarea id="workspaceDescription" class="workspace-name-input" rows="3">${esc(p.d)}</textarea>
          ${workspaceAppearanceEditor(p)}
          <div class="t-12 ter">执行环境：${p.env === 'cloud' ? '云端沙箱' : '本地目录'} · ${esc(p.path)}</div>
          <div><button class="btn" data-act="workspaceSave">保存设置</button></div>
        </section>
        <section class="card ws-panel">
          <h2 class="t-h14" style="margin:0">空间维护</h2>
          <div class="ws-skill-list">
            <div class="ws-skill-row">
              <div><b>置顶到左侧导航</b><small>将「${esc(p.label)}」固定在工作空间列表顶部</small></div>
              <button type="button" class="system-switch ${p.pin ? 'on' : ''}" data-act="spacePin" data-v="${esc(p.n)}">${p.pin ? '已置顶' : '置顶'}</button>
            </div>
            <div class="ws-skill-row">
              <div><b>导出空间配置</b><small>导出 AGENTS.md、连接器与技能清单（JSON）</small></div>
              <button type="button" class="tw-pill-btn" data-act="toast" data-v="已导出「${esc(p.label)}」空间配置">${twIc('down', 12)}导出</button>
            </div>
          </div>
        </section>
      </div>`;

    return `<div class="phead">
      ${personalWorkbenches.workspaceBreadcrumb(p.label)}
      <div class="phead-row">
        <span class="workspace-detail-icon">${workspaceGlyph(p,26)}</span>
        <div style="min-width:0">
          <h1 class="t-h20" style="margin:0">${esc(p.label)}</h1>
          <div class="ws-meta-line">
            <span>${esc(p.d)}</span>
            <span class="ws-meta-chip">${p.env === 'cloud' ? '云端沙箱' : '本地目录'}</span>
            <button type="button" class="ws-meta-path" data-act="twDiffCopyPath" data-v="${esc(p.path)}" title="点击复制路径">${esc(p.path)}</button>
          </div>
        </div>
        <div class="sp"></div>
        <button type="button" class="btn sm" data-act="twWsOpenObs" data-v="${esc(p.n)}">${twIc('trace', 13)}观测看板</button>
        <button type="button" class="sites-create-btn" data-act="spaceNewTask" data-v="${esc(p.n)}">${ic('plus', 13)}<span>新建任务</span></button>
      </div>
      <div class="tabs task-management-tabs" role="tablist" aria-label="工作空间详情">
        ${wsTabs.map(([key, label, cnt]) => `
          <button class="tab ${S.workspaceTab === key ? 'on' : ''}" role="tab" aria-selected="${S.workspaceTab === key}" data-act="workspaceTab" data-v="${key}">
            ${label}${cnt !== null ? `<span class="n">${cnt}</span>` : ''}
          </button>`).join('')}
      </div>
    </div>
    <div class="pbody scroll workspace-detail">
      ${S.workspaceTab === 'overview' ? overviewHtml : ''}
      ${S.workspaceTab === 'tasks' ? tasksHtml : ''}
      ${S.workspaceTab === 'artifacts' ? artifactsHtml : ''}
      ${S.workspaceTab === 'rules' ? rulesHtml : ''}
      ${S.workspaceTab === 'settings' ? settingsHtml : ''}
    </div>`;
  };

  /* ---------------------- Global Page: Assistant Hub (个人 Personal Agent / 团队 Super Agent & Agent Team) ---------------------- */
  const PA_AVATARS = {
    'personal-main': 'assets/agent-avatars/agentspace_08_lavender.png',
    'team-super': 'assets/agent-avatars/agentspace_09_violet.png',
    'team-proto': 'assets/agent-avatars/agentspace_01_orange.png',
    'team-dev': 'assets/agent-avatars/agentspace_06_sky_blue.png',
    'team-qa': 'assets/agent-avatars/agentspace_04_green.png',
  };

  const workflowAvatars = {
    '需求分析': PA_AVATARS['team-super'],
    '原型设计': PA_AVATARS['team-proto'],
    '交互测试': PA_AVATARS['team-qa'],
    '导航测试': 'assets/agent-avatars/agentspace_05_cyan.png',
    '代码评审': PA_AVATARS['team-dev'],
    '安全审计': 'assets/agent-avatars/agentspace_07_royal_blue.png',
    '设计交付': 'assets/agent-avatars/agentspace_12_coral.png'
  };

  function paBotAvatar(sz = 36, src = PA_AVATARS['personal-main']) {
    return `<img src="${src}" width="${sz}" height="${sz}" style="border-radius:${Math.round(sz * 0.26)}px;object-fit:cover;display:block;flex:0 0 auto" alt="">`;
  }

  function getPaAgents() {
    const pName = TW.paName || '个人助理';
    const tName = TW.paTeamName || '团队助理';
    return {
      personal: [
        {
          id: 'personal-main',
          name: pName,
          roleBadge: 'Personal Agent',
          no: 'NO.001 · Personal Agent',
          sub: '跟进你的所有任务与记忆',
          ts: '09:42',
          preview: '帮你看一眼手头待确认的任务，或者把想法拆成独立会话…',
          avatar: PA_AVATARS['personal-main'],
          suggestions: [
            '帮我梳理今天待确认的任务',
            '查看 SpecX 交付的当前卡点',
            '帮我记一条偏好：汇报尽量控制在 3 条要点内',
          ],
        },
      ],
      teamSuper: {
        id: 'team-super',
        name: tName,
        roleBadge: 'Super Agent',
        no: 'NO.001 · Super Agent',
        sub: '跟进团队内的所有任务与记忆',
        ts: '07:31',
        preview: '团队成员加入后可以！- 直接把任务派发给对应专家…',
        avatar: PA_AVATARS['team-super'],
        suggestions: [
          '帮我梳理今天待确认的任务',
          '把「登录页改版」拆给原型、开发和测试协同推进',
          '帮我记一条团队规范：发布前必须附回归测试报告',
        ],
      },
      teamMembers: [
        {
          id: 'team-proto',
          name: '产品原型工程师',
          roleBadge: 'Agent Team',
          no: 'NO.002 · 产品原型',
          sub: '负责需求拆解、信息架构与交互原型',
          ts: '07:34',
          preview: '添加完成。团队可以使用我啦，需要时直接派单…',
          avatar: PA_AVATARS['team-proto'],
          suggestions: [
            '输出新版助理页面的交互信息架构图',
            '把当前原型评审意见整理成改动清单',
          ],
        },
        {
          id: 'team-dev',
          name: '开发工程师',
          roleBadge: 'Agent Team',
          no: 'NO.003 · 全栈开发',
          sub: '负责代码实现、PR 评审与仓库变更',
          ts: '07:31',
          preview: '我可以直接在 Excalidraw 仓库里写代码、修 Bug…',
          avatar: PA_AVATARS['team-dev'],
          suggestions: [
            '汇总当前仓库待合入 PR 的风险点',
            '按最新原型实现团队切换与 Agent Flow 页面',
          ],
        },
        {
          id: 'team-qa',
          name: '测试工程师',
          roleBadge: 'Agent Team',
          no: 'NO.004 · 质量测试',
          sub: '负责测试计划、用例编写与回归验收',
          ts: '07:31',
          preview: '我可以按需求和原型先写测试用例，覆盖边界场景…',
          avatar: PA_AVATARS['team-qa'],
          suggestions: [
            '生成本次迭代的冒烟与回归测试用例',
            '核查浅色/深色与 Obsidian 主题的对比度',
          ],
        },
      ],
    };
  }

  function getActivePaAgent() {
    const g = getPaAgents();
    if (TW.paScope === 'personal') return g.personal[0];
    if (TW.paActiveAgent === g.teamSuper.id) return g.teamSuper;
    return g.teamMembers.find((m) => m.id === TW.paActiveAgent) || g.teamSuper;
  }

  function renderPaAvatar(agent, sz = 32) {
    const src = (agent && (agent.avatar || PA_AVATARS[agent.id])) || PA_AVATARS['personal-main'];
    return paBotAvatar(sz, src);
  }

  function getActivePaChannel() {
    const list = TW.paChannels || [];
    return list.find((c) => c.id === TW.paActiveChannel) || list[0] || null;
  }

  function findPaAgentById(id) {
    const g = getPaAgents();
    if (id === g.teamSuper.id) return g.teamSuper;
    if (id === 'personal-main') return g.personal[0];
    return g.teamMembers.find((m) => m.id === id) || g.teamSuper;
  }

  function renderPaChannelCenter(ch) {
    if (!ch) return '';
    const memberObjs = (ch.members || []).map(findPaAgentById);
    return `
      <header class="pa-ch-bar">
        <div class="pa-ch-bar-l">
          <span class="pa-ch-ic">${ic(ch.icon || 'doc', 15)}</span>
          <b class="pa-ch-name"># ${esc(ch.name)}</b>
          <span class="pa-ch-routine-pill ${ch.routine?.enabled ? 'on' : ''}" data-act="twPaToggleRoutine" data-v="${esc(ch.id)}" role="button" tabindex="0" title="点击切换 Routine 启停">
            <i class="pa-ch-dot"></i>${esc(ch.routine?.enabled ? ch.routine.title : 'Routine 已暂停')}
          </span>
        </div>
        <div class="pa-ch-bar-r">
          <div class="pa-ch-avs" title="参与该频道的 Agent">
            ${memberObjs.map((a) => `<span title="${esc(a.name)}">${renderPaAvatar(a, 22)}</span>`).join('')}
          </div>
          ${!TW.paSideOpen ? `<button type="button" class="tw-icon-btn" data-act="twPaToggleSide" title="展开频道详情">${twIc('sideR', 15)}</button>` : ''}
        </div>
      </header>

      <div class="pa-stream scroll" id="paStream">
        <div class="pa-stream-inner">
          ${(ch.msgs || []).map((m) => {
            if (m.role === 'system') {
              return `
                ${m.ts ? `<div class="pa-ts">${esc(m.ts)}</div>` : ''}
                <div class="pa-ch-sys">
                  <span>${esc(m.text)}</span>
                  ${m.link ? `<span class="pa-ch-sys-link">${esc(m.link)}</span>` : ''}
                  ${m.refChannel ? (() => { const rc = (TW.paChannels || []).find((x) => x.id === m.refChannel); return `<button type="button" class="pa-ch-sys-ref" data-act="twPaSelectChannel" data-v="${esc(m.refChannel)}">#${esc(rc ? rc.name : m.refChannel)}</button>`; })() : ''}
                </div>`;
            }
            if (m.role === 'user') {
              return `
                ${m.ts ? `<div class="pa-ts">${esc(m.ts)}</div>` : ''}
                <div class="pa-msg me">
                  <div class="pa-bubble">${esc(m.text)}</div>
                </div>`;
            }
            const sender = findPaAgentById(m.agentId || 'team-super');
            return `
              ${m.ts ? `<div class="pa-ts">${esc(m.ts)}</div>` : ''}
              <div class="pa-msg ai pa-ch-msg">
                <button type="button" class="pa-ch-sender-av" data-act="twPaSelectAgent" data-v="${esc(sender.id)}" title="与 ${esc(sender.name)} 对话">
                  ${renderPaAvatar(sender, 26)}
                </button>
                <div class="pa-ch-msg-body">
                  <div class="pa-ch-sender-name">
                    <b>${esc(sender.name)}</b>
                    ${sender.id === 'team-super' ? '<span class="pa-role-badge">Super Agent</span>' : ''}
                  </div>
                  <div class="pa-bubble">${esc(m.text)}</div>
                </div>
              </div>`;
          }).join('')}

          ${ch.suggestions && ch.suggestions.length ? `
            <div class="pa-suggestions">
              ${ch.suggestions.map((s) => `<button type="button" class="pa-sug-btn" data-act="twPaChannelQuick" data-v="${esc(s)}"><span>${esc(s)}</span><i aria-hidden="true">→</i></button>`).join('')}
            </div>` : ''}
        </div>
      </div>

      <div class="pa-composer-wrap">
        <form class="pa-composer" id="paChannelForm">
          <button type="button" class="tw-icon-btn" data-act="toast" data-v="可附加文件或关联其他频道" title="添加附件">${ic('plus', 15)}</button>
          <input id="paChannelInput" autocomplete="off" placeholder="在 #${esc(ch.name)} 中发消息，或直接调整 Routine 计划…">
          <button type="submit" class="pa-send-btn" aria-label="发送">${ic('send', 14)}</button>
        </form>
      </div>`;
  }

  function renderPaCenterWorkspace(isTeam, recentTasks, recentArts, agents) {
    if (TW.paView === 'tasks') {
      const owners = ['团队助理', '产品原型工程师', '开发工程师', '测试工程师'];
      return `<div class="pa-view-pane scroll">
        <div class="pa-view-inner">
          <div class="pa-view-hd">
            <div>
              <h2>${isTeam ? '团队任务看板' : '个人任务看板'}</h2>
              <p>${isTeam ? '由团队助理（Super Agent）统一追踪并协同 Agent 团队推进' : '由个人助理（Personal Agent）持续跟进的个人任务与待办'}</p>
            </div>
            <button type="button" class="tw-pill-btn on" data-act="twPaSelectAgent" data-v="${isTeam ? 'team-super' : 'personal-main'}">返回对话</button>
          </div>
          <div class="pa-kpi-row">
            <div class="pa-kpi-card"><span>进行中</span><b>${recentTasks.filter((t) => t.st === 'run').length}</b></div>
            <div class="pa-kpi-card"><span>待你确认</span><b>${recentTasks.filter((t) => t.st === 'wait').length}</b></div>
            <div class="pa-kpi-card"><span>待验收</span><b>${recentTasks.filter((t) => t.st === 'rev').length}</b></div>
            <div class="pa-kpi-card"><span>${isTeam ? '协作 Agent' : '个人记忆'}</span><b>${isTeam ? 4 : TW.paMemories.length}</b></div>
          </div>
          <div class="pa-view-list">
            ${(DATA.tasks || []).slice(0, 6).map((t, idx) => `
              <button type="button" class="pa-vrow" data-act="task" data-v="${esc(t.id)}">
                <div class="pa-vrow-main">
                  <b>${esc(t.title)}</b>
                  <small>${esc(P(t.proj).label)} · ${esc(t.ts)}</small>
                </div>
                ${isTeam ? `<span class="pa-owner-pill">${esc(owners[idx % owners.length])}</span>` : ''}
                ${chip(t.st)}
              </button>`).join('')}
          </div>
        </div>
      </div>`;
    }

    if (TW.paView === 'artifacts') {
      const authors = ['团队助理', '产品原型工程师', '开发工程师', '测试工程师'];
      return `<div class="pa-view-pane scroll">
        <div class="pa-view-inner">
          <div class="pa-view-hd">
            <div>
              <h2>${isTeam ? '团队产物' : '个人产物'}</h2>
              <p>${isTeam ? '汇总 Super Agent 与各专家 Agent 产出的方案、原型、代码与验收报告' : '集中查阅个人助理沉淀的文档、方案与交付文件'}</p>
            </div>
            <button type="button" class="tw-pill-btn on" data-act="twPaSelectAgent" data-v="${isTeam ? 'team-super' : 'personal-main'}">返回对话</button>
          </div>
          <div class="pa-art-grid">
            ${recentArts.map(({ a, t }, idx) => `
              <button type="button" class="pa-art-card" ${artifactTarget(a, 'twPaOpenArt', t.id + '|' + a.n)}>
                <div class="pa-art-top">
                  <span class="pa-art-ic">${ic(a.t === 'code' ? 'code' : 'doc', 15)}</span>
                  ${isTeam ? `<span class="pa-owner-pill">${esc(authors[idx % authors.length])}</span>` : ''}
                </div>
                <b>${esc(a.n)}</b>
                <small>${esc(t.title)}</small>
              </button>`).join('')}
          </div>
        </div>
      </div>`;
    }

    if (TW.paView === 'flow') {
      return `<div class="pa-view-pane scroll">
        <div class="pa-view-inner">
          <div class="pa-view-hd">
            <div>
              <h2>Agent工作流 · 团队协同编排</h2>
              <p>Super Agent 接收需求并拆解子任务，按研发链路自动调度 Agent 团队接力执行</p>
            </div>
            <button type="button" class="tw-pill-btn on" data-act="twPaRunFlow">试运行协同流</button>
          </div>
          <div class="pa-flow-board">
            <div class="pa-flow-hub">
              <div class="pa-flow-node is-super" data-act="twPaSelectAgent" data-v="team-super" role="button" tabindex="0">
                <div class="pa-flow-node-hd">
                  ${renderPaAvatar(agents.teamSuper, 30)}
                  <div>
                    <b>${esc(agents.teamSuper.name)}</b>
                    <span class="pa-role-badge">Super Agent</span>
                  </div>
                  <span class="pa-flow-st on">统筹调度</span>
                </div>
                <p>理解业务目标 → 拆解阶段任务 → 维护团队共享记忆 → 汇总验收结果</p>
              </div>
            </div>
            <div class="pa-flow-arrow" aria-hidden="true"><span>自动派单与上下文接力</span></div>
            <div class="pa-flow-lanes">
              ${agents.teamMembers.map((m, i) => `
                <div class="pa-flow-node" data-act="twPaSelectAgent" data-v="${esc(m.id)}" role="button" tabindex="0">
                  <div class="pa-flow-node-hd">
                    ${renderPaAvatar(m, 28)}
                    <div>
                      <b>${esc(m.name)}</b>
                      <small>Stage ${i + 1}</small>
                    </div>
                    <span class="pa-flow-st">待命</span>
                  </div>
                  <p>${esc(m.sub)}</p>
                </div>`).join('')}
            </div>
          </div>
        </div>
      </div>`;
    }

    return '';
  }

  window.pPersonalAgent = function pPersonalAgentPage() {
    const isTeam = TW.paScope === 'team';
    const agents = getPaAgents();
    const activeAgent = getActivePaAgent();
    const botName = activeAgent.name;
    const imBound = (typeof localStorage !== 'undefined' && localStorage.getItem('codeagent.welink.botName')) || '';
    const recentTasks = (DATA.tasks || []).slice(0, 4);
    const recentArts = (DATA.tasks || [])
      .flatMap((t) => (t.arts || []).filter((a) => !/文件变更/.test(a.n)).map((a) => ({ a, t })))
      .slice(0, 6);
    const activeMsgs = (TW.paThreads && TW.paThreads[activeAgent.id]) || [];
    const activeMems = isTeam ? TW.paTeamMemories : TW.paMemories;
    const suggestions = activeAgent.suggestions || [];

    return `<div class="pa-shell">
      <aside class="pa-subrail" aria-label="助理导航">
        <div class="pa-scope-seg" role="tablist" aria-label="助理模式切换">
          <button type="button" role="tab" aria-selected="${!isTeam}" class="pa-scope-btn ${!isTeam ? 'on' : ''}" data-act="twPaScope" data-v="personal">个人</button>
          <button type="button" role="tab" aria-selected="${isTeam}" class="pa-scope-btn ${isTeam ? 'on' : ''}" data-act="twPaScope" data-v="team">团队</button>
        </div>

        <nav class="pa-sub-nav" aria-label="快捷入口">
          <button type="button" class="pa-sub-link ${TW.paView === 'tasks' ? 'on' : ''}" data-act="twPaView" data-v="tasks">${ic('nav-tasks', 14)}<span>任务看板</span></button>
          <button type="button" class="pa-sub-link ${TW.paView === 'artifacts' ? 'on' : ''}" data-act="twPaView" data-v="artifacts">${ic('doc', 14)}<span>产物</span></button>
          ${isTeam ? `<button type="button" class="pa-sub-link ${TW.paView === 'flow' ? 'on' : ''}" data-act="twPaView" data-v="flow">${ic('workflow', 14)}<span>Agent工作流</span></button>` : ''}
        </nav>

        <div class="pa-sub-scroll scroll">
          <div class="pa-sub-sec">
            <button type="button" class="pa-sub-sec-hd" data-act="twPaToggleGroup" data-v="pinned" aria-expanded="${TW.paPinnedOpen}">
              <span>置顶</span>
              <span class="pa-sub-chev ${TW.paPinnedOpen ? 'open' : ''}">${ic('chevd', 11)}</span>
            </button>
            ${TW.paPinnedOpen ? (() => {
              const pinned = isTeam ? agents.teamSuper : agents.personal[0];
              const isSel = TW.paView === 'chat' && activeAgent.id === pinned.id;
              return `<button type="button" class="pa-agent-row ${isSel ? 'on' : ''}" data-act="twPaSelectAgent" data-v="${esc(pinned.id)}">
                <span class="pa-agent-av">${renderPaAvatar(pinned, 30)}</span>
                <span class="pa-agent-info">
                  <span class="pa-agent-top">
                    <b>${esc(pinned.name)}</b>
                    <span class="pa-role-badge">${esc(pinned.roleBadge)}</span>
                    <time>${esc(pinned.ts)}</time>
                  </span>
                  <span class="pa-agent-prev">${esc(pinned.preview)}</span>
                </span>
              </button>`;
            })() : ''}
          </div>

          ${isTeam ? `
            <div class="pa-sub-sec">
              <button type="button" class="pa-sub-sec-hd" data-act="twPaToggleGroup" data-v="team" aria-expanded="${TW.paTeamGroupOpen}">
                <span>Agent 团队</span>
                <span class="pa-sub-chev ${TW.paTeamGroupOpen ? 'open' : ''}">${ic('chevd', 11)}</span>
              </button>
              ${TW.paTeamGroupOpen ? `<div class="pa-agent-list">
                ${agents.teamMembers.map((m) => {
                  const isSel = TW.paView === 'chat' && activeAgent.id === m.id;
                  return `<button type="button" class="pa-agent-row ${isSel ? 'on' : ''}" data-act="twPaSelectAgent" data-v="${esc(m.id)}">
                    <span class="pa-agent-av">${renderPaAvatar(m, 30)}</span>
                    <span class="pa-agent-info">
                      <span class="pa-agent-top">
                        <b>${esc(m.name)}</b>
                        <time>${esc(m.ts)}</time>
                      </span>
                      <span class="pa-agent-prev">${esc(m.preview)}</span>
                    </span>
                  </button>`;
                }).join('')}
              </div>` : ''}
            </div>

            <div class="pa-sub-sec">
              <div class="pa-sub-sec-bar">
                <button type="button" class="pa-sub-sec-hd" data-act="twPaToggleGroup" data-v="channels" aria-expanded="${TW.paChannelsOpen}">
                  <span>频道</span>
                  <span class="pa-sub-chev ${TW.paChannelsOpen ? 'open' : ''}">${ic('chevd', 11)}</span>
                </button>
                <button type="button" class="pa-sub-add" data-act="twPaToggleNewChannel" title="新建频道" aria-label="新建频道">${ic('plus', 12)}</button>
              </div>
              ${TW.paNewChannelOpen ? `<form class="pa-ch-new-form" id="paNewChannelForm">
                <input id="paNewChannelInput" autocomplete="off" maxlength="24" placeholder="如 设计评审">
                <button type="submit" class="pa-ch-new-ok">创建</button>
              </form>` : ''}
              ${TW.paChannelsOpen ? `<div class="pa-ch-list">
                ${(TW.paChannels || []).map((ch) => {
                  const isSel = TW.paView === 'channel' && TW.paActiveChannel === ch.id;
                  return `<button type="button" class="pa-ch-row ${isSel ? 'on' : ''}" data-act="twPaSelectChannel" data-v="${esc(ch.id)}">
                    <span class="pa-ch-row-ic">${ic(ch.icon || 'doc', 13)}</span>
                    <span class="pa-ch-row-name">${esc(ch.name)}</span>
                    ${ch.unread ? `<span class="pa-ch-unread">${ch.unread}</span>` : ''}
                  </button>`;
                }).join('')}
              </div>` : ''}
            </div>
          ` : `
            <div class="pa-sub-sec">
              <div class="pa-sub-sec-hd is-static"><span>专属能力</span></div>
              <div class="pa-personal-hint">
                <p>个人模式仅面向你本人服务，记忆与待办完全私密隔离。</p>
                <button type="button" class="pa-switch-hint" data-act="twPaScope" data-v="team">切换到团队协同（Super Agent）→</button>
              </div>
            </div>
          `}
        </div>
      </aside>

      <section class="pa-chat-col">
        ${TW.paView === 'channel' && isTeam ? renderPaChannelCenter(getActivePaChannel()) : TW.paView !== 'chat' ? renderPaCenterWorkspace(isTeam, recentTasks, recentArts, agents) : `
          <header class="pa-top-bar">
            <div style="flex:1"></div>
            <div class="pa-pill-head">
              ${renderPaAvatar(activeAgent, 30)}
              <div class="pa-pill-meta">
                <div class="pa-pill-name">
                  <b>${esc(botName)}</b>
                  ${isTeam && activeAgent.id === 'team-super' ? '<span class="pa-pill-tag">Super Agent</span>' : !isTeam ? '<span class="pa-pill-tag">Personal Agent</span>' : ''}
                </div>
                <span class="pa-pill-sub">${esc(activeAgent.sub)}</span>
              </div>
            </div>
            <div style="flex:1;display:flex;justify-content:flex-end;gap:6px">
              ${activeAgent.id === 'personal-main' || activeAgent.id === 'team-super' ? `<button type="button" class="tw-icon-btn" data-act="twPaToggleRename" title="重命名助手">${twIc('edit', 14)}</button>` : ''}
              ${!TW.paSideOpen ? `<button type="button" class="tw-icon-btn" data-act="twPaToggleSide" title="展开工作台">${twIc('sideR', 15)}</button>` : ''}
            </div>
          </header>

          ${TW.paRenameOpen ? `<form class="pa-rename-bar" id="paRenameForm">
            <span class="t-12 ter">给你的${isTeam ? '团队助理' : '个人助理'}起个名字：</span>
            <input id="paRenameInput" value="${esc(botName)}" maxlength="20" placeholder="输入新名称…">
            <button type="submit" class="tw-pill-btn on">保存</button>
            <button type="button" class="tw-pill-btn" data-act="twPaToggleRename">取消</button>
          </form>` : ''}

          <div class="pa-stream scroll" id="paStream">
            <div class="pa-stream-inner">
              ${activeMsgs.map((m) => `
                ${m.ts ? `<div class="pa-ts">${esc(m.ts)}</div>` : ''}
                ${m.role === 'user' ? `
                  <div class="pa-msg me">
                    <div class="pa-bubble">${esc(m.text)}</div>
                  </div>` : `
                  <div class="pa-msg ai ${m.dispatches ? 'is-stack' : ''}">
                    <div class="pa-bubble">
                      ${m.replyTo ? `<div class="pa-reply-ref">回复：${esc(m.replyTo)}</div>` : ''}
                      <div>${esc(m.text)}</div>
                    </div>
                    ${m.dispatches && m.dispatches.length ? `
                      <div class="pa-dispatch-list">
                        ${m.dispatches.map((d) => `
                          <button type="button" class="pa-dispatch-card" data-act="twPaSelectAgent" data-v="${esc(d.id)}">
                            ${renderPaAvatar({ id: d.id }, 34)}
                            <span class="pa-dispatch-copy">
                              <b>${esc(d.name)}</b>
                              <small>${esc(d.desc)}</small>
                            </span>
                            <span class="pa-dispatch-go">查看 ›</span>
                          </button>`).join('')}
                      </div>` : ''}
                    ${m.summary ? `
                      <div class="pa-bubble pa-summary-bubble">
                        <p class="pa-sum-lead">${esc(m.summary.lead)}</p>
                        <ul class="pa-sum-ul">
                          ${m.summary.bullets.map((b) => `<li><b>${esc(b.title)}：</b>${esc(b.text)}</li>`).join('')}
                        </ul>
                      </div>` : ''}
                  </div>`}`).join('')}

              <div class="pa-suggestions">
                ${suggestions.map((s) => `<button type="button" class="pa-sug-btn" data-act="twPaQuick" data-v="${esc(s)}"><span>${esc(s)}</span><i aria-hidden="true">→</i></button>`).join('')}
              </div>
            </div>
          </div>

          <div class="pa-composer-wrap">
            <form class="pa-composer" id="paChatForm">
              <button type="button" class="tw-icon-btn" data-act="toast" data-v="可附加文件或直接引用任意任务" title="添加附件">${ic('plus', 15)}</button>
              <input id="paChatInput" autocomplete="off" placeholder="${isTeam ? (activeAgent.id === 'team-super' ? '给团队助理派发需求，或 @成员 协同推进…' : `直接跟${botName}交代任务…`) : '想做什么事，直接跟我说…'}">
              <button type="submit" class="pa-send-btn" aria-label="发送">${ic('send', 14)}</button>
            </form>
          </div>
        `}
      </section>

      ${TW.paSideOpen ? (() => {
        const isChannelView = isTeam && TW.paView === 'channel';
        const activeCh = isChannelView ? getActivePaChannel() : null;
        return `<aside class="pa-side-col">
        <div class="pa-side-head">
          <button type="button" class="pa-side-tab ${TW.paSideTab === 'desk' ? 'on' : ''}" data-act="twPaSideTab" data-v="desk">${ic('list', 13)}<span>${isChannelView && activeCh ? `#${esc(activeCh.name)} 详情` : `${esc(botName)}的工作台`}</span></button>
          <button type="button" class="pa-side-tab ${TW.paSideTab === 'memory' ? 'on' : ''}" data-act="twPaSideTab" data-v="memory">${ic('spark', 13)}<span>${isTeam ? '团队记忆' : '记忆'} (${activeMems.length})</span></button>
          <div style="flex:1"></div>
          <button type="button" class="tw-icon-btn" data-act="twPaToggleSide" title="收起右侧面板">${twIc('sideR', 14)}</button>
        </div>

        <div class="pa-side-body scroll">
          ${TW.paSideTab === 'desk' ? (isChannelView && activeCh ? `
            <div class="pa-sec" style="padding-top:16px">
              <div class="pa-ch-info-card">
                <div class="pa-ch-info-hd">
                  <span class="pa-ch-ic">${ic(activeCh.icon || 'doc', 16)}</span>
                  <div>
                    <b># ${esc(activeCh.name)}</b>
                    <small>团队协作频道 · ${(activeCh.members || []).length} 位 Agent</small>
                  </div>
                </div>
                <p>${esc(activeCh.desc)}</p>
              </div>
            </div>

            <div class="pa-sec">
              <div class="pa-sec-head">
                <b>定时 Routine</b>
                <button type="button" class="pa-ch-toggle-btn ${activeCh.routine?.enabled ? 'on' : ''}" data-act="twPaToggleRoutine" data-v="${esc(activeCh.id)}">${activeCh.routine?.enabled ? '运行中' : '已暂停'}</button>
              </div>
              <div class="pa-mem-card">
                <p style="font-weight:500;color:var(--tw-fg)">${esc(activeCh.routine?.title || '未配置定时任务')}</p>
                <p style="margin-top:4px;font-size:11.5px;color:var(--tw-fg-3)">${esc(activeCh.routine?.cap || '可在频道对话中直接让团队助理调整触发频率')}</p>
              </div>
            </div>

            <div class="pa-sec">
              <div class="pa-sec-head">
                <b>参与的 Agent</b>
                <span class="t-11 ter">${(activeCh.members || []).length} 位</span>
              </div>
              <div class="pa-list">
                ${(activeCh.members || []).map((mid) => {
                  const ag = findPaAgentById(mid);
                  return `<button type="button" class="pa-item" data-act="twPaSelectAgent" data-v="${esc(ag.id)}">
                    ${renderPaAvatar(ag, 28)}
                    <span class="pa-item-main">
                      <b>${esc(ag.name)}</b>
                      <small>${esc(ag.sub)}</small>
                    </span>
                    <span class="t-11 ter">对话 ›</span>
                  </button>`;
                }).join('')}
              </div>
            </div>
          ` : `
            <div class="pa-badge-wrap">
              <div class="pa-lanyard" aria-hidden="true"></div>
              <div class="pa-id-card">
                <div class="pa-id-top">
                  <div class="pa-id-avatar-box">${renderPaAvatar(activeAgent, 46)}</div>
                  <div class="pa-id-info">
                    <span class="pa-id-brand">CODEAGENT</span>
                    <div class="pa-id-name"><b>${esc(botName)}</b><i class="pa-id-ver" title="已激活">✓</i></div>
                    <span class="pa-id-no">${esc(activeAgent.no)}</span>
                  </div>
                </div>
                <button type="button" class="pa-id-bind" data-act="page" data-v="im">
                  <span>${ic('link', 12)} ${imBound ? `已绑定 IM · ${esc(imBound)}` : (isTeam ? '绑定团队群聊，在群里 @团队助理' : '绑定 IM，让你更方便地找到我')}</span>
                  <span>›</span>
                </button>
              </div>
            </div>

            <div class="pa-sec">
              <div class="pa-sec-head">
                <b>最近任务</b>
                <span class="t-11 ter">${recentTasks.length} 条</span>
              </div>
              <div class="pa-list">
                ${recentTasks.map((t) => `
                  <button type="button" class="pa-item" data-act="task" data-v="${esc(t.id)}">
                    <span class="pa-item-main">
                      <b>${esc(t.title)}</b>
                      <small>${esc(P(t.proj).label)} · ${esc(t.ts)}</small>
                    </span>
                    ${chip(t.st)}
                  </button>`).join('')}
              </div>
            </div>

            <div class="pa-sec">
              <div class="pa-sec-head">
                <b>工作产物</b>
                <span class="t-11 ter">${Math.min(recentArts.length, 4)} 份</span>
              </div>
              <div class="pa-list">
                ${recentArts.slice(0, 4).map(({ a, t }) => `
                  <button type="button" class="pa-item" ${artifactTarget(a,'twPaOpenArt',t.id+'|'+a.n)}>
                    ${ic(a.t === 'code' ? 'code' : 'doc', 14)}
                    <span class="pa-item-main">
                      <b>${esc(a.n)}</b>
                      <small>${esc(t.title)}</small>
                    </span>
                  </button>`).join('')}
              </div>
            </div>
          `) : `
            <div class="pa-sec pa-memory">
              <div class="pa-sec-head">
                <b>${isTeam ? '团队共享记忆' : '个人长期记忆'}</b>
                <span class="t-11 ter">${isTeam ? '全员与 Agent 团队共享' : '跨会话自动生效'}</span>
              </div>
              <div class="pa-list">
                ${activeMems.map((m) => `
                  <div class="pa-mem-card">
                    <div class="pa-mem-top">
                      <span class="pa-mem-tag">${esc(m.tag)}</span>
                      <button type="button" class="tw-icon-btn" data-act="twPaDelMem" data-v="${esc(m.id)}" title="忘记这条记忆">${ic('x', 11)}</button>
                    </div>
                    <p>${esc(m.text)}</p>
                  </div>`).join('') || '<div class="t-12 ter" style="padding:20px;text-align:center">暂无长期记忆，可在对话中让我记住你的偏好</div>'}
              </div>
            </div>
          `}
        </div>
      </aside>`; })() : ''}
    </div>`;
  };

  /* ---------------------- Right Panel Shell ---------------------- */
  function getTabLabel(id, t) {
    if (id === 'terminal') return 'zsh';
    if (id === 'files' && TW.activeFilePath) {
      return TW.activeFilePath.split('/').pop();
    }
    if (id === 'browser' && TW.brUrl) {
      if (personalWorkbenches.previewId(TW.brUrl)) return TOOL_META.browser[0];
      return TW.brUrl.replace(/^https?:\/\//, '').split('/')[0];
    }
    return TOOL_META[id][0];
  }

  function renderRightArea(t) {
    if (!S.rOpen) {
      return `<button type="button" class="tw-icon-btn tw-panel-open" data-act="twOpenTool" data-v="${TW.activeTool}" aria-expanded="false" title="展开右侧面板" aria-label="展开右侧面板">${twIc('sideR', 15)}</button>
      <aside class="tw-rail" aria-label="任务工具">
        ${TOOL_ORDER.map((id) => `
          <button type="button" class="tw-rail-btn tip" data-act="twOpenTool" data-v="${id}" data-tip="${TOOL_META[id][0]}" aria-label="${TOOL_META[id][0]}">
            ${twIc(TOOL_META[id][1], 16)}
          </button>`).join('')}
      </aside>`;
    }

    const splitter = `<div class="rz" data-rz="domRW" data-target=".dom-r" data-min="380" data-max="920" data-inv="1"></div>`;
    const isEdgePane = TW.activeTool === 'browser' || TW.activeTool === 'files' || TW.activeTool === 'terminal' || TW.activeTool === 'chat' || TW.activeTool === 'diff' || TW.activeTool === 'trace';
    const body =
      TW.activeTool === 'summary' ? renderToolSummary(t)
      : TW.activeTool === 'files' ? renderToolFiles(t)
      : TW.activeTool === 'browser' ? renderToolBrowser()
      : TW.activeTool === 'terminal' ? renderToolTerminal(t)
      : TW.activeTool === 'chat' ? renderToolChat(t)
      : TW.activeTool === 'trace' ? renderTaskObservation(t)
      : renderToolDiff(t);

    return `${splitter}<div class="dom-r" style="flex-basis:${S.domRW}px;width:${S.domRW}px">
      <div class="tw-r-head">
        <div class="tw-r-tabs" role="tablist" aria-label="任务工具面板">
          ${TW.openTools.map((id) => `
            <span class="tw-rtab ${TW.activeTool === id ? 'on' : ''}" role="tab" aria-selected="${TW.activeTool === id}">
              <button type="button" style="display:inline-flex;align-items:center;gap:6px" data-act="twToolTab" data-v="${id}">
                ${twIc(TOOL_META[id][1], 13)}<span>${esc(getTabLabel(id, t))}</span>
              </button>
              <button type="button" class="tw-rtab-x" data-act="twCloseTool" data-v="${id}" aria-label="关闭 ${TOOL_META[id][0]}">${ic('x', 10)}</button>
            </span>`).join('')}
        </div>
        <div class="tw-add-wrap">
          <button type="button" class="tw-add-btn" data-act="twToggleAddMenu" title="添加工具">${twIc('plus', 14)}</button>
          ${TW.addMenuOpen ? `<div class="tw-menu" data-stop>
            ${[...TOOL_ORDER, 'summary'].map((id) => `<button type="button" class="${TW.activeTool === id ? 'on' : ''}" data-act="twOpenTool" data-v="${id}">${twIc(TOOL_META[id][1], 14)}<span>${TOOL_META[id][0]}</span></button>`).join('')}
          </div>` : ''}
        </div>
        <div class="tw-r-actions">
          <button type="button" class="tw-icon-btn" data-act="rfull" title="${S.rFull ? '取消全屏' : '全屏展示'}">${twIc(S.rFull ? 'shrink' : 'expand', 14)}</button>
          <button type="button" class="tw-icon-btn" data-act="twCollapseR" aria-expanded="true" title="收起右侧面板" aria-label="收起右侧面板">${twIc('sideR', 15)}</button>
        </div>
      </div>

      ${isEdgePane ? body : `<div class="rpane scroll" style="padding:0">${body}</div>`}
    </div>`;
  }

  /* ---------------------- Override global pTask() ---------------------- */
  window.pTask = function pTaskUnified() {
    const t = T(S.taskId);
    ensureTaskSync(t);
    const amount = Number.isFinite(t.creditsUsed) ? t.creditsUsed.toLocaleString('zh-CN') : '—';
    const creditLabel = amount === '—' ? '暂无当前任务的积分记录' : `当前任务已使用 ${amount} 积分`;

    return `<div class="three two tw-unified ${S.rFull ? 'rfull' : ''}">
      <div class="dom-c">
        <div class="dom-c-h session-header">
          ${t.launchConfig?.parallelStepId && !T(t.launchConfig.parentTaskId)?.deleted
            ? `<button class="task-back" data-act="taskParent" data-v="${t.id}">${ic('back',14)}主任务</button>`
            : t.workbenchId?`<button class="task-back" data-act="page" data-v="workbenches">${ic('nav-home',14)}我的工作台</button>`:`<button class="task-back" data-act="workspace" data-v="${esc(t.proj)}">${workspaceGlyph(P(t.proj),14,'folder')}${esc(P(t.proj).label)}</button>`}
          <span class="tw-crumb-sep" aria-hidden="true"></span>
          <h1 class="t-h16" style="margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.title)}</h1>
          ${taskMoreButton(t,'detail')}
          <span class="tw-task-credits" role="img" aria-label="${creditLabel}" title="${creditLabel}">${ic('spark',14)}<b>${amount}</b></span>
        </div>

        ${t.workflow ? renderWorkflowHeader(t) : ''}

        <div class="tw-stream-stage">
          <div class="stream scroll tw-stream">${renderUnifiedStream(t)}</div>
          <div class="tw-composer-dock">
            <button type="button" class="tw-scroll-bottom" data-tw-scroll-bottom aria-label="回到底部" title="回到底部">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3.2v9.4"/><path d="M4.2 8.8 8 12.6l3.8-3.8"/></svg>
            </button>
            <div class="tw-composer-wrap" data-task-composer></div>
          </div>
        </div>
      </div>

      ${renderRightArea(t)}
    </div>`;
  };

  /* ---------------------- Action Dispatcher ---------------------- */
  window.taskWorkspaceAction = function taskWorkspaceAction(act, v) {
    const t = T(S.taskId);
    switch (act) {
      case 'twWorkbenchBrowser':
        openTool('browser');
        if (TW.brUrl!==personalWorkbenches.previewUrl(v)) {taskWorkspaceAction('twBrGo',personalWorkbenches.previewUrl(v));return;}
        break;
      case 'twOpenTool':
        openTool(v);
        break;
      case 'twToolTab':
        openTool(v);
        break;
      case 'twCloseTool':
        TW.openTools = TW.openTools.filter((x) => x !== v);
        if (!TW.openTools.length) {
          S.rOpen = false;
          S.rFull = false;
          TW.addMenuOpen = false;
          restoreRailIfSaved();
        } else if (TW.activeTool === v) {
          TW.activeTool = TW.openTools[TW.openTools.length - 1];
          if (TW.activeTool === 'summary') restoreRailIfSaved();
        }
        break;
      case 'twToggleFolder':
        TW.fileFoldersClosed[v] = !TW.fileFoldersClosed[v];
        break;
      case 'twSendSideChat': {
        const q = document.getElementById('twSideChatInput')?.value.trim();
        if (!q) { toast('请输入侧边提问内容'); return; }
        TW.sideChats[t.id] ||= [];
        TW.sideChats[t.id].push({ role: 'user', ts: '刚刚', text: q });
        const reply = q.includes('风险')
          ? `基于当前任务「${t.title}」，建议重点检查：1) 首屏空态或异步返回为空时的兜底；2) 旧接口字段兼容性；3) 变更文件的回归测试覆盖率。`
          : q.includes('测试')
          ? `建议补充 3 类单测：正常数据流、空值/undefined 边界、并发或重试场景。需要的话可以在左侧主对话中直接让我补写。`
          : `已结合当前上下文分析「${q}」：当前改动集中在 ${getWorkspaceFiles(t).slice(0, 2).map((f) => f.path).join('、')}，逻辑保持向后兼容且未引入额外依赖。`;
        TW.sideChats[t.id].push({ role: 'ai', ts: '刚刚', text: reply });
        render();
        const list = document.querySelector('.tw-chat-list');
        if (list) list.scrollTop = list.scrollHeight;
        return;
      }
      case 'twClearSideChat':
        TW.sideChats[t.id] = [];
        break;
      case 'twObsTab':
        if (!observationTabs.includes(v)) return;
        TW.obsTab = v;
        render();
        document.getElementById('obs-' + v)?.focus({preventScroll:true});
        return;
      case 'twObsFile': {
        const task = S.page === 'obs' ? T(TW.obsTaskId) : t;
        const step = getTraceSteps(task).find(s=>s.id===v);
        if (!step) return;
        if (S.page === 'obs') {
          S.taskId = task.id;
          S.page = 'task';
          TW.obsTaskId = null;
          ensureTaskSync(task);
          TW.obsTab = 'File';
          openTool('trace');
        }
        TW.fileQuery = '';
        openFileInTool(task, JSON.parse(step.args).file_path);
        break;
      }
      case 'twObsAgentDetail': {
        const top = document.querySelector('.tw-obs-summary')?.scrollTop || 0;
        TW.obsAgentDetail = TW.obsAgentDetail===v ? null : v;
        render();
        const summary = document.querySelector('.tw-obs-summary');
        if (summary) summary.scrollTop = top;
        summary?.querySelector('tr.expanded')?.scrollIntoView({block:'nearest'});
        return;
      }
      case 'twObsAgentTrace':
        clearTraceFilters();
        TW.obsTab = 'Trace';
        TW.traceAgent = v;
        break;
      case 'twTraceReset':
        clearTraceFilters();
        break;
      case 'twObsStep':
        TW.obsTab = 'Trace';
        clearTraceFilters();
        TW.traceSelectedId = v;
        TW.traceInspOpen = true;
        TW.traceInspTab = 'preview';
        render();
        document.querySelector('.tw-tr-row.on')?.scrollIntoView({block:'nearest'});
        return;
      case 'twTraceMode':
        TW.traceMode = v;
        break;
      case 'twTraceClearRange':
        TW.traceRange = null;
        render();
        document.querySelector('.tw-tr-row.on')?.scrollIntoView({block:'nearest'});
        return;
      case 'twTracePoint':
      case 'twTraceSelect':
        if (act==='twTracePoint') TW.traceRange = null;
        TW.traceSelectedId = v;
        TW.traceInspOpen = true;
        render();
        document.querySelector('.tw-tr-row.on')?.scrollIntoView({block:'nearest'});
        return;
      case 'twTraceInspTab':
        TW.traceInspTab = v;
        break;
      case 'twTraceCloseInsp':
        TW.traceInspOpen = false;
        break;
      case 'twTraceExport':
        copyText(JSON.stringify(getTraceSteps(S.page === 'obs' ? T(TW.obsTaskId) : t), null, 2), '已复制 Session 轨迹日志 JSON');
        break;
      case 'twObsRange':
        TW.obsRange = v;
        break;
      case 'twObsWsMenu':
        TW.obsWsMenu = !TW.obsWsMenu;
        break;
      case 'twObsWs':
        TW.obsWs = v;
        TW.obsWsMenu = false;
        break;
      case 'twObsDrill':
        TW.obsTaskId = v;
        resetObservation();
        break;
      case 'twObsBack':
        TW.obsTaskId = null;
        break;
      case 'twObsOpenTask':
        S.taskId = v;
        S.page = 'task';
        TW.obsTaskId = null;
        ensureTaskSync(T(v));
        openTool('trace');
        break;
      case 'twSitesTab':
        TW.sitesTab = v;
        break;
      case 'twSitesView':
        TW.sitesView = v;
        break;
      case 'twSitesCreateMenu':
        TW.sitesCreateMenu = !TW.sitesCreateMenu;
        break;
      case 'twSitesCreate':
        TW.sitesCreateMenu = false;
        S.goal = v;
        S.page = 'new';
        break;
      case 'twSitesPreview':
        TW.sitesPreviewId = v;
        break;
      case 'twSitesClosePreview':
        TW.sitesPreviewId = null;
        break;
      case 'twSitesCopyUrl':
        copyText(v, `已复制站点链接：${v}`);
        break;
      case 'twSitesOpenTask':
        TW.sitesPreviewId = null;
        S.taskId = v;
        S.page = 'task';
        break;
      case 'twPaScope':
        TW.paScope = v === 'personal' ? 'personal' : 'team';
        TW.paView = 'chat';
        TW.paActiveAgent = TW.paScope === 'team' ? 'team-super' : 'personal-main';
        TW.paRenameOpen = false;
        break;
      case 'twPaView':
        TW.paView = v || 'chat';
        TW.paRenameOpen = false;
        break;
      case 'twPaSelectAgent':
        TW.paActiveAgent = v || (TW.paScope === 'team' ? 'team-super' : 'personal-main');
        TW.paView = 'chat';
        TW.paRenameOpen = false;
        break;
      case 'twPaToggleGroup':
        if (v === 'pinned') TW.paPinnedOpen = !TW.paPinnedOpen;
        else if (v === 'team') TW.paTeamGroupOpen = !TW.paTeamGroupOpen;
        else if (v === 'channels') TW.paChannelsOpen = !TW.paChannelsOpen;
        break;
      case 'twPaSelectChannel': {
        TW.paScope = 'team';
        TW.paView = 'channel';
        TW.paActiveChannel = v;
        TW.paRenameOpen = false;
        const ch = (TW.paChannels || []).find((c) => c.id === v);
        if (ch) ch.unread = 0;
        break;
      }
      case 'twPaToggleNewChannel':
        TW.paChannelsOpen = true;
        TW.paNewChannelOpen = !TW.paNewChannelOpen;
        break;
      case 'twPaToggleRoutine': {
        const ch = (TW.paChannels || []).find((c) => c.id === v);
        if (ch && ch.routine) {
          ch.routine.enabled = !ch.routine.enabled;
          ch.msgs.push({
            role: 'system',
            ts: '刚刚',
            text: ch.routine.enabled ? '团队助理 已恢复该频道的 Routine：' : '团队助理 已暂停该频道的 Routine：',
            link: `「${ch.routine.title}」`,
          });
          toast(ch.routine.enabled ? `已启用 #${ch.name} 定时 Routine` : `已暂停 #${ch.name} 定时 Routine`);
        }
        break;
      }
      case 'twPaChannelQuick':
      case 'twPaChannelSend': {
        const ch = getActivePaChannel();
        if (!ch) return;
        const inp = document.getElementById('paChannelInput');
        const q = act === 'twPaChannelQuick' ? String(v || '').trim() : (inp ? inp.value.trim() : '');
        if (!q) return;
        ch.msgs.push({ role: 'user', ts: '', text: q });
        const refMatch = q.match(/#([^\s，。！？,!?]+)/);
        if (/Routine|改成|每周|每天|定时|暂停/.test(q)) {
          if (/暂停/.test(q)) {
            ch.routine.enabled = false;
            ch.msgs.push({ role: 'system', ts: '刚刚', text: '团队助理 已暂停该频道的 Routine：', link: `「${ch.routine.title}」` });
            ch.msgs.push({ role: 'ai', agentId: 'team-super', ts: '', text: `已为你暂停 #${ch.name} 的定时推送，需要恢复时随时告诉我或点击顶部状态栏重新开启。` });
          } else {
            const nextTitle = q.replace(/^.*?改成/, '').replace(/推送$/, '').trim() || '每周二 / 周五 10:00 自动推送';
            ch.routine.title = nextTitle;
            ch.routine.enabled = true;
            ch.msgs.push({ role: 'system', ts: '刚刚', text: '团队助理 更新了该频道的 Routine：', link: `「${nextTitle}」` });
            ch.msgs.push({ role: 'ai', agentId: 'team-super', ts: '', text: `已生效！#${ch.name} 将按「${nextTitle}」运行，每次保持精简检索，无高价值变化时保持静默。` });
          }
        } else if (refMatch) {
          const targetId = refMatch[1];
          const targetCh = (TW.paChannels || []).find((c) => c.id === targetId || c.name === targetId);
          if (targetCh) {
            targetCh.msgs.push({ role: 'system', ts: '刚刚', text: '团队助理 收到来自其他频道的关联消息：', refChannel: ch.id });
            targetCh.msgs.push({ role: 'ai', agentId: 'team-super', ts: '', text: `已从 #${ch.name} 同步最新结论：「${q}」，相关 Agent 已收到上下文更新。` });
            targetCh.unread = (targetCh.unread || 0) + 1;
            ch.msgs.push({ role: 'system', ts: '刚刚', text: '团队助理 已将消息同步至频道：', refChannel: targetCh.id });
            ch.msgs.push({ role: 'ai', agentId: 'team-super', ts: '', text: `已同步到 #${targetCh.name}，点击上方频道标签可直接跳转查看。` });
          } else {
            ch.msgs.push({ role: 'ai', agentId: 'team-super', ts: '', text: `收到「${q}」，已在 #${ch.name} 内记录并通知参与该频道的 Agent 团队成员。` });
          }
        } else {
          const responder = (ch.members && ch.members[1]) || 'team-super';
          ch.msgs.push({ role: 'ai', agentId: responder, ts: '', text: `收到「${q}」。我已在 #${ch.name} 频道内结合当前上下文整理完毕，并同步给团队助理沉淀到团队记忆。` });
        }
        render();
        const st = document.getElementById('paStream');
        if (st) st.scrollTop = st.scrollHeight;
        return;
      }
      case 'twPaRunFlow': {
        TW.paScope = 'team';
        TW.paView = 'chat';
        TW.paActiveAgent = 'team-super';
        const flowPrompt = '启动 Agent Flow：把「个人/团队助理升级」按原型 → 开发 → 测试协同推进';
        TW.paThreads['team-super'].push(
          { role: 'user', ts: '刚刚', text: flowPrompt },
          {
            role: 'ai',
            ts: '',
            replyTo: flowPrompt,
            text: '收到，已启动团队协同流（Super Agent → Agent Team），为你派发给以下成员接力执行：',
            dispatches: [
              { id: 'team-proto', name: '产品原型工程师', desc: '输出三栏信息架构与切换交互稿', icon: 'grid' },
              { id: 'team-dev', name: '开发工程师', desc: '原型就绪后自动落地组件与主题适配', icon: 'code' },
              { id: 'team-qa', name: '测试工程师', desc: '执行多主题回归验收并输出报告', icon: 'check' },
            ],
            summary: {
              lead: '协同任务已派发完成，各角色职责与接力顺序如下：',
              bullets: [
                { title: '产品原型工程师', text: '梳理个人 / 团队双模式信息架构并定义验收标准。' },
                { title: '开发工程师', text: '按确认原型实现三栏组件与深浅色主题适配。' },
                { title: '测试工程师', text: '设计回归用例并核查多主题视觉与交互状态。' },
              ],
            },
          }
        );
        TW.paThreads['team-proto'].push({ role: 'ai', ts: '刚刚', text: '【来自团队助理派单】已收到「个人/团队助理升级」原型任务，正在梳理「个人 Personal Agent / 团队 Super Agent & Agent Team」双模式交互稿。' });
        TW.paThreads['team-dev'].push({ role: 'ai', ts: '刚刚', text: '【协同排队中】已订阅产品原型工程师的交付事件，原型确认后即刻接入 `assets/task-workspace.js` 开发。' });
        TW.paThreads['team-qa'].push({ role: 'ai', ts: '刚刚', text: '【协同排队中】已预生成 8 条回归用例，覆盖个人/团队切换、Super Agent 派单与浅/深色主题视觉核查。' });
        render();
        const st = document.getElementById('paStream');
        if (st) st.scrollTop = st.scrollHeight;
        toast('已触发 Agent Flow 协同流转');
        return;
      }
      case 'twPaToggleSide':
        TW.paSideOpen = !TW.paSideOpen;
        break;
      case 'twPaSideTab':
        TW.paSideTab = v;
        break;
      case 'twPaToggleRename':
        TW.paRenameOpen = !TW.paRenameOpen;
        break;
      case 'twPaDelMem':
        if (TW.paScope === 'team') TW.paTeamMemories = TW.paTeamMemories.filter((m) => m.id !== v);
        else TW.paMemories = TW.paMemories.filter((m) => m.id !== v);
        toast('已移除该条记忆');
        break;
      case 'twWsOpenObs':
        TW.obsWs = v || 'all';
        TW.obsTaskId = null;
        S.page = 'obs';
        break;
      case 'twWsDispatch':
        S.goal = v;
        S.page = 'new';
        toast('已将研发事项带入新建任务');
        break;
      case 'twWsTaskFilter':
        TW.wsTaskFilter = v;
        break;
      case 'twWsArtFilter':
        TW.wsArtFilter = v;
        break;
      case 'twWsTaskTrace':
        S.taskId = v;
        S.page = 'task';
        openTool('trace');
        break;
      case 'twWsSaveRules': {
        const el = document.getElementById('twWsRulesInput');
        if (el) TW.wsRules[S.workspaceId] = el.value;
        toast('空间指令 AGENTS.md 已保存');
        break;
      }
      case 'twWsToggleSkill': {
        const map = getWsSkills(S.workspaceId);
        map[v] = !map[v];
        toast(map[v] ? '已在该工作空间启用技能' : '已停用该技能');
        break;
      }
      case 'twPaOpenArt': {
        const [tid, artName] = String(v || '').split('|');
        if (tid) {
          S.taskId = tid;
          S.page = 'task';
          openFileInTool(T(tid), artName);
        }
        break;
      }
      case 'twPaQuick':
      case 'twPaSend': {
        const inp = document.getElementById('paChatInput');
        const q = act === 'twPaQuick' ? String(v || '').trim() : (inp ? inp.value.trim() : '');
        if (!q) return;
        const activeAgent = getActivePaAgent();
        const isTeam = TW.paScope === 'team';
        TW.paThreads[activeAgent.id] ||= [];
        TW.paThreads[activeAgent.id].push({ role: 'user', ts: '', text: q });
        let reply = '';
        if (/待确认|任务/.test(q)) {
          const waits = (DATA.tasks || []).filter((x) => x.st === 'wait');
          reply = waits.length
            ? `目前共有 ${waits.length} 条任务在等你拍板：${waits.map((x, i) => `${i + 1}) 「${x.title}」`).join('；')}。你可以直接点击右侧「最近任务」跳转确认，或者告诉我你的倾向，我${isTeam ? '协调对应 Agent ' : ''}帮你推进。`
            : '当前没有阻塞待确认的任务，所有工作空间运行正常。';
        } else if (/SpecX|卡点/.test(q)) {
          reply = '「SpecX: 从讨论到可确认的研发输入 · SpecX 交付」目前完成了 Stage 1 的 1.1 读取讨论和 1.2 生成 Spec 草稿，停在 1.3 等待 Owner 确认范围与灰度比例。确认后会自动流转到 Stage 2 开发与验证。';
        } else if (/记住|偏好|记忆|团队规范/.test(q)) {
          const memText = q.replace(/^.*?(记住|偏好|记忆|团队规范)[：:]?\s*/, '').trim() || q;
          const memList = isTeam ? TW.paTeamMemories : TW.paMemories;
          memList.unshift({ id: `m-${Date.now()}`, tag: isTeam ? '团队规范' : '偏好', text: memText });
          TW.paSideOpen = true;
          TW.paSideTab = 'memory';
          reply = `好嘞，已经记入${isTeam ? '团队共享记忆' : '个人长期记忆'}：「${memText}」。后续在所有${isTeam ? '团队协作与 Agent 派单' : '个人工作空间与会话'}中都会自动生效。`;
        } else if (isTeam && activeAgent.id === 'team-super' && /拆|派|协同|原型|开发|测试/.test(q)) {
          TW.paThreads['team-proto'].push({ role: 'ai', ts: '刚刚', text: `【团队助理派单】已承接「${q}」的原型拆解部分，正在整理核心页面交互稿。` });
          TW.paThreads['team-dev'].push({ role: 'ai', ts: '刚刚', text: `【团队助理派单】已收到「${q}」开发上下文，待原型确认后即刻提交 PR。` });
          TW.paThreads['team-qa'].push({ role: 'ai', ts: '刚刚', text: `【团队助理派单】已同步「${q}」验收标准，正在编写边界测试用例。` });
          TW.paThreads[activeAgent.id].push({
            role: 'ai',
            ts: '',
            replyTo: q,
            text: '收到，作为 Super Agent，我已将该需求拆解并派发给 Agent 团队协同推进：',
            dispatches: [
              { id: 'team-proto', name: '产品原型工程师', desc: '梳理交互方案与信息架构', icon: 'grid' },
              { id: 'team-dev', name: '开发工程师', desc: '按方案落地代码与单测', icon: 'code' },
              { id: 'team-qa', name: '测试工程师', desc: '准备回归用例并跟进验收', icon: 'check' },
            ],
            summary: {
              lead: '已完成任务派发，点击上方任意卡片可直接进入对应 Agent 会话查看进度：',
              bullets: [
                { title: '产品原型工程师', text: '输出原型与交互说明，明确范围与验收标准。' },
                { title: '开发工程师', text: '按确认方案实现代码变更并补齐单测。' },
                { title: '测试工程师', text: '执行边界用例验证并把控发布质量。' },
              ],
            },
          });
          render();
          const st = document.getElementById('paStream');
          if (st) st.scrollTop = st.scrollHeight;
          return;
        } else if (activeAgent.id === 'team-proto') {
          reply = `收到「${q}」。我已从信息架构与交互路径两个维度整理出草稿方案，并同步挂载到「产物空间」。确认方向后我可以直接流转给开发工程师。`;
        } else if (activeAgent.id === 'team-dev') {
          reply = `收到「${q}」。我已在对应代码仓库完成影响面扫描，准备按模块拆分提交并附带单测回归，完成后会自动通知测试工程师验收。`;
        } else if (activeAgent.id === 'team-qa') {
          reply = `收到「${q}」。我已补充核心功能、异常边界与多主题视觉回归用例，稍后会把验收证据报告同步到团队助理工作台。`;
        } else {
          reply = `收到「${q}」。我已为你整理好执行思路，如果需要我可以立刻在对应工作空间开启独立任务执行，并把进度同步到右侧工作台和 IM 助手。`;
        }
        TW.paThreads[activeAgent.id].push({ role: 'ai', ts: '', text: reply });
        render();
        const st = document.getElementById('paStream');
        if (st) st.scrollTop = st.scrollHeight;
        return;
      }
      case 'twToggleAddMenu':
        TW.addMenuOpen = !TW.addMenuOpen;
        break;
      case 'twCollapseR':
        S.rOpen = false;
        S.rFull = false;
        TW.addMenuOpen = false;
        restoreRailIfSaved();
        break;
      case 'twNextRecShuffle': {
        const tid = String(v || t?.id || '');
        TW.nextRecPage ||= {};
        TW.nextRecPage[tid] = ((TW.nextRecPage[tid] || 0) + 1);
        break;
      }
      case 'twLaunchRec': {
        const [tid, idxStr] = String(v || '').split('|');
        const srcTask = T(tid) || t;
        const idx = Number(idxStr) || 0;
        const recs = (Array.isArray(srcTask?.nextRecs) && srcTask.nextRecs.length) ? srcTask.nextRecs : [
          { kind: 'skill', skill: '编写计划', label: `使用 /编写计划 技能，拆解「${(srcTask?.title || '').slice(0, 14)}」后续迭代`, prompt: `使用 /编写计划 技能，基于「${srcTask?.title || ''}」的交付结果拆解下一步迭代计划` },
          { kind: 'expert', expert: '编码规范与静态告警修复专家', label: '@编码规范与静态告警修复专家 复核本次代码变更', prompt: `@编码规范与静态告警修复专家 复核「${srcTask?.title || ''}」涉及的全部代码变更与边界条件` },
          { kind: 'prompt', label: '生成本次任务的变更说明与验收清单', prompt: `请基于「${srcTask?.title || ''}」的改动输出一份简洁的发布变更说明与回归验收清单` },
          { kind: 'skill', skill: '代码库结构分析', label: `使用 /代码库结构分析 技能，检查「${(srcTask?.title || '').slice(0, 12)}」上下游依赖`, prompt: `使用 /代码库结构分析 技能，分析「${srcTask?.title || ''}」改动对上下游模块的影响面` },
          { kind: 'expert', expert: '前端性能优化专家', label: '@前端性能优化专家 评估本次改动的渲染与内存开销', prompt: `@前端性能优化专家 评估「${srcTask?.title || ''}」本次代码变更的性能表现并提出优化建议` },
          { kind: 'prompt', label: '把本次交付要点整理成一页周报摘要', prompt: `请将「${srcTask?.title || ''}」的核心产出、关键指标与下一步计划整理成 3 条要点周报摘要` },
        ];
        const rec = recs[idx] || recs[0];
        if (rec && window.codeagentBridge?.action) {
          const ws = P(srcTask?.proj || 'codeagent-desktop');
          window.codeagentBridge.action('launchCreate', JSON.stringify({
            prompt: rec.prompt || rec.label,
            workspaceId: ws.n,
            workspace: ws.label,
            source: 'local',
            type: 'code',
            target: '本地',
            skills: rec.skill ? [rec.skill] : [],
            expertName: rec.expert || '',
            stack: 'GLM-5 · Agent',
          }));
          toast(`已注入提示词并开启新会话`);
        }
        return;
      }
      case 'twRetryTask':
        t.st = 'run';
        TW.demoAdvanced[t.id] = false;
        toast('已重新发起任务运行');
        break;
      case 'twSendComposer':
      case 'twSendFollowup': {
        const config=act==='twSendComposer'?JSON.parse(v):null;
        const q = (config?config.prompt:v).trim();
        if (!q) { toast('请输入补充要求或追问内容'); return; }
        S.messageDraft='';
        if (config) t.followupConfig=config;
        if (t.workbenchId) {personalWorkbenches.revise(t,q,config);return;}
        if (!TW.followups[t.id]) TW.followups[t.id] = [];
        const item = {
          q, config,
          pending: true,
          tool: t.kind === 'code' ? '更新代码与自检' : '补充分析与产物修订',
          reply: `已收到你的补充要求「${q}」。我已同步更新当前任务上下文与右侧产物预览，你可以直接在右侧「文件」或「变更」面板中核对最新结果。`,
        };
        TW.followups[t.id].push(item);
        render();
        setTimeout(() => {
          item.pending = false;
          render();
          const st = document.querySelector('.tw-stream');
          if (st) st.scrollTop = st.scrollHeight;
        }, 650);
        return;
      }
      case 'twArtifactShare':
      case 'twArtifactEdit': {
        const file = getWorkspaceFiles(t).find(item => item.path === v);
        if (file) artifactDialog(t, file, act === 'twArtifactEdit');
        return;
      }
      case 'twArtifactFolder':
        TW.fileTreeOpen = true;
        TW.fileReviewOpen = false;
        TW.fileQuery = '';
        delete TW.fileFoldersClosed[v.slice(0, v.lastIndexOf('/'))];
        openFileInTool(t, v);
        break;
      case 'twOpenFile':
        openFileInTool(t, v);
        break;
      case 'twFilePreview':
        TW.filePreviewMode = v === 'preview';
        render();
        document.getElementById('tw-mode-' + v)?.focus();
        return;
      case 'twFileTree':
        TW.fileTreeOpen = !TW.fileTreeOpen;
        if (TW.fileTreeOpen) TW.fileReviewOpen = false;
        break;
      case 'twReviewers':
        TW.reviewersOpen = !TW.reviewersOpen;
        break;
      case 'twAddCmt': {
        const input = document.getElementById('twCmtInput');
        const text = input ? input.value.trim() : '';
        if (!text) return;
        const key = `${t.id}:${TW.activeFilePath}`;
        if (!TW.comments[key]) {
          TW.comments[key] = [{ who: '林知夏', time: '5 分钟前', text: '建议核对边界空态与兼容性注释。' }];
        }
        TW.comments[key].push({ who: 'Vinnie', time: '刚刚', line: TW.selectedLine, text });
        TW.selectedLine = null;
        toast('已添加批注意见');
        break;
      }
      case 'twSelectLine':
        TW.selectedLine = Number(v) || 1;
        TW.fileReviewOpen = true;
        TW.fileTreeOpen = false;
        break;
      case 'twClearLine':
        TW.selectedLine = null;
        break;
      case 'twCopyFile':
      case 'twDownloadFile': {
        const files = getWorkspaceFiles(t);
        const cur = files.find((f) => f.path === TW.activeFilePath) || files[0];
        if (act === 'twCopyFile') {
          copyText(cur.content, '已复制文件内容');
        } else {
          const url = URL.createObjectURL(new Blob([cur.content], { type: 'application/octet-stream' }));
          const link = document.createElement('a');
          link.href = url;
          link.download = cur.name;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        return;
      }
      case 'twBrCss':
      case 'twBrPick': {
        document.querySelector('#twBrMore:popover-open')?.hidePopover();
        const frame = document.querySelector('.tw-br-frame');
        const doc = frame?.contentDocument;
        if (!doc?.body) { toast('此网页受跨域限制，请在外部浏览器中检查元素'); return; }
        if (doc._twPicker) doc.removeEventListener('click', doc._twPicker, true);
        doc._twPicker = (event) => {
          event.preventDefault();
          event.stopImmediatePropagation();
          const element = event.target;
          const style = frame.contentWindow.getComputedStyle(element);
          const label = element.tagName.toLowerCase() + (element.id ? '#' + element.id : '');
          toast(act === 'twBrCss' ? label + ' · ' + style.display + ' · ' + style.fontSize + ' · ' + style.color : '已选择 ' + label);
        };
        doc.addEventListener('click', doc._twPicker, { capture:true, once:true });
        toast('点击预览中的元素'); return;
      }
      case 'twBrShare':
        copyText(TW.brUrl, '已复制网页链接');
        document.querySelector('#twBrMore:popover-open')?.hidePopover();
        return;
      case 'twBrExternal':
        window.open(TW.brUrl, '_blank', 'noopener,noreferrer');
        return;
      case 'twBrDevTools':
        document.querySelector('#twBrMore:popover-open')?.hidePopover();
        toast('请使用 ' + (/Mac/.test(navigator.platform) ? '⌥⌘I' : 'Ctrl+Shift+I') + ' 打开宿主浏览器开发者工具');
        return;
      case 'twBrZoom': {
        TW.brZoom = Number(v) ? Math.max(50, Math.min(200, TW.brZoom + Number(v))) : 100;
        const pane = document.querySelector('.tw-browser-pane');
        pane.style.setProperty('--br-scale', TW.brZoom / 100);
        pane.querySelector('[popovertarget="twBrScale"]').setAttribute('aria-label', `浏览器缩放（${TW.brZoom}%）`);
        const bar = pane.querySelector('#twBrScale');
        bar.querySelector('[data-v="0"]').textContent = TW.brZoom + '%';
        bar.querySelector('[data-v="-10"]').disabled = TW.brZoom <= 50;
        bar.querySelector('[data-v="10"]').disabled = TW.brZoom >= 200;
        return;
      }
      case 'twBrMobile':
        TW.brMobile = !TW.brMobile;
        break;
      case 'twTermRun': {
        const logs = getTermLogs(t);
        const cmd = String(v || '').trim();
        if (!cmd) break;
        if (cmd === 'clear') { TW.termLogs[t.id] = []; break; }
        logs.push(`$ ${cmd}`);
        if (cmd.includes('test')) logs.push('✓ 14 passed (14), 0 failed · 284ms');
        else if (cmd.includes('status')) logs.push(' M src/task/list.ts', ' M src/task/resource.ts');
        else if (cmd.includes('ls')) logs.push('docs/  src/  tests/  package.json');
        else logs.push(`✓ 已完成执行：${cmd}`);
        break;
      }
      case 'twUndoRound':
      case 'twRestoreRound':
        if (!t || v !== t.id) return;
        if (act === 'twUndoRound') localStorage.setItem(undoKey(t), '1');
        else localStorage.removeItem(undoKey(t));
        break;
      case 'twDiffTree':
        TW.diffTreeOpen = !TW.diffTreeOpen;
        break;
      case 'twDiffHunk':
        TW.diffHunkOpen[v] = !TW.diffHunkOpen[v];
        break;
      case 'twDiffCopyPatch': {
        const patch = getDiffFiles(t).map((f) => `--- a/${f.path}\n+++ b/${f.path}\n` + f.lines.map((l) => l[2]).join('\n')).join('\n\n');
        copyText(patch, '已复制全部变更补丁');
        break;
      }
      case 'twToggleSummary': {
        const key = t.id + '/' + v;
        if (collapsedSummarySections.has(key)) collapsedSummarySections.delete(key);
        else collapsedSummarySections.add(key);
        document.querySelector(`.tw-summary-toggle[data-v="${v}"]`).setAttribute('aria-expanded', String(!collapsedSummarySections.has(key)));
        return true;
      }
      case 'twCompressCtx':
        TW.ctxCompressed[t.id] = true;
        toast('已演示上下文压缩，规则与文件保持不变');
        break;
      case 'twCtxTab':
        TW.ctxSubTab = v;
        break;
      case 'twDecide':
        DATA.rt.decided[t.id] = Number(v) || 0;
        t.st = 'verify';
        if (t.workflow) {
          const allWf = getWfAllSteps(t);
          const waitStep = allWf.find((s) => s.st === 'wait');
          if (waitStep) {
            waitStep.st = 'done';
            waitStep.summary = t.intervene?.lead || '已确认';
            const nextStep = allWf.find((s) => s.st === 'pend');
            if (nextStep) {
              nextStep.st = 'run';
              nextStep.summary = nextStep.prompt;
              t.st = 'run';
              t.now = '正在执行 '+nextStep.label;
              TW.wfStep[t.id] = nextStep.id;
              TW.traceWfStep[t.id] = nextStep.id;
            }
          }
        }
        toast('已记录你的决定，任务继续推进并汇总产物');
        break;
      case 'twToggleWorkflow':
        if (!TW.foldedWorkflows.delete(t.id)) TW.foldedWorkflows.add(t.id);
        render();
        document.querySelector('.tw-wf-toggle')?.focus({preventScroll:true});
        return;
      case 'twWfSelectStep':
        TW.foldedWorkflows.delete(t.id);
        TW.wfStep[t.id] = v;
        TW.traceWfStep[t.id] = v;
        TW.traceSelectedId = null;
        break;
      case 'twTraceWfStep': {
        const curTaskId = S.page === 'obs' && TW.obsTaskId ? TW.obsTaskId : t.id;
        TW.traceRange = null;
        TW.traceWfStep[curTaskId] = v;
        if (v !== 'all') TW.wfStep[curTaskId] = v;
        TW.traceSelectedId = null;
        break;
      }
      case 'twDiffScopeMenu':
        TW.diffScopeMenu = !TW.diffScopeMenu;
        TW.diffMoreMenu = false;
        break;
      case 'twDiffMoreMenu':
        TW.diffMoreMenu = !TW.diffMoreMenu;
        TW.diffScopeMenu = false;
        break;
      case 'twDiffScope':
        TW.diffScope = v;
        TW.diffScopeMenu = false;
        break;
      case 'twDiffMarkAllRead':
        getDiffFiles(t).forEach((f) => { TW.diffRead[f.path] = true; });
        TW.diffMoreMenu = false;
        toast('已将全部变更文件标为已查看');
        break;
      case 'twDiffCopyPath':
        copyText(v, `已复制路径：${v}`);
        break;
      case 'twDiffToggleDir':
        TW.diffFoldersClosed[v] = !TW.diffFoldersClosed[v];
        break;
      case 'twDiffJumpFile': {
        TW.diffActiveFile = v;
        TW.diffCollapsed[v] = false;
        render();
        const files = getDiffFiles(t).filter((f) => {
          if (TW.diffScope === 'unread' && TW.diffRead[f.path]) return false;
          if (TW.diffScope === 'read' && !TW.diffRead[f.path]) return false;
          return true;
        });
        const idx = files.findIndex((f) => f.path === v);
        if (idx >= 0) {
          const sec = document.getElementById(`tw-diff-sec-${idx}`);
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      case 'twDiffSplit':
        TW.diffSplit = !TW.diffSplit;
        break;
      case 'twDiffWrap':
        TW.diffWrap = !TW.diffWrap;
        break;
      case 'twDiffCollapseAll': {
        const files = getDiffFiles(t);
        const allCol = files.every((f) => TW.diffCollapsed[f.path]);
        files.forEach((f) => { TW.diffCollapsed[f.path] = !allCol; });
        break;
      }
      case 'twDiffToggleFile':
        TW.diffCollapsed[v] = !TW.diffCollapsed[v];
        break;
      case 'twDiffMarkRead':
        TW.diffRead[v] = !TW.diffRead[v];
        break;
      case 'twBrGo': {
        const url = personalWorkbenches.previewId(v) || v.startsWith('http') ? v : `https://${v}`;
        TW.brUrl = url;
        TW.brHistory = TW.brHistory.slice(0, TW.brHistIdx + 1);
        TW.brHistory.push(url);
        TW.brHistIdx = TW.brHistory.length - 1;
        break;
      }
      case 'twBrBack':
        if (TW.brHistIdx > 0) {
          TW.brHistIdx -= 1;
          TW.brUrl = TW.brHistory[TW.brHistIdx];
        }
        break;
      case 'twBrFwd':
        if (TW.brHistIdx < TW.brHistory.length - 1) {
          TW.brHistIdx += 1;
          TW.brUrl = TW.brHistory[TW.brHistIdx];
        }
        break;
      case 'twBrReload':
        toast('已刷新浏览器预览');
        break;
      case 'twToggleAnnot':
        TW.brAnnotOpen = !TW.brAnnotOpen;
        break;
      case 'twBrAddNote': {
        const el = document.getElementById('twBrNoteInput');
        if (el && el.value.trim()) {
          TW.brNotes.push(el.value.trim());
          toast('已添加页面元素批注');
        }
        break;
      }
    }
    render();
  };

  // Select whole events using the rendered widths, including duration-scaled spans.
  document.addEventListener('pointerdown', e=>{
    const start = e.target.closest('[data-act="twTracePoint"]');
    if (!start || e.button!==0 || !e.isPrimary) return;
    const track = start.parentElement;
    const spans = [...track.querySelectorAll('button')];
    const ends = spans.map(el=>el.getBoundingClientRect().right);
    const anchor = spans.indexOf(start);
    let range;
    start.setPointerCapture(e.pointerId);
    start.onpointermove = move=>{
      if (move.pointerId!==e.pointerId || (!range && Math.abs(move.clientX-e.clientX)<3)) return;
      const hit = ends.findIndex(x=>move.clientX<x);
      const end = hit<0 ? spans.length-1 : hit;
      range = [Math.min(anchor,end),Math.max(anchor,end)];
      track.classList.add('selecting');
      spans.forEach((el,i)=>el.classList.toggle('highlight',i>=range[0] && i<=range[1]));
    };
    start.onlostpointercapture = ()=>{
      track.classList.remove('selecting');
      spans.forEach(el=>el.classList.remove('highlight'));
      start.onpointermove = start.onpointerup = start.onlostpointercapture = null;
    };
    start.onpointerup = up=>{
      if (up.pointerId!==e.pointerId || !range) return;
      TW.traceRange = range[0]===range[1] ? null : range.map(i=>spans[i].dataset.v);
      TW.traceSelectedId = spans[range[0]].dataset.v;
      TW.traceInspOpen = true;
      render();
    };
  });

  /* ---------------------- Input & Form Listeners ---------------------- */
  document.addEventListener('change', e=>{
    const key = e.target.id;
    if (key!=='traceAgent' && key!=='traceKind') return;
    TW.traceRange = null;
    TW[key] = e.target.value;
    TW.traceSelectedId = null;
    render();
    document.getElementById(key)?.focus({preventScroll:true});
  });
  document.addEventListener('keydown', e => {
    if (!e.target.closest('.tw-obs-tabs') || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    e.preventDefault();
    const count = observationTabs.length;
    const next = observationTabs.indexOf(TW.obsTab) + (e.key === 'ArrowRight' ? 1 : -1);
    const index = e.key === 'Home' ? 0 : e.key === 'End' ? count - 1 : (next + count) % count;
    taskWorkspaceAction('twObsTab', observationTabs[index]);
  });
  const zoomHoverArea = '[popovertarget="twBrScale"], #twBrScale';
  let zoomCloseTimer;
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || !e.target.closest(zoomHoverArea)) return;
    clearTimeout(zoomCloseTimer);
    if (e.target.closest('[popovertarget="twBrScale"]')) {
      document.getElementById('twBrScale').showPopover();
    }
  });
  document.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse' || !e.target.closest(zoomHoverArea) ||
        e.relatedTarget?.closest?.(zoomHoverArea)) return;
    const popover = document.querySelector('#twBrScale:popover-open');
    if (popover) zoomCloseTimer = setTimeout(() => {
      if (popover.isConnected && !popover.querySelector(':focus-visible')) popover.hidePopover();
    }, 200);
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'twFileSearch') {
      TW.fileQuery = e.target.value;
      render();
      const el = document.getElementById('twFileSearch');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    } else if (e.target && e.target.id === 'twDiffSearch') {
      TW.diffQuery = e.target.value;
      render();
      const el = document.getElementById('twDiffSearch');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    } else if (e.target && e.target.id === 'twTraceSearch') {
      TW.traceRange = null;
      TW.traceQuery = e.target.value;
      if (e.isComposing) return;
      const caret = e.target.selectionStart;
      render();
      const el = document.getElementById('twTraceSearch');
      if (el) { el.focus(); el.setSelectionRange(caret,caret); }
    } else if (e.target && e.target.id === 'twSitesSearch') {
      TW.sitesQuery = e.target.value;
      render();
      const el = document.getElementById('twSitesSearch');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    } else if (e.target && e.target.id === 'twWsItemSearch') {
      TW.wsItemQuery = e.target.value;
      render();
      const el = document.getElementById('twWsItemSearch');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    } else if (e.target && e.target.id === 'twWsTaskSearch') {
      TW.wsTaskQuery = e.target.value;
      render();
      const el = document.getElementById('twWsTaskSearch');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'twBrForm') {
      e.preventDefault();
      const inp = document.getElementById('twBrInput');
      if (inp && inp.value.trim()) {
        window.taskWorkspaceAction('twBrGo', inp.value.trim());
      }
    } else if (e.target && e.target.id === 'twTermForm') {
      e.preventDefault();
      const inp = document.getElementById('twTermInput');
      if (inp && inp.value.trim()) {
        window.taskWorkspaceAction('twTermRun', inp.value.trim());
        const nextInp = document.getElementById('twTermInput');
        if (nextInp) nextInp.focus();
      }
    } else if (e.target && e.target.id === 'paChatForm') {
      e.preventDefault();
      window.taskWorkspaceAction('twPaSend');
      const nextInp = document.getElementById('paChatInput');
      if (nextInp) nextInp.focus();
    } else if (e.target && e.target.id === 'paChannelForm') {
      e.preventDefault();
      window.taskWorkspaceAction('twPaChannelSend');
      const nextInp = document.getElementById('paChannelInput');
      if (nextInp) nextInp.focus();
    } else if (e.target && e.target.id === 'paNewChannelForm') {
      e.preventDefault();
      const inp = document.getElementById('paNewChannelInput');
      const raw = inp ? inp.value.trim().toLowerCase().replace(/^#+/, '').replace(/\s+/g, '-') : '';
      if (!raw) return;
      const exists = (TW.paChannels || []).find((c) => c.id === raw);
      if (exists) {
        TW.paActiveChannel = exists.id;
      } else {
        TW.paChannels.push({
          id: raw,
          name: raw,
          icon: 'doc',
          desc: `团队自定义协作频道 #${raw}，支持定时 Routine 与多 Agent 协同播报。`,
          routine: { title: '每日 18:00 自动汇总频道进展', enabled: true, cap: '无更新时自动静默' },
          members: ['team-super', 'team-proto', 'team-dev'],
          unread: 0,
          suggestions: ['把 Routine 改成每周一 10:00 推送', '帮我总结本频道的核心目标'],
          msgs: [
            { role: 'system', ts: '刚刚', text: '团队助理 创建了新频道并配置默认 Routine：', link: '「每日 18:00 自动汇总频道进展」' },
            { role: 'ai', agentId: 'team-super', ts: '', text: `欢迎来到 #${raw}！你可以直接在这里讨论专题、调整定时 Routine，或者让我同步其他频道的结论过来。` },
          ],
        });
        TW.paActiveChannel = raw;
      }
      TW.paNewChannelOpen = false;
      TW.paScope = 'team';
      TW.paView = 'channel';
      render();
      toast(`已创建并进入频道 #${raw}`);
    } else if (e.target && e.target.id === 'paRenameForm') {
      e.preventDefault();
      const inp = document.getElementById('paRenameInput');
      if (inp && inp.value.trim()) {
        if (TW.paScope === 'team') {
          TW.paTeamName = inp.value.trim();
          toast(`已将团队助理重命名为「${TW.paTeamName}」`);
        } else {
          TW.paName = inp.value.trim();
          try { localStorage.setItem('codeagent.pa.name', TW.paName); } catch {}
          toast(`已将个人助理重命名为「${TW.paName}」`);
        }
        TW.paRenameOpen = false;
        render();
      }
    }
  });

  document.addEventListener('click', (e) => {
    let changed = false;
    if (TW.addMenuOpen && !e.target.closest('.tw-add-wrap')) {
      TW.addMenuOpen = false;
      changed = true;
    }
    if (TW.diffScopeMenu && !e.target.closest('.tw-diff-scope-wrap')) {
      TW.diffScopeMenu = false;
      changed = true;
    }
    if (TW.diffMoreMenu && !e.target.closest('.tw-diff-more-wrap')) {
      TW.diffMoreMenu = false;
      changed = true;
    }
    if (TW.obsWsMenu && !e.target.closest('.obs-ws-select-wrap')) {
      TW.obsWsMenu = false;
      changed = true;
    }
    if (TW.sitesCreateMenu && !e.target.closest('.sites-create-wrap')) {
      TW.sitesCreateMenu = false;
      changed = true;
    }
    if (changed) render();
    if (typeof hideTaskPreview === 'function') hideTaskPreview();
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('[data-act="twFilePreview"]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const preview = e.key === 'End' || (e.key !== 'Home' && !TW.filePreviewMode);
      window.taskWorkspaceAction('twFilePreview', preview ? 'preview' : 'source');
      return;
    }
    if (e.target && e.target.id === 'twSideChatInput' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      window.taskWorkspaceAction('twSendSideChat');
    } else if (e.key === 'Escape' && TW.addMenuOpen) {
      TW.addMenuOpen = false;
      render();
    }
  });

  document.addEventListener('pointermove', (e) => {
    if (typeof hideTaskPreview === 'function' && !e.target.closest('.rail, [data-preview], [data-preview-rule]')) {
      hideTaskPreview();
    }
  });

  function syncTwScrollBottom(streamEl) {
    if (!streamEl) return;
    const stage = streamEl.closest('.tw-stream-stage');
    const btn = stage && stage.querySelector('[data-tw-scroll-bottom]');
    if (!btn) return;
    const dist = streamEl.scrollHeight - streamEl.scrollTop - streamEl.clientHeight;
    btn.classList.toggle('is-visible', dist > 48);
  }
  function syncAllTwScrollBottom() {
    document.querySelectorAll('.tw-stream').forEach(syncTwScrollBottom);
  }
  document.addEventListener('scroll', (e) => {
    const t = e.target;
    if (t && t.classList && t.classList.contains('tw-stream')) {
      syncTwScrollBottom(t);
    }
  }, true);
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tw-scroll-bottom]');
    if (!btn) return;
    const stage = btn.closest('.tw-stream-stage');
    const stream = stage && stage.querySelector('.tw-stream');
    if (stream) {
      stream.scrollTo({ top: stream.scrollHeight, behavior: 'smooth' });
    }
  });
  window.addEventListener('resize', syncAllTwScrollBottom);
  if (typeof MutationObserver !== 'undefined') {
    let rafId = 0;
    const obs = new MutationObserver(() => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        syncAllTwScrollBottom();
      });
    });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  }
  requestAnimationFrame(syncAllTwScrollBottom);
})();
