# Codex Session Finder 设计说明

日期：2026-06-08

## 决策

做一个只运行在 localhost 的 Codex Session Finder。

这件事值得做，因为 Codex Desktop 现在确实存在历史会话发现能力的缺口：侧边栏和内置搜索可能看不到较旧的本机会话，但底层 thread 数据还在本机磁盘里。这个产品不应该和 Codex App 竞争，它只负责把本地历史重新变得可发现。

## 问题

Codex App 已经不只是一个临时聊天工具。很多调试过程、实现决策、研究结果、产品规划和旧 thread id 都沉淀在 session 里。现在 Desktop 的侧边栏和搜索更像一个 recent window，不适合承载长期工作记录。

实际问题不是“找回某一个旧聊天”这么简单，而是：

- 我可能不记得标题。
- 我可能不记得准确关键词。
- 我可能只记得项目、时间段或大概主题。
- 我需要先浏览旧工作，看到内容后才能想起来。

所以，只靠 chat 里问 Codex，或者只做一个 TUI 查询工具，都不够。主体验应该是可浏览的 Web UI，加上搜索和筛选。

## 证据

`openai/codex` 里的公开证据：

- `#25761`：Codex Desktop 左侧栏只显示大约 50 条 conversation，导致旧项目聊天消失。
- `#23825`：项目侧边栏只显示 first recent page 里的 threads，但 app-server pagination 可以返回更多。
- `#26634`：项目侧边栏和搜索会漏掉较旧的 `notLoaded` 本地项目 threads，但已知 thread id 仍然可以读。
- `#16672`：有人明确提出需要跨 thread title 和 conversation content 的全局搜索。

第三方证据：

- `nClear/codex-wake` 已经做成了一个非官方 macOS 工具，用来浏览、搜索、wake、移动和备份本地 Codex chats。
- Codex Wake 读取的数据源包括 `~/.codex/state_5.sqlite`、`~/.codex/session_index.jsonl` 和 `~/.codex/sessions/**/*.jsonl`。

这台机器上的本地证据：

- `state_5.sqlite`：检查时共有 763 条 threads，其中 716 条 active threads，覆盖 131 个不同 cwd。
- `~/.codex/sessions`：有数百个 JSONL transcript。
- 一些单独项目根目录下的 active threads 数量已经足够超过一个小 recent-window UI 的舒适范围。

## 产品定位

一句话定位：

> 一个本地只读的 Codex 历史浏览器，用来找回 Desktop 侧边栏看不到的旧工作。

不做这些：

- 不做 Codex 替代品。
- 不做 Codex 手机客户端。
- 不做远程控制 bridge。
- v1 不做 metadata 修复工具。
- v1 不做备份和恢复管理器。

## 和 Flowmote 的关系

Flowmote 对这个项目有参考价值，但不是代码底座，也不是产品形态。

Flowmote 值得借鉴的地方：

- local-first 叙事：Codex 和 workspace 访问都留在用户自己的 Mac 上。
- thread/project 心智：project、session、handoff 都是一等对象。
- deep link 经验：Flowmote 处理过 `codex://threads/<threadId>` 这类桌面 continuation。
- 安全表达：要说清楚哪些数据留在本地，工具能访问什么。

Flowmote 不适合直接复用：

- 它是 Expo / React Native，主要面向手机和 mobile web。
- 它的核心价值是从手机远程控制 Codex，而官方 mobile Codex 已经削弱了这个方向。
- 这个产品是桌面浏览器里的搜索和浏览界面，不是手机控制台。

## 推荐形态

做一个独立的 localhost Web UI，再配一个很小的 CLI launcher。

示例命令：

```fish
codex-session-finder
```

预期行为：

- 启动一个绑定到 `127.0.0.1` 的本地服务。
- 打开 `http://127.0.0.1:<port>`。
- 以只读方式读取 Codex 本地数据。
- 构建或刷新本地搜索索引。

## 核心 UX

第一屏应该是搜索优先，不是聊天优先。

主要区域：

- 顶部搜索框。
- 左侧 project / cwd 筛选。
- 中间结果列表。
- 右侧详情预览，或者完整详情面板。

结果卡片展示：

- thread title 或生成的 fallback title。
- project / cwd。
- 最后更新时间。
- 第一条用户消息片段。
- 有 query 时展示命中片段。
- tags / topics。
- thread id。
- 源文件路径。

详情视图展示：

- session metadata。
- 前几轮对话。
- 后几轮对话。
- transcript 命中片段。
- 复制 thread id、cwd、JSONL path，以及可能的 Codex deep link。

## 数据源

只读数据源：

- `~/.codex/state_5.sqlite`
- `~/.codex/session_index.jsonl`
- `~/.codex/sessions/**/*.jsonl`
- `~/.codex/archived_sessions/**/*.jsonl`
- `~/.codex-global-state.json`，只在需要 sidebar / project hints 时读取

应用必须能容忍局部漂移：

- DB 里可能有 thread record，但没有对应 JSONL 文件。
- JSONL 文件可能存在，但 DB row 不完整。
- `session_index.jsonl` 可能比 `sessions/**/*.jsonl` 不完整。
- 有些 threads 可能是 archived 或 not loaded。

## 索引

v1 索引字段：

- `threadId`
- `title`
- `cwd`
- `status`
- `archived`
- `createdAt`
- `updatedAt`
- `jsonlPath`
- `firstUserMessage`
- `lastUserMessage`
- `assistantPreview`
- `matchedSnippets`
- `tags`

搜索覆盖：

- title
- cwd / project path
- 用户消息
- assistant 消息
- 合理范围内的 tool output 摘要
- transcript 内容里的文件路径和命令

tagging 先做确定性规则：

- 路径关键词：`brain`、`sealos`、`toolrelay`、`flowmote`、`codex`、`github`、`xhs`、`wechat`
- 内容关键词：`卖课`、`Vibe Coding`、`Codex UI`、`sidebar`、`state_5.sqlite`、`GitHub`、`PR`、`deploy`、`软著`
- 时间桶：today、this week、this month、older

v1 不需要 LLM 生成摘要。以后可以把它作为可选的本地 / 离线 enrichment 步骤。

## 架构

```text
Codex 本地文件
  state_5.sqlite
  session_index.jsonl
  sessions/**/*.jsonl
  archived_sessions/**/*.jsonl
        |
        v
只读 adapters
        |
        v
Normalizer / merger
        |
        v
本地搜索索引
        |
        v
localhost UI
  search
  filters
  preview
  copy/open actions
```

建议实现栈：

- Next.js 或 Vite React 做 localhost UI。
- Node.js backend route handlers 或本地 server code 读取文件系统和 SQLite。
- 对 `state_5.sqlite` 使用只读 SQLite connection。
- 在工具自己的 data directory 下放一个小的 file-backed cache，不写进 `~/.codex`。

## 安全模型

默认安全姿态：

- 只读访问 Codex 数据。
- 不做网络同步。
- 不做 telemetry。
- 只绑定 `127.0.0.1`。
- v1 不写入 `~/.codex`。
- 默认不暴露到局域网。

v1 明确不做的动作：

- 通过编辑 metadata wake 旧聊天。
- 在项目之间移动 threads。
- trim 或 branch transcripts。
- 恢复 backups。
- 删除或归档 chats。

这些能力必须等 backup / restore 和并发写入规则设计清楚后，再作为后续功能考虑。

## 方案对比

### TUI

适合快速查一个已知关键词。

但当用户忘了关键词、标题或项目时，TUI 不适合浏览和识别旧上下文。它可以是辅助入口，不应该是 v1 的主产品。

### localhost UI

最适合浏览、识别、筛选和预览，和这个痛点最匹配。

### Codex plugin 或 skill

可以作为后续集成，但不适合做主产品。skill 仍然要求用户记得自己应该问什么；plugin 目前也没有一个稳定的 Codex Desktop sidebar / search UI extension point。

### Codex Wake

Codex Wake 强烈证明了问题存在。它也提示了一个风险：一旦产品加入 wake / move / trim / restore，就变成了 metadata editor，需要承担更高的安全责任。这个项目应该从更窄、更安全的只读范围开始。

### pi-web

适合作为本地 session browser 形态参考。不要复制它的 agent-control scope。这个项目是 history finder，不是 running agent control plane。

## v1 验收标准

第一版可用的标准：

- 一个命令可以启动 localhost UI。
- UI 能展示比 Codex Desktop sidebar 更完整的本地 Codex sessions。
- 搜索能通过内容关键词找到 Codex App 搜索不到的旧 thread。
- 结果里有足够上下文，用户不用打开原始 JSONL 也能认出 session。
- 工具可以复制 thread id、cwd、JSONL path 和 title。
- 正常使用期间不修改任何本地 Codex 文件。
- server 默认绑定 `127.0.0.1`。

## 手动验收用例

用这些已知旧会话作为验收样本：

- 卖课 / Vibe Coding 人设 thread。
- Codex App UI 开源替代项目 thread。
- Codex sidebar / session visibility 诊断 thread。
- Flowmote 相关项目 threads。
- 最近的 Brain 或 Sealos 项目 thread。

预期结果：

- 每个样本都能通过一个粗略主题 query 和一个 project / cwd filter 找到。
- 每个详情预览都能展示足够内容，让用户确认它就是目标 session。

## 风险

Codex 私有存储格式变化：

- Codex 本地存储不是公开稳定 API。
- 缓解方式：隔离 adapters，并在某个数据源无法解析时展示 diagnostics。

transcript 数量太大：

- 全量 JSONL 搜索可能变慢。
- 缓解方式：建立 index cache，并按文件 mtime 增量更新。

敏感本地数据暴露：

- transcripts 里可能包含私有项目细节。
- 缓解方式：localhost-only、无 telemetry、无网络同步、默认不绑定 LAN。

局部索引带来的错误信心：

- 如果某个数据源失败，UI 可能看起来完整，但实际不完整。
- 缓解方式：展示 source counts 和 warnings，比如 DB threads、JSONL files、archived files 的数量对比。

## Superpowers 下一步

不要直接根据这份设计说明进入实现。

设计被接受后，下一步按 Superpowers 流程走 `superpowers:writing-plans`，把实施拆成：

1. 数据读取和 parser。
2. index schema 和 search。
3. localhost UI。
4. 安全和 diagnostics 面板。
5. 验收 fixtures 和浏览器检查。

implementation plan 还需要在写代码前确定初始 repo 位置和 package name。

