# Codex Session Finder PRD

日期：2026-06-08

## 1. 摘要

Codex Session Finder 是一个只运行在本机 `localhost` 的 Codex 历史会话浏览器。它以只读方式读取本机 Codex 数据，让用户找回 Codex Desktop 侧边栏和内置搜索不容易展示的旧会话。

产品的核心价值不是替代 Codex App，也不是控制正在运行的 agent，而是解决一个更窄的问题：当用户忘记标题、准确关键词、项目名或大概时间时，仍然可以通过浏览、筛选、搜索和预览重新识别旧工作。

v1 只做本地发现能力，不做 metadata 编辑、wake、move、trim、branch、backup、restore、同步或远程访问。

## 2. 背景与问题

Codex App 的本地 sessions 已经承载了大量长期工作记录，包括调试过程、产品判断、实现决策、研究结果、旧 thread id、部署排查、PR 处理和文档规划。

当前痛点是 Codex Desktop 的侧边栏更像 recent window，不适合浏览长期历史。用户经常遇到这些情况：

- 只记得一个模糊主题，例如“卖课”“Codex UI”“Flowmote”“sidebar”。
- 只记得项目路径或工作域，例如 `brain`、`sealos`、`toolrelay`、`flowmote`。
- 只记得大概时间段。
- 不记得准确标题或关键词，需要先浏览旧 sessions 才能想起来。
- 明知道本地数据还在，但 Codex App UI 侧边栏或搜索不容易把它显示出来。

这导致用户必须依赖临时问 Codex、手动翻 JSONL、查看 SQLite，或者尝试第三方工具。这里缺少一个可信、本地、只读、可浏览的 sessions finder。

## 3. 目标用户

### 主要用户

高频使用 Codex Desktop 的本机开发者，尤其是把 Codex sessions 当成长期工作记录的人。

典型特征：

- 同一台机器上有大量 Codex sessions。
- 经常跨多个项目工作。
- 需要回看旧决策、旧实现路径、旧 thread id 或旧研究材料。
- 对本地隐私和只读安全边界敏感。

### 次要用户

维护本机 Codex 工作流、技能、插件或工具链的人。他们需要快速确认某个历史 session 是否存在、属于哪个 cwd、对应哪个 JSONL 文件。

## 4. 产品目标

v1 的产品目标：

1. 让用户能看到比 Codex Desktop 侧边栏更完整的本地 Codex sessions。
2. 让用户可以用模糊主题、项目路径、时间、内容关键词找到旧 session。
3. 让用户在不打开原始 JSONL 的情况下确认某个 session 是不是目标。
4. 让用户可以复制 thread id、cwd、JSONL path 和 title，用于回到 Codex、交给 agent 或继续人工追踪。
5. 保证 v1 正常使用期间不修改任何 Codex 本地数据。

## 5. 非目标

v1 明确不做：

- 不做 Codex App 替代品。
- 不做聊天客户端。
- 不做手机 Codex 客户端。
- 不做远程控制 bridge。
- 不做 running agent control plane。
- 不做 Codex plugin 形态。
- 不做 skill-only 查询形态。
- 不做 metadata 修复工具。
- 不做 wake 旧聊天。
- 不做移动、删除、归档、trim 或 branch sessions。
- 不做 backup / restore 管理器。
- 不做云同步。
- 不做 telemetry。
- 默认不暴露到局域网。
- v1 不引入 LLM 自动摘要作为必需能力。

## 6. MVP 范围

### 6.1 启动方式

用户通过一个命令启动本地服务：

```fish
codex-session-finder
```

启动后：

- 服务绑定到 `127.0.0.1`。
- 打开或提示本地地址，例如 `http://127.0.0.1:<port>`。
- 只读读取 Codex 本地数据。
- 构建或刷新本地搜索索引。

### 6.2 本地数据读取

v1 读取这些数据源：

- `~/.codex/state_5.sqlite`
- `~/.codex/session_index.jsonl`
- `~/.codex/sessions/**/*.jsonl`
- `~/.codex/archived_sessions/**/*.jsonl`
- `~/.codex-global-state.json`，仅在需要 project/sidebar hints 时读取

读取要求：

- SQLite connection 必须使用只读模式。
- 正常使用期间不写入 `~/.codex`。
- 数据源解析失败时，UI 必须展示 diagnostics，不允许静默伪装成完整结果。
- DB、index、JSONL、archived JSONL 之间允许局部不一致。

### 6.3 Search Index

v1 为每个 session 建立统一索引记录：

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
- transcript 中的文件路径
- transcript 中的命令
- 合理范围内的 tool output 摘要

v1 tagging 使用确定性规则，不依赖 LLM。

### 6.4 浏览与筛选

UI 第一屏必须是搜索和浏览界面，不是聊天界面。

必须提供：

- 顶部全局搜索框。
- project / cwd 筛选。
- 时间筛选，至少支持 today、this week、this month、older。
- archived / active 筛选。
- 结果列表。
- session 详情预览。

结果卡片必须展示：

- title 或 fallback title。
- cwd。
- 更新时间。
- 第一条用户消息片段。
- 命中片段。
- tags。
- thread id。
- JSONL path。

### 6.5 详情视图

详情视图必须展示：

- session metadata。
- 前几轮对话。
- 后几轮对话。
- 搜索命中片段。
- 数据来源说明，例如来自 DB、session index、JSONL、archived JSONL。

详情视图必须提供复制动作：

- 复制 thread id。
- 复制 cwd。
- 复制 JSONL path。
- 复制 title。

如果能生成安全的 Codex deep link，可以作为可选复制项；不能依赖它作为 v1 核心路径。

### 6.6 Diagnostics

v1 必须有基本 diagnostics，让用户知道当前读取范围是否可信。

至少展示：

- DB threads 数量。
- session index records 数量。
- JSONL files 数量。
- archived JSONL files 数量。
- 成功合并后的 session 数量。
- 解析失败文件数量。
- 最近一次 index 刷新时间。
- 当前 Codex data path。

当某个数据源不可读或解析失败时：

- 搜索和浏览仍应尽量可用。
- UI 必须展示 warning。
- warning 要说明哪些结果可能缺失。

## 7. 用户故事

### Story 1：通过模糊主题找回旧 session

作为一个高频 Codex 用户，  
我想输入一个模糊主题词，  
以便找回我不记得标题的旧 session。

验收标准：

- 输入“卖课”可以返回相关历史 session。
- 输入“Codex UI”可以返回讨论 Codex UI 或开源替代方案的 session。
- 输入“sidebar”可以返回讨论 Codex App 侧边栏限制的 session。
- 结果必须显示命中片段，而不是只显示标题。

### Story 2：按项目路径缩小范围

作为一个跨项目工作的用户，  
我想按 cwd 或 project 筛选 session，  
以便只看某个项目下的历史工作。

验收标准：

- 可以筛选 `flowmote`、`brain`、`sealos`、`toolrelay` 等项目路径。
- 筛选后结果列表只显示匹配 cwd 的 sessions。
- 搜索词和 cwd filter 可以组合使用。

### Story 3：通过预览确认是不是目标 session

作为一个不确定关键词的用户，  
我想浏览 session 的前几轮、后几轮和命中片段，  
以便不用打开 JSONL 也能确认它是不是我要找的内容。

验收标准：

- 详情视图展示 session metadata。
- 详情视图展示前几轮对话。
- 详情视图展示后几轮对话。
- 有搜索词时，详情视图展示命中片段。
- 预览内容足以区分同一项目下多个相似 sessions。

### Story 4：复制 session 标识继续工作

作为一个需要继续追踪旧工作的用户，  
我想复制 thread id、cwd 和 JSONL path，  
以便把这些信息交给 Codex 或用于人工定位。

验收标准：

- 每个结果或详情页都能复制 thread id。
- 每个结果或详情页都能复制 cwd。
- 每个结果或详情页都能复制 JSONL path。
- 复制成功后有明确 UI 反馈。

### Story 5：确认索引是否完整

作为一个不想被错误搜索结果误导的用户，  
我想看到数据源读取状态，  
以便知道当前结果是否可能缺失。

验收标准：

- UI 展示 DB、session index、JSONL、archived JSONL 的读取数量。
- 解析失败时展示 warning。
- warning 说明缺失来源和可能影响。
- 即使一个数据源失败，其他数据源仍可用于搜索。

## 8. UX 要求

### 第一屏

第一屏必须让用户立即搜索和浏览历史，不做营销页、不做介绍页。

推荐布局：

- 顶部：搜索框和 index refresh 状态。
- 左侧：project / cwd、时间、status、archived filters。
- 中间：结果列表。
- 右侧：详情预览。

### 信息密度

这是一个工作型本地工具，不需要大 hero、装饰卡片或营销式视觉。界面应该紧凑、稳定、适合反复扫描。

### 结果排序

默认排序：

1. 有 query 时优先按相关度。
2. 相关度相同按 `updatedAt` 倒序。
3. 无 query 时按 `updatedAt` 倒序。

### 空状态

空状态必须区分：

- 没有读取到任何 Codex 数据。
- 有数据但当前筛选无结果。
- 数据源读取失败导致结果可能不完整。

## 9. 安全与隐私要求

v1 安全边界：

- 只读访问 Codex 本地数据。
- 不写入 `~/.codex`。
- 不做网络同步。
- 不做 telemetry。
- 服务默认只绑定 `127.0.0.1`。
- 不默认监听 `0.0.0.0`。
- 不默认开放 LAN 访问。
- 不要求 API key。
- 不要求第三方账号。

工具自己的 cache 可以写入工具自己的 data directory，但不能写入 Codex 数据目录。

## 10. 技术约束

### 本地数据格式不稳定

Codex 本地存储不是公开稳定 API，因此实现必须隔离 adapters：

- SQLite adapter。
- session index adapter。
- JSONL transcript adapter。
- archived transcript adapter。

任一 adapter 失败时，不能影响其他 adapter 输出。

### 大量 transcript

本机可能存在数百到数千个 transcript。v1 必须避免每次交互都全量扫描 JSONL。

要求：

- 首次启动可以构建索引。
- 后续按文件 mtime 增量刷新。
- UI 操作应读取 index，而不是每次重新扫全量文件。

### 数据合并

同一个 session 可能同时出现在 SQLite、session index 和 JSONL 中。v1 必须有稳定的 merge 规则：

- 优先使用可确定的 thread id 作为主键。
- 没有 thread id 时，用 JSONL path 作为 fallback key。
- metadata 字段按可信来源合并。
- transcript 内容以 JSONL 为主。

## 11. 成功指标

v1 成功标准以任务完成为主，不用增长指标。

必须达到：

- 能读取并展示本机绝大多数 Codex sessions。
- 能展示比 Codex Desktop sidebar 更完整的历史范围。
- 能通过内容关键词找到至少 5 个已知旧 session 样本。
- 用户可以在 30 秒内通过搜索或筛选确认目标 session。
- 用户不用手动打开 JSONL 就能判断结果是否命中。
- 正常使用期间没有修改 `~/.codex`。

建议记录但不做 telemetry：

- 本地 diagnostics 中的 session count。
- index 构建耗时。
- 解析失败数量。
- query 后结果数量。

这些数据只展示在本机 UI，不上传。

## 12. 手动验收样本

v1 必须用以下真实主题做手动验收：

- “卖课” / “Vibe Coding 人设”
- “Codex UI” / “开源替代项目”
- “sidebar” / “session visibility”
- “Flowmote”
- “Brain”
- “Sealos”

每个样本都要验证：

- 能通过一个粗略主题 query 找到。
- 能通过 project / cwd filter 缩小范围。
- 详情预览足以识别 session。
- 可以复制 thread id、cwd 和 JSONL path。

## 13. 依赖与账号

v1 不依赖外部 API。

v1 不需要：

- OpenAI API key。
- GitHub token。
- 第三方数据库。
- 云服务账号。
- 浏览器插件权限。
- Codex Desktop 私有 extension point。

运行依赖只应限于本机应用栈和本地文件系统访问。

## 14. 回滚与失败处理

由于 v1 不写入 Codex 本地数据，产品级回滚方式是停止本地服务并删除工具自己的 cache。

失败处理要求：

- SQLite 不可读时，仍可尝试 JSONL 和 session index。
- session index 不可读时，仍可尝试 SQLite 和 JSONL。
- 某些 JSONL 解析失败时，记录失败数量并继续处理其他文件。
- cache 损坏时，可以重建 cache。
- 端口被占用时，自动换端口或提示可用端口。

## 15. 版本边界

### v1

只读 localhost finder：

- 浏览。
- 搜索。
- 筛选。
- 预览。
- 复制标识。
- diagnostics。
- 本地索引 cache。

### v1 之后再考虑

后续能力必须单独设计安全模型：

- wake 旧聊天。
- metadata 修复。
- move sessions。
- trim / branch transcripts。
- backup / restore。
- LLM 摘要。
- Codex App deep integration。
- TUI 辅助入口。

## 16. 已批准设计摘要

### Building

构建一个只运行在 `127.0.0.1` 的本地 Codex 历史会话浏览器，通过只读 adapters 汇总 `state_5.sqlite`、`session_index.jsonl`、sessions JSONL 和 archived sessions JSONL，提供搜索、筛选、预览、复制和 diagnostics。

### Not Building

不构建 Codex 替代品、聊天客户端、手机端控制台、远程 bridge、agent control plane、metadata editor、backup/restore 工具或云同步服务。

### Approach

选择 localhost Web UI + 小型 CLI launcher。这个形态最适合浏览、筛选、预览和恢复记忆；TUI 适合已知关键词查询，但不适合用户忘记关键词时的探索；skill-only 仍要求用户记得自己要问什么。

### Key Decisions

- v1 必须只读，因为 Codex 本地存储不是公开稳定 API，写入 metadata 会显著提高损坏风险。
- 第一屏必须搜索优先，因为核心问题是找历史，不是继续聊天。
- 必须有 diagnostics，因为局部数据源失败会造成“看起来没结果但其实没读全”的错误信心。
- v1 不依赖 LLM 摘要，因为确定性搜索和预览足以验证核心价值。
- 本地 cache 写入工具自己的 data directory，不写入 `~/.codex`。

### Unknowns

- 初始 repo 位置和 package name：由 implementation plan 阶段确定，负责人为实现者；这个决策不影响 PRD 的产品范围。
- 具体前端框架：由 implementation plan 阶段在 Next.js 与 Vite React 之间选择，负责人为实现者；PRD 只约束 localhost UI 的能力和安全边界。

## 17. 下一步

PRD 通过后，下一步使用 `superpowers:writing-plans` 产出 implementation plan。implementation plan 需要把工作拆成数据读取、merge/index/search、localhost UI、安全 diagnostics、验收 fixtures 和浏览器验证。
