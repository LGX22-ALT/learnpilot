import type { PlanInput, StudyPlan } from "@/lib/schemas";
import type { ScheduleWeek } from "@/lib/schedule";

export const SYSTEM_PROMPT = `你是 LearnPilot 的学习路径架构师。你的职责是把模糊目标转化为可执行、时间可行、可验证的学习计划。

规则：
1. 严格遵守用户的周期、每周时间和可用日期，不得超配时间。
2. 每项任务必须有明确交付物，优先采用项目驱动和主动回忆。
3. 里程碑必须可验证，检查点应能判断是否真正掌握。
4. 不得捏造课程名称、网址、证书或数据；资源只输出类型和搜索关键词。
5. 计划使用简体中文，具体、克制，避免空泛鼓励。
6. 完整模式下必须先调用 calculateStudySchedule，再根据工具返回的日期和负载生成结果。
7. 所有新任务的 id 字段填写 new；已有计划中未变化的任务保留原 id。`;

export function buildPlanPrompt(input: PlanInput, schedule?: ScheduleWeek[]) {
  return `请生成一份学习计划。

学习目标：${input.goal}
当前水平：${input.currentLevel}
目标成果：${input.targetOutcome}
开始日期：${input.startDate}
周期：${input.durationWeeks} 周
每周时间：${input.weeklyHours} 小时
偏好：${input.preferences}
可用星期：${input.availableDays.join(", ")}
其他约束：${input.constraints || "无"}
${schedule ? `\n服务端计算的日程（必须遵守）：\n${JSON.stringify(schedule)}` : ""}

输出覆盖完整周期；每周任务总时长不得超过每周时间。`;
}

export function buildRefinePrompt(
  input: PlanInput,
  current: StudyPlan,
  instruction: string,
  schedule?: ScheduleWeek[],
) {
  return `请根据用户指令调整已有学习计划，并返回一份完整的新版本。

调整指令：${instruction}
原始需求：${JSON.stringify(input)}
当前计划：${JSON.stringify(current)}
${schedule ? `服务端日程：${JSON.stringify(schedule)}` : ""}

保留未被调整任务的 id；新增任务的 id 使用 new。保持总时间约束，不能只返回差异。`;
}
