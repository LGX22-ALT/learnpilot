# LearnPilot

> AI 学习计划助手：把目标、时间和约束转化为可执行的逐周路线。

[![Next.js](https://img.shields.io/badge/Next.js-16-171a16?logo=nextdotjs)](https://nextjs.org/)
[![AI SDK](https://img.shields.io/badge/AI%20SDK-7-237a4d)](https://ai-sdk.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20Postgres-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![CI](https://github.com/LGX22-ALT/learnpilot/actions/workflows/ci.yml/badge.svg)](https://github.com/LGX22-ALT/learnpilot/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-dd6752)](./LICENSE)

**在线体验：** [Vercel Preview Demo](https://learnpilot-demo-liangguoxi.vercel.app)<br>
**公开仓库：** [github.com/LGX22-ALT/learnpilot](https://github.com/LGX22-ALT/learnpilot)

English overview: LearnPilot is a Chinese-first, full-stack AI study execution system. It turns a learning goal into a typed weekly roadmap, schedules the work on a calendar, records real focus time and notes, and uses review data to preview safe AI adjustments before creating an immutable revision.

![LearnPilot dashboard](./docs/screenshots/dashboard.png)

## 功能

- GitHub OAuth 登录与个人云端工作区
- 目标、基础、成果、周期、每周时间、可用日期和偏好的结构化输入
- OpenAI-compatible 模型接入，支持流式结构化输出与 function calling
- 自动兼容降级：不支持工具调用的模型可切换为纯文本 JSON 模式
- 逐周任务、明确交付物、检查点、风险与资源搜索关键词
- 自然语言调整计划，每次调整生成不可变历史版本
- 任务打卡、完成度和每周进度图表
- 今日工作台：今日、逾期和未来 7 天任务，支持快速改期
- 应用内月历：任务拆分为多个学习时段，支持新增、改期、调整时长和 ICS 导出
- 全局专注计时器：25 / 50 / 自定义分钟、暂停恢复、刷新恢复和手动补录
- 任务笔记与周复盘，统计计划时间、真实投入、完成率和连续学习天数
- AI 自适应调整草案：保护过去周次和已完成任务，确认后才创建新版本
- Markdown / JSON 导出、响应式布局和深浅色模式
- 访问码、按用户原子限额、RLS 数据隔离和服务端密钥保护

![Plan workspace](./docs/screenshots/plan-workspace.png)

![Learning calendar](./docs/screenshots/calendar.png)

## 架构

```mermaid
flowchart LR
    U["Browser"] --> N["Next.js App Router"]
    N --> A["Supabase Auth"]
    N --> D["Supabase Postgres + RLS"]
    N --> E["Execution Loop"]
    E --> D
    E --> K["Calendar + Focus + Notes + Review"]
    N --> G["Generation Guard"]
    G --> C["Access Cookie + Quota RPC"]
    C --> S["Vercel AI SDK"]
    S --> M["OpenAI-compatible Model"]
    S --> T["calculateStudySchedule Tool"]
    S --> V["Zod Validation"]
    V --> D
```

浏览器只持有 Supabase publishable key。模型 API Key、访问码和 Cookie 签名密钥始终留在 Next.js 服务端。数据库中的九张业务表全部启用 RLS：

| 表 | 用途 |
| --- | --- |
| `learning_plans` | 保存输入条件、当前计划和当前版本号 |
| `plan_revisions` | 保存初始生成与每次调整的完整快照 |
| `task_progress` | 以稳定任务 ID 保存打卡状态 |
| `generation_quotas` | 原子记录每天调用次数和最近调用时间 |
| `schedule_blocks` | 保存可拆分、可改期的日期级学习时段 |
| `study_sessions` | 保存计时器和手动补录的真实学习分钟 |
| `task_notes` | 以稳定任务 ID 保存用户笔记 |
| `weekly_reviews` | 保存每周精力、收获、阻碍和下周约束 |
| `plan_adjustment_drafts` | 保存 24 小时有效的 AI 调整草案、排期与差异摘要 |

计划与初始排期通过 `create_learning_plan_with_schedule` 在同一事务内创建。AI 草案通过 `confirm_plan_adjustment` 原子写入新版本并替换未来未完成排期；旧 RPC 保留以兼容已部署环境。RLS 条件基于 `auth.uid()`，API 还会再次校验计划和任务归属。

## AI 调用逻辑

### 完整模式

1. API 验证用户会话、签名访问 Cookie 和数据库额度。
2. Zod 校验输入，拒绝超长目标、空可用日期和异常时间范围。
3. 模型必须调用 `calculateStudySchedule`，由服务端确定日期、专注时间和复习时间。
4. `streamText` 配合 `Output.object()` 增量输出 `StudyPlan`。
5. 完整结果再次通过 Zod 校验，服务端分配任务 UUID，然后保存计划和版本。
6. 浏览器通过 NDJSON 数据流接收 `status`、`partial`、`complete` 或 `error` 事件。

周复盘使用同一条生成链路，但先保存为 24 小时有效草案。服务端拒绝对过去周次或已完成任务的改写；预览消耗一次 AI 额度，确认草案不重复扣费。

### 兼容降级

`AI_MODE=auto` 会先走完整模式。只有供应商明确返回 tool/function/structured output 不支持时，才会自动改为：

1. 服务端预计算日程并写入 Prompt。
2. 模型以普通流式文本生成 JSON。
3. 服务端提取 JSON、执行 Zod 校验；格式失败时最多调用一次修复 Prompt。
4. 鉴权、限流、网络或内容安全错误不会被错误地当作能力问题重试。

也可以设置 `AI_MODE=full` 强制完整链路，或设置 `AI_MODE=text` 强制兼容模式。

## 核心 Prompt 与 Vibe 思路

系统 Prompt 的核心不是“表现得像老师”，而是明确约束一个学习路径架构师：

```text
你是 LearnPilot 的学习路径架构师。
1. 严格遵守周期、每周时间和可用日期，不得超配时间。
2. 每项任务必须有明确交付物，优先项目驱动和主动回忆。
3. 里程碑必须可验证，检查点应能判断是否真正掌握。
4. 不得捏造课程、网址、证书或数据；只输出资源类型和搜索关键词。
5. 完整模式下先调用 calculateStudySchedule，再生成结构化结果。
```

实现时采用以下 Vibe Coding 取舍：

- **确定性与生成式能力分层。** 日期、时间预算、身份和额度由代码处理；模型负责内容编排。
- **先定义 Schema，再设计界面。** UI、数据库 JSON、导出和模型输出共享同一份 `StudyPlan` 类型。
- **真实失败优先。** 流中断、供应商能力不足、访问码过期、配额耗尽都有明确状态，不伪装成功。
- **不为“看起来丰富”制造错误信息。** 模型不联网时不输出具体资源链接，只给筛选标准和关键词。
- **版本追加而非覆盖。** AI 微调生成新快照；恢复旧版本也会创建新版本，历史始终可追溯。
- **计划内容与执行数据分离。** `StudyPlan` 保持稳定，排期、真实学习时间、笔记和复盘独立存储，版本切换不会丢失执行记录。
- **草案先于变更。** 周复盘只生成可审查的差异，用户确认后数据库才原子创建新版本。

## 项目结构

```text
src/
├─ app/                  # 页面、OAuth 回调和受保护 API Route Handlers
├─ components/           # 今日工作台、日历、专注计时、生成向导和计划视图
├─ lib/
│  ├─ ai.ts              # 流式生成、工具调用和兼容降级
│  ├─ data.ts            # Supabase 数据访问与 RPC
│  ├─ schemas.ts         # 输入、计划、任务和数据库类型
│  ├─ schedule.ts        # 周日程与 90 分钟时段拆分
│  ├─ execution.ts       # 真实投入、逾期与连续学习统计
│  ├─ ics.ts             # 认证后的全天日历导出
│  ├─ plan-diff.ts       # AI 草案差异与安全约束
│  └─ supabase/          # Browser / Server / Proxy 客户端
└─ test/                 # Vitest 环境
supabase/
├─ migrations/           # 表、RLS、配额和版本 RPC
└─ tests/                # pgTAP 数据库检查
e2e/                     # Playwright 桌面/移动端流程
docs/screenshots/        # README 实际页面截图
```

## 本地启动

要求 Node.js 20.9+，推荐 Node.js 22 LTS。

```bash
npm install
cp .env.example .env.local
npm run dev
```

Windows PowerShell 可使用：

```powershell
Copy-Item .env.example .env.local
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)。如果只需查看完整界面和运行自动化测试，可在 `.env.local` 设置：

```env
NEXT_PUBLIC_DEMO_MODE=true
```

演示模式只在本地或 Vercel Preview 生效，使用内置计划、排期、专注、笔记和复盘数据以及模拟 AI 流，不会调用外部模型。演示写操作用于交互验收，刷新后会回到内置数据；Vercel Production 会强制关闭演示模式。

## 环境变量

| 变量 | 公开 | 说明 |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | 是 | 本地或生产站点完整 URL |
| `NEXT_PUBLIC_SUPABASE_URL` | 是 | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 是 | Supabase publishable key |
| `NEXT_PUBLIC_DEMO_MODE` | 是 | 仅非生产开发演示使用，生产设为 `false` |
| `AI_BASE_URL` | 否 | 兼容接口的 `/v1` Base URL |
| `AI_MODEL` | 否 | 供应商的聊天模型 ID |
| `AI_API_KEY` | 否 | 模型 API Key |
| `AI_MODE` | 否 | `auto`、`full` 或 `text` |
| `DEMO_ACCESS_CODE` | 否 | 在线体验访问码，至少 8 位 |
| `ACCESS_SESSION_SECRET` | 否 | HMAC 密钥，至少 32 个随机字符 |
| `AI_DAILY_LIMIT` | 否 | 单用户每日生成/调整次数，默认 10 |
| `AI_MIN_INTERVAL_SECONDS` | 否 | 两次调用最小间隔，默认 15 秒 |

不要把 `.env.local`、API Key、OAuth Client Secret 或 Supabase 管理密钥提交到 Git。

## Supabase 与 GitHub OAuth

1. 在 Supabase 新建项目，复制 Project URL 和 publishable key。
2. 安装/登录 Supabase CLI，连接项目并应用 migration：

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

3. 在 GitHub **Settings → Developer settings → OAuth Apps** 创建 OAuth App。
4. Homepage URL 本地填写 `http://localhost:3000`，生产后改为 Vercel URL。
5. Authorization callback URL 使用 Supabase 控制台显示的地址：

   ```text
   https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
   ```

6. 把 GitHub Client ID / Client Secret 填入 Supabase **Authentication → Providers → GitHub**。
7. 在 Supabase URL Configuration 中设置生产 Site URL，并允许：

   ```text
   http://localhost:3000/auth/callback
   https://YOUR_VERCEL_DOMAIN/auth/callback
   ```

完整细节见 [Supabase GitHub OAuth 文档](https://supabase.com/docs/guides/auth/social-login/auth-github) 与 [Server-Side Auth 文档](https://supabase.com/docs/guides/auth/server-side)。

## 测试

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

对已部署环境复用同一套 Playwright 流程：

```bash
PLAYWRIGHT_BASE_URL=https://your-deployment.vercel.app npx playwright test --project=desktop
```

测试覆盖周日程、90 分钟排期拆分、真实投入与连续学习统计、ICS 转义、计划差异保护、签名 Cookie、稳定任务 ID、计时器和笔记组件。Playwright 覆盖桌面与移动端的今日任务、改期、专注、笔记、日历、ICS、生成、微调、周复盘、AI 草案确认和 320–768px 横向溢出。GitHub Actions 使用演示模式，不需要仓库 Secrets。

如需本地测试 migration 和 RLS，先启动 Docker Desktop，再执行：

```bash
npx supabase start
npx supabase test db
```

## Vercel 部署

1. 将本仓库导入 Vercel，或使用 CLI：

   ```bash
   npx vercel login
   npx vercel link
   npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
   # 按环境变量表继续添加其余生产变量
   npx vercel --prod
   ```

2. `NEXT_PUBLIC_DEMO_MODE` 必须设置为 `false`。
3. 更新 Supabase Site URL / Redirect URLs 和 GitHub OAuth Homepage URL。
4. 重新部署后验证登录、访问码、模型流、保存、刷新恢复和 HTTPS。

每个 Vercel 部署都会获得 `*.vercel.app` 地址并启用 HTTPS。使用自定义域名时：

- 在 Vercel Project → Settings → Domains 添加域名。
- Apex 域名通常配置 A 记录，子域名通常配置 CNAME；以 `vercel domains inspect` 显示的项目专用值为准。
- DNS 验证通过后，Vercel 自动申请和续期 SSL 证书。
- 使用外部 DNS 提供商时，在该提供商控制台添加记录，再回到 Vercel 验证。

参考：[Vercel 自定义域名](https://vercel.com/docs/domains/set-up-custom-domain)、[SSL 证书](https://vercel.com/docs/domains/working-with-ssl)、[环境变量](https://vercel.com/docs/environment-variables)。

## 安全与隐私

- API Key、访问码和签名密钥均为 server-only 环境变量。
- 访问码验证使用定长时间比较，成功后签发 24 小时 HttpOnly、SameSite Cookie。
- 生成接口同时要求有效 Supabase 会话、访问 Cookie 和数据库额度。
- RLS 与 API 归属检查双重限制跨用户访问。
- 已完成任务和过去周次在 AI 复盘草案中受到服务端不变量保护。
- 不记录访问码、完整 Prompt 或模型密钥；学习计划本身会按功能需要存入用户私有表。
- OAuth 回调只接受站内相对 `next` 路径，避免开放重定向。

## 当前边界

- 当前版本只支持个人计划，不含团队协作或公开分享。
- 不上传文件，不执行联网搜索，也不验证第三方课程质量。
- 日历采用日期级排期和全天 ICS 事项，不接入 Google Calendar OAuth 或通知推送。
- 不同兼容供应商对 JSON Schema 和 tool calling 的实现存在差异；可通过 `AI_MODE=text` 使用最低兼容路径。
- Demo 的教育建议不能替代专业课程顾问或认证培训要求。

## License

[MIT](./LICENSE) © 2026 LGX22-ALT
