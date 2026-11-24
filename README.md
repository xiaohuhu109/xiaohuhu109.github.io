# DHL 个人作品集 · 3D 储物柜版

基于开源项目 [qzz0518/locker-folio](https://github.com/qzz0518/locker-folio)（MIT 许可代码）改造。视觉创意来自小红书博主 momo 的 Locker 网站，出处链接常驻页面左下角，二次分发请勿移除。

## 本地运行

```bash
cd D:\my\个人网站\locker-folio
npm run dev
```

如果 `npm run dev` 提示 `vite 不是内部或外部命令`（本机 npm 未生成 .bin 软链），用这条：

```bash
cd D:\my\个人网站\locker-folio
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5180
```

然后浏览器打开 `http://localhost:5180`（或终端显示的地址）。

## 交互

- **开场**：加载 → 揭幕 → 相机从柜体左前上方旋正推近 → 中间门打开 → 物件依次入场 → 自动聚焦到近景
- **四个入口**：顶部导航 `ABOUT / SKILLS / SELECTED WORK / CONTACT`，或点击柜内对应物件；点击后镜头局部推近偏转，再滑出内容浮层
- **SELECTED WORK**：点任意文件夹进入四大项目，用左右箭头 / 键盘方向键 / 拖拽横滑切换，纯文字展示
- **关闭**：右上角 ×，镜头退回稳定机位
- **降级**：无 WebGL / Save-Data / 低性能设备自动走静态首屏，导航和浮层仍可用；`prefers-reduced-motion` 下动效归零

## 内容维护

全站文案与数据在 `src/data/content.ts`：

| 区块 | 位置 | 说明 |
|---|---|---|
| 站点名 / 年份 | `SITE` | 当前 `DHL / 2027` |
| 个人工牌 | `ABOUT` | 姓名、届别、专业、求职方向等，**多处待填写** |
| 技能三卡 | `SKILLS` | 产品策划 / UI视觉 / 内容运营+开发 |
| 四文件夹 | `FOLDERS` | 名称与配色 |
| 四大项目 | `PROJECTS` | 点开后的纯文字横滑内容 |
| 联系便签 | `SEED_NOTES` | 邮箱 / 微信 / 简历，**待填写** |

### 待补真实信息

姓名、邮箱、微信（二维码）、简历 PDF、GitHub 链接——目前都是醒目占位符。拿到后集中替换 `ABOUT`、`SEED_NOTES` 即可。

### 素材替换

`public/assets/` 下是开源项目的替代素材（打字机、吉他、贴纸图集、拍立得等 webp）。要换成自己的，保持同名替换即可；项目封面/作品图当前未被新的纯文字面板使用。

### 配色

- 柜体：`src/scene/materials.ts` 的 `PALETTE`（现为薄荷绿 + 马卡龙）
- 页面纸白：`src/styles/global.css` 的 `--paper` / `--paper-warm`
- 灯光：`src/scene/LightsAndShadows.tsx`

## 构建与部署

```bash
node node_modules/typescript/bin/tsc -b   # 类型检查
node node_modules/vite/bin/vite.js build  # 产物在 dist/
```

`dist/` 可直接部署到 GitHub Pages / Vercel。
