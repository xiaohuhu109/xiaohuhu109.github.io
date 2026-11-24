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

/* ── 四大真实项目：点开文件夹后的纯文字横滑展示 ────────── */
export type Project = {
  id: 'video' | 'design' | 'photograph' | 'website' | 'efscloud'
  no: string
  en: string
  title: string
  category: string
  desc: string
  highlights: { k: string; v: string }[]
  tags: string[]
}

export const PROJECTS: Project[] = [
  {
    id: 'video',
    no: '01',
    en: 'KITTEN LEDGER',
    title: '奶油小猫记账本',
    category: '微信小程序 · 全栈',
    desc: '治愈系记账小程序，支持收支记录、分类统计、预算管理与成就体系；新增宠物家园与语音记账，把记账变成养成游戏，并配备完整管理员后台。',
    highlights: [
      { k: 'CORE', v: '收支记录 / 分类统计 / 预算管理 / 成就体系' },
      { k: 'FEATURE', v: '宠物家园养成 + 语音记账，把工具做成游戏' },
      { k: 'BACKEND', v: '完整管理员后台' },
    ],
    tags: ['微信小程序', '养成游戏', '后台管理'],
  },
  {
    id: 'design',
    no: '02',
    en: 'ACCESS CONTROL',
    title: '安全登录与访问控制系统',
    category: '安全架构 · 权限系统',
    desc: '搭建完整的安全认证与权限控制系统，实现多因子身份认证体系与三种访问控制模型，具备企业级安全架构设计能力。',
    highlights: [
      { k: 'AUTH', v: '多因子身份认证体系' },
      { k: 'MODEL', v: '三种访问控制模型' },
      { k: 'FOCUS', v: '企业级安全架构设计' },
    ],
    tags: ['多因子认证', '访问控制', '安全架构'],
  },
  {
    id: 'photograph',
    no: '03',
    en: 'INTERACTIVE GAME',
    title: '无限流互动游戏',
    category: '原创 Web · 沉浸式叙事',
    desc: '原创世界观与剧本的沉浸式赛博朋克互动游戏。从剧本文案到美术素材均为原创，原生 Web 技术打造，实现 3D 立体面板、玻璃拟态与流光动画。',
    highlights: [
      { k: 'STORY', v: '原创世界观 + 剧本，赛博朋克沉浸叙事' },
      { k: 'ART', v: '剧本文案与美术素材全部原创' },
      { k: 'TECH', v: '原生 Web：3D 立体面板 / 玻璃拟态 / 流光动画' },
    ],
    tags: ['原创剧本', 'Web 动效', '沉浸式叙事'],
  },
  {
    id: 'website',
    no: '04',
    en: 'AI TOOLS',
    title: '自动化与 AI 工具实践',
    category: '效率工具 · AI 应用',
    desc: '基于自动化脚本与 AI 平台的实践探索，涵盖自动化操作、AI 智能体搭建与 Web 基础架构，具备效率优化与 AI 产品化应用意识。',
    highlights: [
      { k: 'AUTOMATION', v: '自动化脚本与操作流程' },
      { k: 'AGENT', v: 'AI 智能体搭建' },
      { k: 'WEB', v: 'Web 基础架构与工程化' },
    ],
    tags: ['自动化', 'AI 智能体', '效率优化'],
  },
  {
    id: 'efscloud',
    no: '05',
    en: 'EFS-CLOUD',
    title: '私有化企业网盘 EFS-Cloud',
    category: '企业级产品 · 独立负责 0→1',
    desc: '面向政企与等保合规场景的私有化企业网盘，解决「文件集中管理 + 安全合规外发 + AI 知识检索」三类需求。独立负责产品定位、架构选型到开发测试全流程，并作为实习项目交付落地。',
    highlights: [
      { k: 'PRODUCT', v: '私有化部署 + 等保合规 + AI 提效的产品定位；覆盖工作台 / 文件空间 / 共享 / 管理后台' },
      { k: 'CORE', v: '秒传分片 / 版本管理 / 全站搜索 / 大压缩包异步在线解压，沉淀统一流式下载出口' },
      { k: 'SECURITY', v: 'DLP 敏感识别 + 外发审批 + 动态水印 + 全量审计；RAG 知识库与 OnlyOffice 协同' },
      { k: 'STACK', v: 'Go + Gin + GORM + PostgreSQL + MinIO + Redis / Vue3 + Vite + Pinia / Docker 私有化部署' },
    ],
    tags: ['产品 0→1', '私有化部署', '等保合规', 'AI 知识库'],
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
