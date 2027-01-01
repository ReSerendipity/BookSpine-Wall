# BookSpine-Wall

[![CI](https://github.com/ReSerendipity/BookSpine-Wall/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ReSerendipity/BookSpine-Wall/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

把 30 部中国经典书目按成书年代排成一面可浏览的 CSS 3D 书脊墙，点击任一本即以「手卷展开」读到封面、导读与原文节选，并可在年代轴、朝代筛选与画廊之间切换。

整个应用就是一个 `index.html`（约 3.43 MB）：CSS、JavaScript 与 30 幅封面全部内联，**零网络请求**，无需安装、无需构建、不联网也能双击打开。

![书架视图：居中聚焦《史记》，顶部为年代轴与朝代筛选](docs/assets/readme-shelf-20270101.jpg)

## 界面一览

**书架**：30 部书目按成书年代升序连排成横墙，选中项居中并前移放大为完整封面，背景主题色随书切换；顶部年代轴可拖动定位。

**展卷详情**：卷轴轴杆与马赛克溶解过渡，古籍竖排右翻、1956 年后横排左翻，`x/30` 翻页；26 部公版书各附 40–90 字原文节选与自撰导读。

![展卷详情：居中展示《史记》封面与导读，底部为翻页控件](docs/assets/readme-detail-20270101.jpg)

**朝代筛选**：顶部 7 段朝代标签（全部 / 先秦 / 汉魏六朝 / 唐宋 / 明清 / 现代 / 当代）筛选并重排书墙。

![选择「汉魏六朝」后，书墙与画廊仅保留该年代的 5 部书目](docs/assets/readme-shelf-filter-20270101.jpg)

**按年代画廊**：30 部书目以瀑布流卡片按年代呈现，点击卡片进入展卷。

![画廊视图：30 条按年代排列的书目卡片](docs/assets/readme-gallery-20270101.jpg)

**关于页**：版权与素材说明，附 30 幅封面缩略图。

![关于页：书脊经典标题、版权与素材说明](docs/assets/readme-about-20270101.jpg)

演示成片（1920×1080，38s）：[media/bookspine-demo.mp4](media/bookspine-demo.mp4)

## 快速开始

双击 `index.html` 即可。也可以从仓库根目录起一个本地静态服务：

```bash
python -m http.server 8000
```

| 操作 | 效果 |
|---|---|
| `←` `→` / 左右箭头 / 滚轮 | 翻阅书墙；详情页切换上一部 / 下一部 |
| `Enter` / `Space` / 点击居中封面 | 展卷进入详情；书脊与画廊卡片同样支持 |
| `Esc` /「合上」 | 回到书墙，并把焦点还给触发控件 |
| 顶部年代轴拖动或左右键 | 定位到最近年代的书 |
| 朝代标签（7 段） | 筛选并重排书墙；详情页暂时禁用，避免状态分叉 |
| 移动端左右滑动 | 书墙翻书；详情页切换书目，纵向滚动保持原生 |
| 「书架 / 画廊 / 关于」 | 切换视图 |

## 自定义与扩展

- **运行期 API**：`window.BookSpineWall`（`config` / `books` / `open` / `state`），可在控制台追加书目、覆盖参数与文案。
- **URL 参数**：`?filter=朝代`、`?book=序号或书名`、`?view=shelf|gallery|outro`，例如 `index.html?filter=唐宋&book=漱玉词`。
- **参数与文案层**：`CONFIG_DEFAULTS` / `STRING_DEFAULTS` 位于 `index.html` script 头部，支持用 `window.BOOKSPINE_CONFIG` 预注入深合并。

字段参考、硬编码去向、追加书目的封面通道与审定边界见 [docs/11_配置与扩展指南.md](docs/11_配置与扩展指南.md)。运行期追加只存在于当次会话内存，不入库；改动 `BOOKS` / `COVERS` 字面量仍需重走素材配对与许可审定。

## 内容与许可

- **30 部书目**：27 部公有领域原著 + 3 部当代「仅书目元数据」条目（只收书名、作者、年代、体裁，不含原文与演绎内容）。
- **30 幅封面**：20 幅取自克利夫兰艺术博物馆 Open Access 的 CC0 公版藏品（中国画 19 幅 + 公版照片 1 幅），逐条核对 `share_license_status=CC0` 并留来源链接；另 10 幅为本项目原创排版封面（书名 + 作者 + 朝代 + 印章）。
- **许可**：代码与 10 幅原创排版封面采用 [MIT](LICENSE)；20 幅公版图像按 CC0 / 公有领域注明。逐张署名与来源见 [docs/CREDITS.md](docs/CREDITS.md)。

古籍原文按《著作权法》公有领域口径收录并署名；现代点校本、注释本、译本、插画本与排印版式均未使用。封面为经审定的「公版画 / 原创排版封面」组合，并非视频原配对名画，界面内已逐条标注。

## 文档

- [docs/INDEX.md](docs/INDEX.md)：全部仓内文档索引
- [docs/11_配置与扩展指南.md](docs/11_配置与扩展指南.md)：CONFIG / STRINGS / URL 参数 / 运行期 API
- [docs/CREDITS.md](docs/CREDITS.md)：封面素材逐条署名
- [docs/06_素材通道与公版名画核对.md](docs/06_素材通道与公版名画核对.md) 与 [docs/08_配图配对已审定.md](docs/08_配图配对已审定.md)：CC0 核对表与 30 组配图审定结论
- [docs/10_审查与改进报告.md](docs/10_审查与改进报告.md)：代码审查、可达性与验证边界

版本变更与历史验收记录见 [docs/INDEX.md](docs/INDEX.md) 与 [_archive/INDEX.md](_archive/INDEX.md)。

## 开发与验证

仓库只需 Node.js（跑测试）与 Python（可选，起本地静态服务；页面本身纯静态）：

```bash
node --test tests/smoke.mjs
python -m http.server 8000
bash .githooks/pre-push origin HEAD
git diff --check
```

`tests/smoke.mjs` 仅使用 Node 内置模块，覆盖脚本语法、30 条书目与 30 张封面映射、零网络边界、CSP、动画常量、busy 事件计数与兜底、时间轴钳制、键盘状态守卫与配置层契约。CI 在 push / PR 时运行同一测试。

参与贡献请基于 `main` 分支提交，提交信息附 DCO `Signed-off-by`，不 force push；安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。

## English

**BookSpine-Wall** arranges 30 classic Chinese books into a browsable CSS 3D spine wall ordered by date. Click any spine to unroll a handscroll detail view with cover art, an original reading guide and, for 26 public-domain titles, a short excerpt; switch between the shelf, a chronological gallery and an about view, and narrow the shelf by dynasty or the interactive timeline.

The whole app is a single offline `index.html` (~3.43 MB) with all CSS, JavaScript and cover images inlined — zero network requests. Open it directly in a browser, or run `python -m http.server 8000`. Runtime customization is available through URL parameters (`?filter=`, `?book=`, `?view=`), `window.BOOKSPINE_CONFIG` and `window.BookSpineWall`; see [docs/11_配置与扩展指南.md](docs/11_配置与扩展指南.md) (Chinese).

Code and the 10 original typographic covers are MIT-licensed ([LICENSE](LICENSE)); the 20 public-domain/CC0 artworks from the Cleveland Museum of Art are credited per image in [docs/CREDITS.md](docs/CREDITS.md). Run `node --test tests/smoke.mjs` to verify the build.
