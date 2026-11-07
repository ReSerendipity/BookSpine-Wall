# 02 · GitHub 检索、本地文档核查与「轮子」判定报告

- 检索日期：2026-11-07
- 输入：步骤 1 得出的视频核心特征（3D 书脊墙 / 年代时间轴 / 朝代筛选 / 手卷展开 / 竖排右翻与横排左翻 / 按年代画廊 / 30 部经典 + 30 幅公版名画）
- 输出：GitHub 候选仓库清单、本地文档可用资产、**是否需要自主开发的明确判定**

---

## 1. 检索方法（可复现）

| 渠道 | 具体方式 | 备注 |
|---|---|---|
| GitHub REST API | `GET https://api.github.com/search/repositories?q=...&sort=stars&per_page=8` | 未认证，search 限额 10 次/分钟；第 7、8 次返回 403，窗口重置后补跑，最终 10 组关键词全部取得结果 |
| GitHub 仓库元数据 | `GET /repos/{owner}/{repo}` | 核验 stars、语言、license、topics、最后推送时间 |
| GitHub 源码/目录 | `GET /repos/MengTo/threeui/contents/src/shaders/bookshelf`、`/readme` | 目录与 README 取回成功；`bookshelfRenderer.js` 单文件直取两次超时（HTTP 000 / 25s、30s），故该组件的功能描述以本地文档已验收记录为准 |
| GitHub 网页搜索 | `github.com/search?q=...&type=repositories` | 补查中文词与精确短语（不受 API 限额影响） |
| 网页搜索 | 关键词 `"书脊经典" 网页 3D书架 手卷 画廊 Claude` | 查原作品是否公开源码 |
| 本地文档 | `C:\Users\Doro\Desktop\审美灵感站点免登录免费权益实测与成品报告.md`（36,459 字节，429 行） | 步骤 3 条件渠道 |

环境经验（与本地文档 §7 一致）：Windows 下 `curl` 打 GitHub API 需带 `--ssl-no-revoke`，否则 `CRYPT_E_NO_REVOCATION_CHECK`；`raw.githubusercontent.com` 直取不稳定，改用 `api.github.com/repos/.../contents/<path>` + `Accept: application/vnd.github.raw`。

---

## 2. 关键词与命中情况

| # | 关键词 | 命中仓库数 | 结论 |
|---:|---|---:|---|
| 1 | `3d bookshelf three.js` | 12 | 有 3D 书架 demo，星数极低 |
| 2 | `interactive bookshelf webgl` | 2 | 2 个交互式 3D 书架 |
| 3 | `book spine wall css` | **0** | 无「书脊墙」实现 |
| 4 | `virtual bookshelf web` | 56 | 全是藏书管理 CRUD（Flask / React / localStorage），无 3D 视觉 |
| 5 | `handscroll web three.js` | **0** | 无「手卷展开」实现 |
| 6 | `书脊经典` | 3 | 3 条均无关（书单仓库、x86 教程、无关个人仓），**未找到原作品源码** |
| 7 | `3D书架 网页` | **0** | 中文语境无结果 |
| 8 | `bookshelf timeline gallery` | **0** | 无「年代轴 + 画廊」组合实现 |
| 9 | `book wall interactive threejs` | **0** | 无「交互书墙」实现 |
| 10 | `vertical chinese typography web` | 2 | W3C 报告、CNC 手写绘图机，均不相关 |
| 11 | 网页搜索 `"book spine" bookshelf` | 10 条前端/工具 | 主体是书脊 OCR/识别（Python），仅 2 个前端书脊项目 |
| 12 | 网页搜索 `书脊 书墙 3D` / `书墙 交互` | **0 / 0** | 中文组合词无结果 |
| 13 | 网页搜索 `"书脊经典" 网页 3D书架 手卷 画廊 Claude` | 5 条 | 全是 3D 素材/书脊图片素材站，无代码项目 |

**结论（步骤 2）**：GitHub 上**不存在与视频呈现效果一致、可直接复用的完整实现方案**。存在若干「3D 书架 / 书脊」局部相关仓库，但没有一个同时具备书脊连排成墙、年代时间轴、朝代筛选、手卷展开、竖排右翻/横排左翻双版式、按年代画廊、中文经典 + 公版名画内容体系。

---

## 3. 匹配度较高的仓库清单

按「与视频的功能、实现逻辑、视觉效果」三维评估。星数/许可/技术栈均为本次 API 实读值。

| 仓库 | 地址 | Stars / 许可 | 核心功能 | 技术栈 | 匹配度 | 不可直接复用的原因 |
|---|---|---|---|---|---|---|
| mintdotgg/bookshelf（README 名为 **Side One**） | https://github.com/mintdotgg/bookshelf | ★96 / **无 license** | Three.js 黑胶唱片目录：一整柜封套浏览，拖拽/滚轮/方向键/Home/End 浏览，把封套拉到前面平铺检视，展开唱片信息与曲目，完整「抽出—检视—归位」动画与碰撞避让 | TypeScript · Three.js · WebGL · Web Audio | **中（实现逻辑最高）** | 主题是黑胶唱片而非中文古籍书墙；README 实读证实是唱片柜与唱盘，无书脊题签、无年代轴/朝代筛选、无竖排、无画廊；**无开源许可，法律上不可直接取用** |
| GithubAnant/bookshelf | https://github.com/GithubAnant/bookshelf | ★4 / 无 license | Side One 的性能优化 fork：draw call 减少 27%、合并网格、优化 raycasting | TypeScript · React · Three.js · WebGL | 中（偏低） | 同上；主题与非许可问题不变 |
| MengTo/threeui | https://github.com/MengTo/threeui | ★7,141 / **MIT** | 开源 ThreeUI Community 组件目录；`src/shaders/bookshelf/` 实读含 `BookshelfScene.tsx`、`bookshelfRenderer.js`、`three165/`，为**可拖拽旋转的 3D 书架**，支持拿起书本→翻开→跨页阅读→放回 | HTML · React · Three.js(r165) · WebGL · GLSL | **中高（许可证最干净、组件最完整）** | 是「多层书架 + 单本翻阅」，不是「书脊连排成墙」；无年代时间轴、朝代筛选、手卷展开、竖排/横排双版式、按年代画廊、中文经典内容体系；需 ESM 打包与 33 个隐藏 DOM 节点，集成税重 |
| elishacoad/3d-bookshelf | https://github.com/elishacoad/3d-bookshelf | ★0 / **MIT** | 同一个交互式 3D 书架分别用 CSS 3D 与 WebGL 实现两遍，对比两种技术路线的成本 | TypeScript · React · Three.js · CSS 3D | 中（技术路线参考） | 是技术对照实验，无内容、无年代体系、无展卷与画廊；星数 0、未验证生产可用 |
| nuffertaylor/bookshelf-ts-site | https://github.com/nuffertaylor/bookshelf-ts-site | ★15 / 无 license | 用户贡献**书脊图片**到数据库、创建个人虚拟书架 | TypeScript · React（2026-10-28 仍在更新） | 低中 | 2D 书脊拼排/UGC 数据库，无 3D、无展卷、无年代轴、无中文版式 |
| brittanyrw/bookish-shelf | https://github.com/brittanyrw/bookish-shelf | ★0 / 无 license | 纯 CSS + 书脊图片的书架 | SCSS | 低 | 静态小 demo，2020 年后未更新 |
| AllenCaoo/Bookshelf-3D | https://github.com/AllenCaoo/Bookshelf-3D | ★0 / 无 license | three.js 3D 作品集（Portfolio） | JavaScript · Three.js | 低 | 作品集外壳，非书籍内容产品 |
| peterbamuhigire/Ogma-Library | https://github.com/peterbamuhigire/Ogma-Library | ★1 / 无 license | Windows/macOS 桌面 PDF 库管理 + 3D 虚拟书架 + AI 荐书 | C# | 低 | 桌面应用，非网页前端 |

补充：`virtual bookshelf web` 命中的 56 个仓库（★8 及以下）均为 Goodreads 式书单/评分 CRUD 应用，无 3D 视觉，不纳入高匹配清单。

### 2.1 可复用性分层

- **可直接取用的成品方案**：无。
- **可作技术基座的可复用组件**：`MengTo/threeui` 的 bookshelf（MIT，唯一许可干净且交互完整）；`elishacoad/3d-bookshelf`（MIT，CSS 3D vs WebGL 选型参考）。
- **只能读思路、不能取码**（无 license）：`mintdotgg/bookshelf` 的「陈列 → 抽出 → 平铺展开 → 归位」状态机与动效编排，是本次检索中与视频**实现逻辑最像**的一份参考。
- **原作品源码**：未找到。视频自述「代码全部由 Claude 编写」，网页搜索与 GitHub 均无「书脊经典」开源仓库，推断为作者未开源的演示作品。

---

## 4. 步骤 3 · 本地文档核查

由于 GitHub 未找到可直接复用的完整方案，按指令转查本地文档 `审美灵感站点免登录免费权益实测与成品报告.md`。该文件是 2026-10-26~27 实测 + 2026-11-06 两批补充复核的成品报告，共 12 节、429 行。

### 4.1 与书墙直接相关的现成实现（确实存在）

| 位置 | 内容 | 可用性 |
|---|---|---|
| §1 成品清单 | `C:\Users\Doro\Documents\Qoder\2026-10-26\9a21249d\sites\04-sylva-threeui.html`，**4,101,960 字节**，可交互 3D 订阅站；第三屏 = `src/shaders/bookshelf/` + `three165/OrbitControls.js`，**可拖拽旋转的 3D 书架** | 本地已有成品文件，可直接打开复用/参考 |
| §1 04 内部构成 | 4 个 `<template>`、4 个 `<canvas>`、three r149 内联 2 份 + r165 内联 1 份；全部内联 CSS/JS，**零网络请求** | 单文件离线交付的现成范式 |
| §3 推荐指数 | ThreeUI ★★★★★，「唯一给可运行代码的，且 MIT 可合法内联。成品里那座能按住转、能翻开读跨页的 3D 书架」 | 明确许可干净 |
| §4.3 交互七步链路 | `test-flow.js` 全绿：拿起→进入可读→翻开(Title page)→下一页(Intent·Plate)→放回中「拿起」置灰(busy=true)→放回完成→第二次拿起→Esc→放回完成；**console 错误 0** | 书架交互状态机的已验证实现 |
| §4.5 渲染验证 | 拖拽后截图字节差 264,888；`WebGL2RenderingContext`；`THREE.REVISION = 149`（书架 r165） | 可复用的验证方法 |
| §5 构建方式 | `vendor/build-shelf.js` 把 bookshelf 的 5 个 ESM 模块打成 classic 脚本（2.39 MB）；`vendor/build04.js` 合成单文件；重跑命令 `node vendor/build-shelf.js && node vendor/build04.js` | 现成构建链 |
| §5 四个集成坑 | ① 整页落地页需只截 `<main class="hero">`；② 整行删 `import` 会连带删命名导入 → 需抽名注入 `const {…} = THREE`；③ bookshelf 渲染器依赖 **33 个隐藏 DOM 节点**，缺一即 `Cannot set properties of null`；④ 状态闸门只能用 `onModeChange("detail"/"shelf")`（动画结束触发），不能用 `browseUi.inert`（动画开始即翻转） | 可直接继承的踩坑经验 |

### 4.2 文档内的其他可用工具与参考案例

- **可复制组件库**：Uiverse.io（★★★★★，免登录复制 HTML/CSS/React，GitHub `uiverse-io/galaxy`）、HyperUI（★★★★☆，MIT Tailwind 组件）——适合做筛选条、按钮、卡片等外围 UI。
- **审美灵感画廊**：Lapa Ninja（全页截图 + 滚动录屏 + 字体/配色元数据）、SiteInspire（四维风格筛选）、60fps.design（2,140 个微交互动效）、The FWA（叙事型 3D/动效）、fontinlogo.com（字体反查）——用于版式与动效参考，**均不给代码**。
- **验收方法**：`verify-sites.js` 14/14 全绿、`verify-04.js` 三视口控制条可见性、`test-flow.js` 七步链路；「用截图字节差判断 WebGL 是否真在渲染」（`canvas.toDataURL()` 在 WebGL 下恒为空白，判据无效）。
- **合规提示**：Refero DESIGN.md 是反向提取的第三方规格，数值可用、商标与图形资产不可复用；Lapa Ninja 截图版权归原主。

### 4.3 本地文档方案的差距

文档里的 04 页书架是「**多层木质书架 + 鼠标拖拽旋转 + 单本拿起翻阅跨页**」，视频里是「**书脊连排成一面横墙 + 年代时间轴 + 朝代筛选 + 选中居中前置 + 手卷展开 + 竖排/横排双版式 + 按年代画廊 + 30 部经典/30 幅公版名画**」。两者同属「3D 书籍可视化」，但布局规则、信息架构、内容体系与动效语言均不同。04 页还是 4.0 MB 单文件、内联 3 份 three 运行时、依赖 33 个隐藏 DOM 节点，属于**重组件集成**，不是拿来即用的书墙。

---

## 5. 步骤 4 · 是否已有「可直接使用的现有成熟实现方案」

### 5.1 判定标准（五条须同时满足）

| # | 判据 | 说明 |
|---:|---|---|
| 1 | 视觉形态一致 | 书脊连排成横墙、选中项居中前置放大、题签竖排 |
| 2 | 核心交互一致 | 年代轴 + 朝代筛选 + 翻阅 + 展卷 + 合上 + 画廊 |
| 3 | 内容体系一致 | 30 部中文经典 + 30 幅公版名画、竖排右翻/横排左翻双版式 |
| 4 | 许可与工程可用 | 明确开源许可（MIT 等）、可直接运行、无需大规模改造 |
| 5 | 成熟度 | 非 0 星实验品，有可验证的交互/验收记录 |

### 5.2 逐渠道核查结果

| 渠道 | 是否存在 | 证据 |
|---|---|---|
| GitHub 完整方案 | **否** | 10 组 API 关键词 + 3 组网页搜索 + 1 组网页搜索原作品名；书脊墙/手卷/年代画廊/中文组合词命中数均为 0；最接近者主题为黑胶且无 license |
| GitHub 组件级基座 | 部分有 | `MengTo/threeui` bookshelf（MIT，★7,141）、`elishacoad/3d-bookshelf`（MIT） |
| 本地文档完整方案 | **否** | 04 页是多层 3D 书架，与视频书墙形态不同 |
| 本地文档组件与经验 | 部分有 | 04 页成品 + ThreeUI bookshelf 源码 + 构建链 + 四个集成坑 + 七步验收 |
| 原作品源码 | **否** | GitHub 与网页搜索均无「书脊经典」项目 |

### 5.3 结论

> **确认：现有两个渠道均未找到「可直接使用的现有成熟实现方案」，需要自主开发实现书墙完整方案。**

限定说明（避免过度结论）：
- 判定的是**完整方案层面**；并非「完全没有可复用代码」。允许把 `MengTo/threeui` 的 `bookshelf` 作为 3D 渲染基座（MIT，许可干净），或把 `mintdotgg/bookshelf` 的状态机作为只读参考（无 license，不取码）。
- 继承本地文档已验证的经验（打包方式、33 个隐藏 DOM 节点、`onModeChange` 状态闸门、截图字节差验证法、零网络请求单文件交付），可显著降低自研风险。

### 5.4 缺口矩阵（需求点 × 现有轮子）

| 需求点 | GitHub 候选 | 本地文档方案 | 需自研 |
|---|---|---|---|
| 书脊连排成横墙 + 差异化书脊 | 无（仅 CSS 静态小 demo） | 无 | **是（P0）** |
| 选中项 Z 轴前置放大 + 封面翻转 | Side One 类似（封套拉前） | 04 页「拿起」类似 | **是（P0）** |
| 年代时间轴（1100 BCE–2100）+ 朝代筛选 | 无 | 无 | **是（P0）** |
| 手卷展开 / 卷轴合起 + 像素溶解 | 无 | 无 | **是（P0）** |
| 竖排右翻 / 横排左翻双版式（1956 分界） | 无 | 无 | **是（P0）** |
| 按年代的画廊（masonry 名画拼贴） | 无 | 无 | **是（P1）** |
| 30 部经典 + 30 幅公版名画数据与版权标注 | 无 | 无 | **是（P0）** |
| 主题背景色联动、印章、超大序号、自定义光标 | 无 | 部分视觉参考（Uiverse / Lapa Ninja） | **是（P1）** |
| 3D 书籍渲染与相机控制 | ThreeUI bookshelf（MIT） | 04 页已集成并验收 | 可复用基座 / 或 CSS 3D 自研 |

---

## 6. 附：检索产物文件

`outputs/gh_q1..q9.json`、`outputs/gh_q21..q24.json`（API 原始结果）、`outputs/repo_*.json`（仓库元数据）、`outputs/readme_mintdotgg.md`（Side One README 实读）、`outputs/threeui_bookshelf_dir.json`（ThreeUI bookshelf 目录清单）。

---

## 7. 下一步

按指令进入步骤 5：**在启动自主开发之前**，先对书墙的布局规则、交互逻辑、视觉呈现细节、核心功能要求做深度拆解，产出开发需求规格说明 → 见 `03_书墙开发需求规格说明.md`。**本报告与规格说明均不含实现代码，未启动任何开发工作。**
