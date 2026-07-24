import type { PlanInput, PlanRecord, StudyPlan, TaskProgress } from "@/lib/schemas";
import { calculateStudySchedule } from "@/lib/schedule";

export const demoInput: PlanInput = {
  goal: "系统掌握 Next.js 全栈开发并完成一个可上线的作品",
  currentLevel: "会使用 React，了解基础 TypeScript",
  targetOutcome: "独立完成带认证、数据库与 AI 功能的全栈项目",
  startDate: "2026-07-27",
  durationWeeks: 6,
  weeklyHours: 8,
  preferences: "项目驱动，先做再补理论，偏好中文材料",
  availableDays: [1, 3, 6],
  constraints: "工作日晚上最多 1.5 小时",
};

const themes = [
  ["框架与工程基础", "搭建类型安全的项目骨架，理解 App Router 的渲染边界"],
  ["数据与认证", "接入数据库与用户会话，完成私有数据隔离"],
  ["AI 流式交互", "实现模型调用、流式状态与结构化结果"],
  ["核心产品闭环", "打通创建、编辑、保存和任务追踪"],
  ["质量与安全", "补齐自动化测试、错误处理与访问保护"],
  ["上线与复盘", "完成生产部署、文档与项目复盘"],
];
const demoSchedule = calculateStudySchedule(demoInput);

export const demoPlan: StudyPlan = {
  title: "6 周 Next.js 全栈进阶路线",
  summary: "以 LearnPilot 类型的真实产品为主线，从工程骨架、数据认证推进到 AI 流式交互和生产部署。每周都有明确交付物，用作品验证学习结果。",
  outcome: "能够独立设计、开发、测试并部署一个具备登录、云端数据和 AI 能力的 Next.js 应用。",
  milestones: [
    { week: 2, title: "完成安全的数据层", evidence: "用户登录后只能访问自己的项目数据" },
    { week: 4, title: "形成可用产品闭环", evidence: "从输入到 AI 结果、保存和二次编辑全链路可用" },
    { week: 6, title: "公开上线", evidence: "生产地址、GitHub 仓库和完整 README 可访问" },
  ],
  weeks: themes.map(([theme, objective], index) => ({
    week: index + 1,
    dateRange: demoSchedule[index].dateRange,
    theme,
    objective,
    hours: 8,
    tasks: [
      {
        id: `demo-${index + 1}-a`,
        title: `${theme}：概念验证`,
        description: `围绕“${objective}”完成最小可运行验证，并记录关键决策。`,
        hours: 3,
        deliverable: `第 ${index + 1} 周验证代码与学习笔记`,
      },
      {
        id: `demo-${index + 1}-b`,
        title: `${theme}：项目迭代`,
        description: "把本周能力接入主项目，处理失败状态并进行一次代码复盘。",
        hours: 5,
        deliverable: `可演示的第 ${index + 1} 周功能增量`,
      },
    ],
    checkpoint: `不看教程，能够解释并重新实现“${theme}”的关键链路。`,
  })),
  risks: [
    { risk: "只跟随教程，缺少独立决策", response: "每周至少保留一个无教程实现的功能，并记录取舍。" },
    { risk: "同时学习过多工具", response: "围绕单一主项目推进，新工具必须解决当前阻塞。" },
    { risk: "后期集中补测试和文档", response: "每周交付时同步更新测试与 README。" },
  ],
  adjustmentTips: ["连续两周完成率低于 70% 时，将下周任务量减少 20%", "先保证核心交付物，再补充扩展阅读", "每周末用 20 分钟记录卡点与下周调整"],
  resourceKeywords: ["Next.js App Router 官方教程", "Supabase SSR PKCE", "Vercel AI SDK structured output", "Playwright Next.js testing"],
};

export const demoRecord: PlanRecord = {
  id: "demo-plan",
  user_id: "demo-user",
  input: demoInput,
  content: demoPlan,
  status: "active",
  current_revision: 2,
  created_at: "2026-07-24T02:00:00.000Z",
  updated_at: "2026-07-24T09:30:00.000Z",
};

export const demoProgress: TaskProgress[] = [
  { plan_id: "demo-plan", task_id: "demo-1-a", completed: true, completed_at: "2026-07-24T08:00:00.000Z" },
  { plan_id: "demo-plan", task_id: "demo-1-b", completed: true, completed_at: "2026-07-24T09:00:00.000Z" },
  { plan_id: "demo-plan", task_id: "demo-2-a", completed: true, completed_at: "2026-07-24T09:20:00.000Z" },
];
