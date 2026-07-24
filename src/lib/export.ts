import type { PlanInput, StudyPlan, TaskProgress } from "@/lib/schemas";

export function planToMarkdown(
  plan: StudyPlan,
  input: PlanInput,
  progress: TaskProgress[] = [],
) {
  const completed = new Set(progress.filter((item) => item.completed).map((item) => item.task_id));
  const lines = [
    `# ${plan.title}`,
    "",
    plan.summary,
    "",
    `**目标成果：** ${plan.outcome}`,
    `**周期：** ${input.durationWeeks} 周　**每周投入：** ${input.weeklyHours} 小时`,
    "",
    "## 里程碑",
    "",
    ...plan.milestones.map((item) => `- 第 ${item.week} 周：**${item.title}** - ${item.evidence}`),
    "",
    "## 每周计划",
  ];

  plan.weeks.forEach((week) => {
    lines.push("", `### 第 ${week.week} 周 · ${week.theme}`, "", `${week.dateRange} · ${week.hours} 小时`, "", week.objective, "");
    week.tasks.forEach((task) => {
      lines.push(`- [${completed.has(task.id) ? "x" : " "}] **${task.title}**（${task.hours}h）`, `  - ${task.description}`, `  - 交付物：${task.deliverable}`);
    });
    lines.push("", `检查点：${week.checkpoint}`);
  });

  lines.push("", "## 风险与应对", "");
  plan.risks.forEach((item) => lines.push(`- **${item.risk}**：${item.response}`));
  lines.push("", "## 资源搜索关键词", "", plan.resourceKeywords.map((item) => `- ${item}`).join("\n"), "", "---", "由 LearnPilot 生成");

  return lines.join("\n");
}

export function downloadText(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
