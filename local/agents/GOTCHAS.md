# GOTCHAS（坑点台账）

> 本文件由自进化协议维护：每次踩坑 / 修 bug 后追加到表尾，不删不改历史行。
> 路径优先 `local/agents/GOTCHAS.md`；存量 `docs/agents/GOTCHAS.md` 视为历史分片。
> 不得写密钥 / token / 口令 / 连接串；限制级内容只写指路，不摘正文。

| # | 坑点标题 | 触发场景 | 现象/报错 | 正确做法 | 首次发现日期 |
|---|---|---|---|---|---|
| 1 | 台账被父目录级 ignore 挡住，`!` 反包含写了不生效 | 本仓 `.gitignore` 原为 `docs/agents/`，按 ledger-gate 要求往台账补行后执行 `git add` | `git check-ignore -v` 仍命中 `docs/agents/`，`git add -n` 报 paths are ignored；台账长期只存在于本机，远端无该文件 | 按 ADR-0019 改四段式：`/local/*` → `!/local/agents/` → `/local/agents/*` → `!/local/agents/GOTCHAS.md` → `!/local/agents/REVISION_LOG.md`；验收以 `git add -n` 成功为准，且同目录 `.ledger-baseline.json` 等内部件必须仍被忽略 | 2026-11-12 |
| 2 | 仓内 pre-push 的「local/ 误跟踪」断言与 ADR-0019 冲突 | 按 ADR-0019 把两份台账纳入版本控制后，本仓 .githooks/pre-push 第 30 行的双 -e 例外不含台账 | 该断言会 FAIL 拒绝推送；本仓当前 core.hooksPath 未设置，钩子尚未接线，所以这次推送侥幸没被拦——一旦接线即判红，属潜伏不一致 | 在本仓写法（grep -v -e ... -e ...）上追加 -e '^local/agents/(GOTCHAS|REVISION_LOG)\.md$'，与 BookSpine-Wall 之外的 MirrorDuo / OrbitCube 同批对齐；其余 local/** 仍判误跟踪（现状：`core.hooksPath=.githooks` 已接线，pre-push 已改为不含分组的 BRE 例外；本行保留为历史，见 #3） | 2026-11-12 |
| 3 | BRE 里写 `(a|b)` 是字面量不是分组选择，导致 `grep -v -e` 例外永不匹配、门禁挡住合法推送 | 本仓 `.githooks/pre-push` 第 30 行用 `grep -v -e pat1 -e pat2` 的 BRE 写法；按 ADR-0019 追加台账例外时写成 `-e '^local/agents/(GOTCHAS|REVISION_LOG)\.md$'` | 接线 `core.hooksPath=.githooks` 后 `FAIL 误跟踪 local/ 内容（§13.1）: local/agents/GOTCHAS.md`，而 MirrorDuo 同批改动却通过——差别只在它用的是 `grep -vE` | 要么整行改 `grep -vE` 并保留分组选择，要么按本仓 BRE 风格拆成两条不含分组的模式：`-e '^local/agents/GOTCHAS\.md$' -e '^local/agents/REVISION_LOG\.md$'`。验收不能只看改没改，必须实际跑一次钩子（`git push --dry-run` 会执行 pre-push 且不写远端） | 2026-11-12 |
| 4 | `.gitignore` 行内注释让整条规则失效，`/local/` 与 `AGENTS.md` 两条规则形同虚设 | 整改时按模板核对 `.gitignore`，原第 2-3 行为 `/local/      # 仅本地容器（§13.1）` 与 `AGENTS.md    # §7 家族…` | git 把整行（含空格与 `#` 注释）当作匹配模式，规则不命中：`local/newfile.md`、`local/agents/NEW.md` 都不被忽略，`AGENTS.md` 只靠下方裸规则兜底；四段式反包含也缺失 | 注释必须独占一行；按 `gitignore.template` 写四段式（`/local/*` → `!/local/agents/` → `/local/agents/*` → 两条 `!` 反包含）。改完用 `git check-ignore -q --no-index` 逐条验正反例：local 其他文件被忽略、两份台账不被忽略、`AGENTS.md` 被忽略、`docs/README.internal.md` 仍被忽略 | 2027-01-01 |
| 5 | `git check-ignore -v` 对反包含命中也返回 0，易把两份台账误判为「被忽略」 | 验收 `local/agents/GOTCHAS.md`、`REVISION_LOG.md` 是否被反包含放行时执行 `git check-ignore -v --no-index -- <path>` | 输出会打印 `!.gitignore:8:!/local/agents/GOTCHAS.md` 且退出码为 0，看着像「已忽略」；实际是反包含命中、文件并未被忽略 | 用 `git check-ignore -q` 看退出码（0=被忽略，1=未被忽略）；或用 `git ls-files --others --exclude-standard` / `git status --porcelain --ignored` 交叉确认；`-v` 只用来定位最后一条匹配模式（`!` 开头即反包含） | 2027-01-01 |
