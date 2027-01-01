# REVISION_LOG（自进化修订记录）

> 本文件由自进化协议维护：每次更新根 `AGENTS.md` 后追加一行，不删不改历史行。
> 路径优先 `local/agents/REVISION_LOG.md`；存量 `docs/agents/REVISION_LOG.md` 视为历史分片。
> 顶部「自进化版本」必须与最后一行版本对应；有 `scripts/check_revision_log.py` 的仓继续用机械闸。

| 自进化版本 | 日期 | 触发原因 | 更新内容摘要 | 对应项目版本 | 已校验 |
| :---: | ---------- | --- | --- | :---: | :-: |
| v1.0 | 2027-01-01 | D6 只读治理审查整改：同步仓库已公开后的结构与状态 | 头部日期升至 2027-01-01；§4 补 `node --test tests/smoke.mjs`、`git diff --check` 并注明 pre-push 已接线；§5 改写为公开仓现状（`ci.yml` smoke job、ruleset `governance-baseline` + `tag-protection-v`、`dependabot.yml`、`.coderabbit.yaml`、`SECURITY.md` PVR=true、`CODE_OF_CONDUCT.md`、`core.hooksPath=.githooks`）；§7 索引补 `docs/11`、`docs/CREDITS.md`、`local/agents` 两份台账并把旧日期按 git 最后提交日校正；§8 补台账写入约定与存量 `docs/agents/**` 认定 | —（distribution=none） | 是 |
