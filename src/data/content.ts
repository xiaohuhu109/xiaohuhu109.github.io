/* 站点全部文案与作品数据 —— 与参考逐帧核对整理 */

/*
 * 个人信息（姓名 / 邮箱 / 微信 / 到岗状态 / 简历 / GitHub）不写在下面了，
 * 都在 src/content/profile.json 里。那个文件是给用户自己改的：
 * 只有「键: 值」的纯文本，不需要碰 TypeScript 语法。
 * 下面只是把它读进来，拼成工牌与贴纸需要的形状。
 */
import profile from '../content/profile.json'

/** profile.json 里那些给人看的字段 */
const P = profile as {
  姓名: string
  英文名: string
  届别: string
  专业: string
  求职方向: string
  到岗状态: string
  邮箱: string
  微信号: string
  简历文件: string
  GitHub: string
}

export const SITE = {
  owner: P.英文名,
  tagline: "DHL — PORTFOLIO '27",
  year: '2027',
}

/**
 * 首屏话术（秋招版，2026-11-23 定稿）。
 *
 * 定位：主投产品策划 / 产品经理，技术作为「能把想法落地」的支撑证据，
 * 不把自己包装成技术岗（避免技术面焦虑，也避免在产品岗被当成只会写代码）。
 *
 * 已删除的旧站自贬话术：
 *   「相比纯写代码，我更享受从用户视角出发…」→ 与 AI 全栈实习经历冲突，减分。
 *   「暑期可全职到岗，实习时间稳定」→ 2026-11 已过期（7–10 月实习已结束）。
 *   「在校期间独立完成多个创意项目」→ 把最有说服力的企业实习藏起来了。
 *
 * hero.sub 是首屏一句话定位；hero.proof 用事实代替形容词；
 * hero.status 里的 [ ] 是待用户填真实信息的醒目占位符。
 */
export const HERO = {
  kicker: "2027 GRAD · PRODUCT DESIGN & PLANNING",
  title: ['把想法', '做成', '能用的产品'],
  sub: '产品策划 / 产品经理方向 · 计算机科学与技术背景 · 能自己把 PRD 写成能跑的 Demo',
  proof: '微信小程序 0→1 独立上线 · ToB 企业网盘 AI 全栈实习 · 学生会活动策划 10+ 场',
  status: `2027 届 · ${P.到岗状态}`,
}

/* ── 出处与源码 ───────────────────────────────────────
 * 本站基于 momo 的 Locker 个人网站（qzz0518/locker-folio）复刻改造。
 * 按 DHL 的要求，页面左下角的出处与仓库链接已移除；
 * 开源项目的版权与出处声明仍保留在仓库 README 中。 */
export const CREDIT = {
  author: 'momo',
  platform: '小红书',
  originUrl:
    'https://www.xiaohongshu.com/discovery/item/6a852ae7000000002500b24e?xsec_token=ABxWdb99F51QhPGOvNNuLGxYSbTeGIKFnMDujjIeP1Kr8=',
  repoUrl: 'https://github.com/qzz0518/locker-folio',
}

/* ── 顶部导航 ─────────────────────────────────────────── */
export const NAV = [
  { id: 'about', label: '关于' },
  { id: 'skills', label: '技能' },
  { id: 'work', label: '作品' },
  { id: 'contact', label: '联系' },
] as const

/* ── ABOUT：工牌 ─────────────────────────────────────── */
export const ABOUT = {
  cardNo: 'NO. 2027',
  title: ['BASIC', 'INFORMATION'],
  titleCn: '个人简介',
  sub: HERO.sub,
  /** 工牌右下角小吊牌上的名字，同时给读屏用 */
  name: P.姓名,
  fields: [
    { k: 'NAME / 姓名', v: P.姓名 },
    { k: 'CLASS / 届别', v: P.届别 },
    { k: 'MAJOR / 专业', v: P.专业 },
    { k: 'TARGET / 求职方向', v: P.求职方向 },
    { k: 'STATUS / 到岗状态', v: P.到岗状态 },
    { k: 'CERT / 证书', v: 'CET-6 · 网络安全员' },
  ],
  email: P.邮箱,
  wechat: P.微信号,
  stampTop: 'CERTIFIED',
  stampMid: '2027',
  stampRing: 'PRODUCT · 2027 · PORTFOLIO',
  footL: 'PRODUCT THINKING · REAL DELIVERY',
  footR: '0→1 独立上线 · AI 全栈实习',
}

/* ── SKILLS：三张卡片 ─────────────────────────────────── */
export type SkillCard = {
  no: string
  kicker: string
  title: string
  desc: string
  rows: { k: string; v: string }[]
  bg: string
  fg: string
}

export const SKILLS: SkillCard[] = [
  {
    no: '01',
    kicker: '01 / PRODUCT PLANNING',
    title: '产品策划',
    desc: '产品 0→1 完整经验：从需求洞察到功能落地，把模糊想法拆成可执行方案并推上线。',
    rows: [
      { k: 'THINKING', v: '需求分析 / 用户路径 / 竞品调研' },
      { k: 'DOCUMENT', v: 'PRD / 原型 / 流程图' },
      { k: 'TOOL', v: 'Figma / Axure / XMind' },
    ],
    bg: '#7fb9a4',
    fg: '#ffffff',
  },
  {
    no: '02',
    kicker: '02 / UI & VISUAL',
    title: 'UI 视觉设计',
    desc: '以排版、色彩与组件规范建立清晰且一致的界面秩序。',
    rows: [
      { k: 'INTERFACE', v: 'Figma / 组件库 / 设计系统' },
      { k: 'GRAPHIC', v: 'Photoshop / Illustrator' },
      { k: 'MOTION', v: 'CSS 动效 / Three.js' },
    ],
    bg: '#e8b7b7',
    fg: '#2c2925',
  },
  {
    no: '03',
    kicker: '03 / TECH EXECUTION',
    title: '技术落地',
    desc: '产品背景出身，也能把 PRD 写成跑得起来的产品——让想法不止停在图纸上。',
    rows: [
      { k: 'LANGUAGE', v: 'Go / Python / JavaScript' },
      { k: 'FRAMEWORK', v: 'Gin / Vue3 / React / Three.js' },
      { k: 'AI & DELIVERY', v: 'Docker / Gitea / AI 辅助开发' },
    ],
    bg: '#ffffff',
    fg: '#14161a',
  },
]

/* ── SELECTED WORK：四个文件夹 ───────────────────────── */
export const FOLDERS = [
  {
    id: 'video',
    en: ['KITTEN', 'LEDGER'],
    cn: '奶油小猫记账本',
    bg: '#f2eadd',
    fg: '#c98b6b',
    cnFg: '#8a5a42',
    x: -30,
    y: 12,
    rot: -6,
    z: 1,
  },
  {
    id: 'design',
    en: ['ACCESS', 'CONTROL'],
    cn: '安全登录与访问控制系统',
    bg: '#a9c9dd',
    fg: '#2b4a63',
    cnFg: '#2b4a63',
    x: 0,
    y: 0,
    rot: -7,
    z: 3,
  },
  {
    id: 'photograph',
    en: ['INTERACTIVE', 'GAME'],
    cn: '无限流互动游戏',
    bg: '#c8f322',
    fg: '#3d4a1a',
    cnFg: '#3d4a1a',
    x: 30,
    y: -18,
    rot: 3,
    z: 2,
  },
  {
    id: 'website',
    en: ['AI', 'TOOLS'],
    cn: '自动化与 AI 工具实践',
    bg: '#e8b7b7',
    fg: '#5a2f2f',
    cnFg: '#5a2f2f',
    x: 22,
    y: 20,
    rot: 2,
    z: 2,
  },
  {
    id: 'efscloud',
    en: ['EFS', 'CLOUD'],
    cn: '私有化企业网盘',
    bg: '#7fb9a4',
    fg: '#17392d',
    cnFg: '#17392d',
    x: -18,
    y: -22,
    rot: -4,
    z: 4,
  },
] as const

/* ── 五个真实项目：点开文件夹后进入的产品详情页 ─────────
 *
 * 截图在 public/assets/projects/，全部来自旧站导出的真实界面图。
 * 数字（代码量 / 页面数 / 云函数 / 副本数）沿用旧站原始统计，
 * 没有核实过的数据一律不写进去。
 *
 * 每个项目按「是什么 → 做到什么程度 → 长什么样 → 怎么做的 → 学到了什么」
 * 组织：desc 是定位，metrics 是量化结果，shots 是产品截图，
 * blocks 是功能/机制分组，stack 是技术架构，lessons 是项目亮点。
 * 没有截图的项目（EFS-Cloud、AI 工具）改用 structure / labs 呈现结构，
 * 而不是编一张假截图。
 */
export type ProjectShot = {
  src: string
  label: string
  /** phone：手机截图（自带机身）；wide：宽屏界面截图 */
  kind?: 'phone' | 'wide'
}

/** 功能模块 / 机制分组 */
export type ProjectBlock = {
  title: string
  items: string[]
}

export type Project = {
  id: 'video' | 'design' | 'photograph' | 'website' | 'efscloud'
  no: string
  en: string
  title: string
  category: string
  status: '已完成' | '进行中'
  desc: string
  /** 项目职责：一行，直接写做了什么 */
  role: string
  tags: string[]
  metrics?: { v: string; k: string }[]
  shots?: ProjectShot[]
  shotsTitle?: string
  blocks?: ProjectBlock[]
  stack?: { k: string; v: string }[]
  /** 没有截图时的替代图形区：产品结构 */
  structure?: { title: string; items: { k: string; v: string }[] }
  /** 没有截图时的替代图形区：实验清单 */
  labs?: { k: string; v: string }[]
  lessons: string[]
  takeaway: string
}

export const PROJECTS: Project[] = [
  {
    id: 'video',
    no: '01',
    en: 'KITTEN LEDGER',
    title: '奶油小猫记账本',
    category: '个人创意项目 · 微信小程序',
    status: '已完成',
    desc: '面向个人用户的微信记账小程序，奶油小猫治愈主题，支持收支记录、分类统计、预算管理、成就体系。新增宠物家园系统与语音记账功能，将记账与养成游戏结合，提升用户粘性，并配备完整管理员后台。',
    role: '产品构思 + 界面视觉设计 + 功能规划 + 小程序开发 + 后台搭建',
    tags: ['微信小程序', '云开发', 'MongoDB', 'UI 设计', '语音识别', '宠物养成'],
    metrics: [
      { v: '3000+', k: '代码量' },
      { v: '8', k: '页面数' },
      { v: '2', k: '云函数' },
      { v: 'V1.6', k: '迭代版本' },
    ],
    shotsTitle: '产品截图',
    shots: [
      { src: 'cat-home', label: '首页 · 收支记录', kind: 'phone' },
      { src: 'cat-pet', label: '宠物家园 · 养成互动', kind: 'phone' },
      { src: 'cat-record', label: '记账 · 语音识别', kind: 'phone' },
      { src: 'cat-stats', label: '统计 · 预算管理', kind: 'phone' },
      { src: 'cat-profile', label: '我的 · 成就体系', kind: 'phone' },
    ],
    blocks: [
      {
        title: '用户端',
        items: [
          '快速记账 — 收入 / 支出一键选择，16 种分类图标化展示',
          '语音记账 — 语音自动识别金额与分类，解放双手',
          '宠物家园 — 小猫养成系统，喂食 / 玩耍互动，饥饿度与心情值',
          '数据可视化 — 月度收支统计、预算进度条、分类占比分析',
          '个人中心 — 自定义头像昵称、记账成就徽章系统',
          '账号管理 — 支持自主注销账号，清除所有数据',
        ],
      },
      {
        title: '管理端',
        items: [
          '用户管理 — 查看所有用户信息与记账记录',
          '数据筛选 — 按用户名、OpenID 精准搜索',
          '用户删除 — 管理员可删除违规用户及关联数据',
          '数据统计 — 总用户数、总记录数、平台收支汇总',
        ],
      },
      {
        title: '安全机制',
        items: [
          '基于 OpenID 的用户身份识别与数据隔离',
          '管理员白名单 + 云函数权限验证',
          '登录失败锁机机制，防范暴力破解',
          '用户修改操作记录可追溯',
        ],
      },
    ],
    stack: [
      { k: '前端', v: '微信小程序 · WXSS · JavaScript' },
      { k: '后端', v: '微信云开发 · Node.js 云函数' },
      { k: '数据库', v: 'MongoDB（云数据库）' },
      { k: '存储', v: '微信本地存储 · 云存储' },
    ],
    lessons: [
      '奶油小猫治愈主题，暖色调配色（#FFF3D6 / #FFC898），星星与浮动动画贯穿全站',
      '宠物家园系统 — 小猫养成玩法，喂食 / 玩耍互动，饥饿度与心情值机制',
      '语音记账 — 语音输入自动识别金额与分类，一键快速记录',
      '基于微信 OpenID 的数据安全隔离，管理员白名单 + 云函数权限验证',
      '6 个迭代版本（V1.0–V1.6），持续新增宠物系统与语音功能',
    ],
    takeaway:
      '完整走了一遍小程序从需求分析到上线部署的全流程，掌握云开发模式、数据库设计与权限控制，也第一次真正体会到「产品感觉」要靠一版一版迭代磨出来。',
  },
  {
    id: 'design',
    no: '02',
    en: 'ACCESS CONTROL',
    title: '安全登录与访问控制系统',
    category: '课程综合项目 · 系统安全',
    status: '已完成',
    desc: '搭建完整的安全认证与权限控制系统，实现多因子身份认证体系与三种访问控制模型，具备企业级安全架构设计能力。',
    role: '系统安全架构设计 · 权限模型实现 · 数据库表结构规划 · 用户认证逻辑开发',
    tags: ['系统安全', 'RBAC', 'OTP', '权限设计', '数据库设计'],
    shotsTitle: '界面截图',
    shots: [
      { src: 'login-home', label: '口令认证系统首页', kind: 'wide' },
      { src: 'login-page', label: '登录界面', kind: 'wide' },
    ],
    lessons: [
      '实现账号密码、一次性口令（OTP）、验证码三种登录方式',
      '设计登录失败锁机机制，防范暴力破解',
      '落地 DAC、MAC、RBAC 三种访问控制模型',
      '规划三类角色权限边界，梳理全流程操作逻辑',
    ],
    takeaway:
      '深入掌握系统权限设计与安全开发逻辑，提升了系统架构规划、流程梳理与风险把控能力，也让我在做产品时更早地把「谁能看到什么」想清楚。',
  },
  {
    id: 'photograph',
    no: '03',
    en: 'INTERACTIVE GAME',
    title: '无限流互动游戏',
    category: '个人创意项目 · 沉浸式叙事',
    status: '进行中',
    desc: '原创世界观与剧本的沉浸式赛博朋克互动游戏。从剧本文案到美术素材均为原创设计，原生 Web 技术打造，零框架依赖，实现 3D 立体面板、玻璃拟态、流光动画等复杂视觉效果，构建完整的游戏化交互体验。',
    role: '独立策划 / 原创文案 / 视觉素材设计 / 前端开发',
    tags: ['原生 JS', 'CSS3', '3D 变换', '赛博朋克', 'AI 辅助', '原创 IP'],
    metrics: [
      { v: '8', k: '副本数' },
      { v: '6 星', k: '难度级' },
      { v: '3 栏', k: '面板数' },
      { v: '0', k: '框架依赖' },
    ],
    shotsTitle: '界面截图',
    shots: [
      { src: 'game-overview', label: '副本选择大厅', kind: 'wide' },
      { src: 'game-dungeon-list', label: '副本详情 · 背景故事', kind: 'wide' },
      { src: 'game-dungeon-detail', label: '副本详情 · 规则攻略', kind: 'wide' },
      { src: 'game-challenge', label: '挑战确认 · 交互弹窗', kind: 'wide' },
      { src: 'game-rose-entry', label: '玫瑰庄园 · 副本入口', kind: 'wide' },
      { src: 'game-rose-garden', label: '玫瑰庄园 · 花园剧情', kind: 'wide' },
      { src: 'game-rose-map', label: '玫瑰庄园 · 庄园地图', kind: 'wide' },
      { src: 'game-rose-clues', label: '玫瑰庄园 · 影像记录', kind: 'wide' },
      { src: 'game-rose-hall', label: '玫瑰庄园 · 中厅剧情', kind: 'wide' },
      { src: 'game-rose-settings', label: '玫瑰庄园 · 系统设置', kind: 'wide' },
    ],
    blocks: [
      {
        title: '视觉设计',
        items: [
          '深空黑蓝配色，冰蓝霓虹光效营造赛博朋克氛围',
          'CSS 3D 变换实现两侧面板梯形透视效果',
          '玻璃拟态 + 半透明渐变打造磨砂质感',
          '边框流光动画、呼吸灯、悬浮 3D 动效',
        ],
      },
      {
        title: '交互体验',
        items: [
          '三栏面板独立悬浮动画，悬停深度反馈',
          '定制化独立滚动条，内容再多也优雅浏览',
          '副本五级筛选：全部 / 新手 / 普通 / 困难 / 终极',
          'JavaScript 驱动数据渲染与实时更新',
        ],
      },
      {
        title: '内容策划',
        items: [
          '8 个原创副本（龟兔赛跑、爱丽丝、玫瑰庄园、死亡图书馆等）',
          '1–6 星难度分级，涵盖生存 / 智力 / 解谜 / 团队类型',
          '每个副本有独特背景故事、规则设定与攻略提示',
          '玫瑰庄园：完整地图探索、SAN 值系统、线索收集、剧情分支',
          '玩家等级、通关记录、排行榜完整游戏化体系',
        ],
      },
    ],
    stack: [
      { k: '结构', v: 'HTML5 · 语义化标签' },
      { k: '样式', v: 'CSS3 · Flexbox · 3D 变换 · 动画' },
      { k: '逻辑', v: 'ES6+ · 数据驱动 · 事件委托 · 模块化' },
      { k: '数据', v: 'JSON · 副本配置 · 排行榜 · 公告' },
    ],
    lessons: [
      '零框架依赖，纯原生 HTML / CSS / JS 实现复杂 3D 视觉效果与流畅交互',
      'CSS transform + perspective 实现面板梯形透视，backdrop-filter 做玻璃拟态',
      '用工作流批量生成副本封面图，靠 Prompt 工程保证风格统一',
      '独立完成原创世界观构建 → 剧本文案 → 视觉设计 → 前端开发的全流程',
      '从 0 到 1 的原创内容产品实践：原创剧本 + 原创美术 + 完整交互闭环',
    ],
    takeaway:
      '证明了自己能从 0 到 1 做原创内容产品：世界观、剧本、美术、前端一手包办，也学会了用 AI 工具把重复劳动压缩掉，把时间留给体验和细节。',
  },
  {
    id: 'website',
    no: '04',
    en: 'AI TOOLS',
    title: '自动化与 AI 工具实践',
    category: '课程项目 · 效率工具',
    status: '已完成',
    desc: '基于自动化脚本与 AI 平台的实践探索，涵盖自动化操作、AI 智能体搭建与 Web 基础架构，具备效率优化与 AI 产品化应用意识。',
    role: '需求梳理 · 功能实现 · 流程优化',
    tags: ['pyautogui', 'AI 智能体', 'MCP', 'Flask', '自动化'],
    labs: [
      { k: 'pyautogui', v: '把重复的点击与录入写成脚本，交给程序跑' },
      { k: 'OpenCLI / MCP', v: '摸清 AI 调用本地工具的协议与边界' },
      { k: 'AI 智能体', v: '在开发平台上搭一个能自己执行任务的智能体' },
      { k: 'Flask', v: '用简易博客补齐 Web 基础架构这一环' },
    ],
    lessons: [
      '基于 pyautogui 开发自动化操作脚本',
      '学习 OpenCLI / MCP 等工具，探索 AI 自动化交互流程',
      '借助 AI 开发平台搭建智能体，跑通从指令到执行',
      '使用 Flask 搭建简易博客，掌握 Web 基础架构',
    ],
    takeaway:
      '养成了「先把重复劳动自动化掉」的习惯，也理解了 AI 产品的基本逻辑：模型只是能力，真正决定体验的是流程怎么被拆开、再被接回去。',
  },
  {
    id: 'efscloud',
    no: '05',
    en: 'EFS-CLOUD',
    title: '私有化企业网盘 EFS-Cloud',
    category: '企业级产品 · 独立负责 0→1',
    status: '已完成',
    desc: '面向政企与等保合规场景的私有化企业网盘，解决「文件集中管理 + 安全合规外发 + AI 知识检索」三类需求。独立负责产品定位、架构选型到开发测试全流程，并作为实习项目交付落地。',
    role: '产品定位 · 架构选型 · 前后端开发 · 部署与测试',
    tags: ['产品 0→1', '私有化部署', '等保合规', 'AI 知识库'],
    metrics: [
      { v: '0→1', k: '独立负责' },
      { v: '4', k: '业务模块' },
      { v: '4', k: '安全能力' },
      { v: '3', k: '技术栈层' },
    ],
    structure: {
      title: '产品结构',
      items: [
        { k: '工作台', v: '登录后的统一起点，把最近文件、常用入口与待办收在一屏' },
        { k: '文件空间', v: '树形目录承载上传、秒传、版本管理与全站搜索' },
        { k: '共享协作', v: '共享与外发审批、在线预览、OnlyOffice 协同编辑' },
        { k: '管理后台', v: '组织与权限、DLP 规则、动态水印与全量审计配置' },
      ],
    },
    blocks: [
      {
        title: '核心能力',
        items: [
          '秒传与分片上传，大文件断点续传',
          '版本管理，历史版本可回溯',
          '全站搜索，跨空间定位文件',
          '大压缩包异步在线解压',
          '统一流式下载出口，收敛鉴权与限速逻辑',
        ],
      },
      {
        title: '安全与合规',
        items: [
          'DLP 敏感内容识别',
          '外发审批链路',
          '动态水印',
          '全量操作审计',
        ],
      },
      {
        title: 'AI 与协同',
        items: [
          'RAG 知识库，让文档可被问答检索',
          'OnlyOffice 在线协同编辑',
        ],
      },
    ],
    stack: [
      { k: '后端', v: 'Go + Gin + GORM + PostgreSQL + MinIO + Redis' },
      { k: '前端', v: 'Vue3 + Vite + Pinia' },
      { k: '部署', v: 'Docker 私有化部署' },
    ],
    lessons: [
      '产品定位：私有化部署 + 等保合规 + AI 提效，覆盖工作台 / 文件空间 / 共享 / 管理后台',
      '核心链路：秒传分片、版本管理、全站搜索、大压缩包异步解压，沉淀统一流式下载出口',
      '安全合规：DLP 敏感识别 + 外发审批 + 动态水印 + 全量审计',
      'AI 提效：RAG 知识库与 OnlyOffice 协同，把网盘从存储做成工作入口',
    ],
    takeaway:
      '这是我第一次完整负责一个 ToB 产品的 0→1：从跟需求、定边界、选架构，到把功能一个个跑通、部署进真实环境。也是在这段实习里，我把「产品文档」和「能跑的系统」之间的落差摸清楚了。',
  },
]

/* ── DESIGN › 01 POSTERS ─────────────────────────────── */
export const POSTERS = [
  { src: 'greenapple', title: 'GREEN APPLE' },
  { src: 'happynewyear', title: 'HAPPY NEW YEAR' },
  { src: 'streamnow', title: 'STREAM NOW' },
  { src: 'butterfly', title: '无人之境 · UNMANNED REALM' },
  { src: 'frangipani', title: 'WHERE FRANGIPANI FALLS' },
  { src: 'chocaward', title: '年度创新糖巧奖' },
  { src: 'childhood', title: 'HELLO CHILDHOOD MEMORIES' },
  { src: 'yexing', title: '夜行之梦 · DREAM IN FLIGHT' },
  { src: 'chocmint', title: '薄荷味夹心黑巧克力' },
  { src: 'grassfest', title: '草地音乐节 · GRASS FEST' },
  { src: 'research', title: 'US-CHINA RESEARCH TRENDS' },
]

/* ── DESIGN › 02 MAGAZINE ────────────────────────────── */
export const MAGAZINE_PAGES = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']

/* ── DESIGN › 03 IP DESIGN ───────────────────────────── */
export const IP_DESIGN = {
  kicker: '03 / IP DESIGN',
  title: 'IP DESIGN',
  cn: 'IP 形象设计',
  desc: '围绕一个圆润的原创角色展开：从基础形体、材质到延展物料，建立一套可复用的形象语言。',
  swatches: [
    { name: 'CLAY', hex: '#e3d3bb' },
    { name: 'SAND', hex: '#d6c3a5' },
    { name: 'CREAM', hex: '#f2eadd' },
    { name: 'INK', hex: '#2c2925' },
  ],
  specs: [
    { k: 'FORM', v: '球体 / 圆角几何体' },
    { k: 'MATERIAL', v: '哑光陶土 · 微磨砂' },
    { k: 'OUTPUT', v: '3D 模型 / 表情包 / 周边' },
  ],
}

/* ── PHOTOGRAPH ──────────────────────────────────────── */
export const PHOTOS = [
  'p1', 'p4', 'p2', 'p6',
  'p5', 'p3', 'p6', 'p1',
  'p2', 'p5', 'p4', 'p3',
  'p6', 'p1', 'p3', 'p5',
]

/* ── VIDEO ───────────────────────────────────────────── */
export const VIDEOS = [
  {
    no: '01',
    en: 'CHARACTER PV',
    cn: '动漫单人角色 PV',
    desc: 'Minimax 辅助生成制作二次元风格单人角色宣传短片',
    cover: 'pv1',
    href: 'https://www.feicut.com/fv/FVf0hc366wam?cm=1&fc=2&p=0',
  },
  {
    no: '02',
    en: 'ACTION CUT',
    cn: '动作向动漫 PV',
    desc: '多角色动作分镜与节奏剪辑试验',
    cover: 'pv2',
    href: 'https://www.feicut.com/fv/FVbhfppjrege?cm=1&fc=1&p=0',
  },
]

/* ── WEBSITE & WRITING ───────────────────────────────── */
/* href 是占位：三个站点还没有可公开的正式地址，一律先指向 '#'，
   面板上的 OPEN PROJECT 同时带 aria-disabled。拿到真实链接后只改这三处。
   glow 是每张封面的主色，用来喂 .wsc__glow 的背景光晕 —— 原来那三个值
   （#f6e9c8 / #f7dcd8 / #dceccd）是掺了大量白的浅色，铺在 --paper #f8f7fa 上
   几乎没有色差，看不出光晕；这里往各自封面的主色方向加饱和度。 */
export const WEBSITES = [
  {
    no: '01',
    slug: 'COFFEE / IN CHINA',
    title: ['Coffee / In', 'China'],
    kicker: 'DATA JOURNALISM · WEB',
    desc: '中国咖啡市场在消费降级、价格竞争与情绪经济之间的增长逻辑。',
    cover: 'coffee',
    glow: '#f2d49a', // 咖啡封面的焦糖黄
    href: '#',
  },
  {
    no: '02',
    slug: 'SHORT DRAMA / OVERSEAS',
    title: ['Short Drama /', 'Overseas'],
    kicker: 'FEATURE · WEB',
    desc: '短剧出海：内容工业化生产与海外分发链路的一次拆解。',
    cover: 'drama',
    glow: '#f0bfa4', // 短剧封面的暖橘
    href: '#',
  },
  {
    no: '03',
    slug: 'WECHAT / ARTICLE',
    title: ['WeChat /', 'Article'],
    kicker: 'EDITORIAL · 图文',
    desc: '公众号长图文写作与版式：把调研转成可读、可传播的叙事。',
    cover: 'wechat',
    glow: '#d7e3a4', // 图文封面的草绿
    href: '#',
  },
]

/* ── CONTACT：软木板便签 ─────────────────────────────── */
export const NOTE_COLORS = ['#cfe0c3', '#f0e6a8', '#e8b7b7', '#a9c9dd', '#e5cfe0', '#d8cdb8']

/*
 * 联系软木板上的四张初始便签。文字全部来自 profile.json：
 * 留空的项自动显示成「待填写」，填了就显示真实内容。
 */
export const SEED_NOTES = [
  {
    id: 's1',
    text: `邮箱\n${P.邮箱 || '待填写'}`,
    color: '#cfe0c3',
    x: 12,
    y: 38,
    rot: -3,
  },
  {
    id: 's2',
    text: `微信\n${P.微信号 || '待填写'}`,
    color: '#f0e6a8',
    x: 66,
    y: 10,
    rot: 3,
  },
  {
    id: 's3',
    text: `简历 PDF\n${P.简历文件 ? '已就位' : '待上传'}`,
    color: '#e8b7b7',
    x: 74,
    y: 34,
    rot: -2,
  },
  {
    id: 's4',
    text: `GitHub\n${P.GitHub ? '已就位' : '待填写'}`,
    color: '#a9c9dd',
    x: 8,
    y: 12,
    rot: -4,
  },
]
