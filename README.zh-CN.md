[English](./README.md) | 简体中文

<div align="center">

<img src="public/logo.png" width="72" alt="LookJob logo" />

# LookJob

面向开发者与技术从业者的 AI 求职助手。

</div>

---

### LookJob 是什么？

**LookJob** 是一款 AI 驱动的全栈求职助手。

求职最耗时的往往不是点「投递」——而是反复读 JD、判断岗位是否匹配、从零研究公司背景。LookJob 把这三件事自动化：

1. **填写一次资料**（可上传 PDF 简历自动提取）
2. **自动搜索职位并智能打分**（0–100 分，附匹配理由与技能对比）
3. **一键研究目标公司**（浏览官网生成结构化 dossier）
4. **在仪表盘追踪全程**（搜索、匹配、研究、投递记录一目了然）

> 你只需决定投哪些岗位；准备功课交给 Agent。

### 产品截图

<p align="center">
  <img src="docs/screenshots/homepage.png" alt="LookJob 首页" width="820" />
  <br><em>首页 — 产品介绍与仪表盘预览</em>
</p>

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/find-jobs.png" alt="职位搜索列表" width="100%" />
      <br><em>Find Jobs — 多源搜索、匹配分数、筛选排序</em>
    </td>
    <td width="50%">
      <img src="docs/screenshots/job-details.png" alt="职位详情与公司研究" width="100%" />
      <br><em>职位详情 — AI 匹配分析、公司研究、定制简历</em>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/dashboard.png" alt="仪表盘" width="100%" />
      <br><em>Dashboard — 统计卡片、最近活动、趋势图表</em>
    </td>
    <td width="50%">
      <img src="docs/screenshots/profile.png" alt="个人资料与简历" width="100%" />
      <br><em>Profile — 资料完善、简历上传/提取/生成</em>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/login.png" alt="登录页" width="480" />
  <br><em>登录 — Google / GitHub OAuth</em>
</p>

### 核心功能

| 功能 | 说明 |
|------|------|
| **智能职位发现** | 聚合 Adzuna、RemoteOK 等公开数据源；LLM 根据你的真实技能与经历打 0–100 分 |
| **公司研究 Agent** | Browserbase + Stagehand 浏览公司官网，生成概况、技术栈、文化、面试准备等结构化 dossier |
| **简历管理** | 上传 PDF 自动提取资料；从资料一键生成专业 PDF；按岗位定制简历 |
| **Apply with LookJob** | 下载定制简历并打开外部投递页（不自动填表，由你完成最终提交） |
| **完整仪表盘** | 职位总数、平均匹配率、已研究公司、本周新增；最近活动与趋势图表 |
| **服务端过滤分页** | 关键词搜索、高/低匹配筛选、按分数/时间排序、20 条/页 |
| **可选 BYOK** | Settings 中可配置自己的 LLM（默认使用项目免费模型，零配置即可用） |

### 典型使用流程

```
注册登录 → 完善 Profile / 上传简历 → Find Jobs 搜索
    → 查看匹配分数与详情 → Research Company → 定制简历 → 投递追踪
```

### 技术栈

- **框架**：Next.js 16 (App Router) + React 19 + TypeScript
- **后端 & 数据**：InsForge（认证、数据库、存储）
- **AI**：Vercel AI SDK + Groq（默认 `openai/gpt-oss-20b`，严格 JSON Schema）
- **职位数据**：Adzuna、RemoteOK 等公开接口
- **浏览器研究**：Browserbase + Stagehand
- **图表**：Recharts · **样式**：Tailwind CSS v4（设计令牌驱动）
- **分析**（可选）：PostHog

### 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env.local
# 填写 INSFORGE、LLM、ADZUNA、BROWSERBASE 等（详见 .env.example）

# 3. 启动开发服务器
npm run dev
# 打开 http://localhost:3000

# 4. 验证核心能力
npm run verify:ai
npm run build
```

### 常用脚本

```bash
npm run dev              # 开发服务器
npm run build            # 生产构建
npm run start            # 启动生产构建
npm run lint             # ESLint
npm run verify:ai        # LLM + 简历提取 + 存储端到端验证
npm run verify:llm       # 仅验证 LLM 连通性
npm run complete:profile # 开发辅助：快速填充测试资料
```

### 项目结构

```
app/           # 页面与 API 路由
agent/         # 业务 Agent（职位发现、匹配、公司研究）
components/    # UI 组件
lib/           # 共享逻辑
context/       # 项目规范与设计文档（贡献者必读）
docs/          # 文档与 README 截图
```

### 部署

推荐 [Vercel](https://vercel.com) 一键部署。部署前请确认所有环境变量已配置，且 `npm run build` 本地通过。

### 状态

核心功能（Feature 01–17）已完成。当前阶段：**Phase 6 — Production Readiness & Project Polish**。

---

### 欢迎共建与反馈

我们非常欢迎你：

- 提交 **Issue** — 报告 Bug、提出功能建议、分享使用体验
- 发起 **Pull Request** — 修复问题、改进文档、优化 UI/UX
- **讨论想法** — 无论是产品方向、AI 匹配策略，还是部署经验，都很乐意交流

没有「愚蠢的问题」，也没有「太小」的改进。每一个建议都可能让下一个求职者少踩一个坑。

开始前建议阅读 `context/` 下的项目文档（设计令牌、UI 规则、代码标准等），保持风格一致。
