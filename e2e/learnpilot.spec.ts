import { expect, test } from "@playwright/test";

test("dashboard, focus, notes, calendar, generation, review, and refinement flow", async ({ page }, testInfo) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /今天完成哪一步/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "打开 6 周 Next.js 全栈进阶路线" })).toBeVisible();
  await expect(page.getByText("本周实际分钟")).toBeVisible();

  await page.getByRole("button", { name: /开始专注：/ }).first().click();
  await page.getByRole("button", { name: /25/ }).click();
  await expect(page.getByText("25:00")).toBeVisible();
  await page.getByRole("button", { name: "暂停计时" }).click();
  await page.getByRole("button", { name: "取消计时" }).click();

  await page.getByRole("button", { name: /编辑笔记：/ }).first().click();
  await page.getByRole("textbox", { name: "任务笔记内容" }).fill("先完成可演示的最小闭环");
  await page.getByRole("button", { name: "保存笔记" }).click();
  await expect(page.getByText("已保存")).toBeVisible();
  await page.getByRole("button", { name: "关闭" }).click();

  if (testInfo.project.name === "desktop") {
    await page.screenshot({ path: "docs/screenshots/dashboard.png", fullPage: true, caret: "initial" });
  }

  await page.getByRole("link", { name: "日历", exact: true }).click();
  await expect(page.getByRole("heading", { name: "学习日历" })).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "导出 ICS" }).click();
  await expect((await downloadPromise).suggestedFilename()).toBe("learnpilot-calendar.ics");
  await page.getByRole("button", { name: "添加到日历" }).click();
  await expect(page.getByRole("button", { name: "添加到日历" })).toBeEnabled();

  if (testInfo.project.name === "desktop") {
    await page.screenshot({ path: "docs/screenshots/calendar.png", fullPage: true, caret: "initial" });
  }

  await page.goto("/plans/new");
  await expect(page.getByText("AI 生成权限已解锁")).toBeVisible();
  await page.getByLabel("学习目标").fill("系统掌握产品数据分析并完成一份业务报告");
  await page.getByLabel("当前水平").fill("会使用 Excel，了解基础统计");
  await page.getByLabel("目标成果").fill("独立完成一份数据分析报告");
  await page.getByRole("button", { name: /生成学习路线/ }).click();
  await expect(page).toHaveURL(/\/plans\/demo-plan/, { timeout: 10_000 });
  await expect(page.getByRole("heading", { name: "6 周 Next.js 全栈进阶路线" })).toBeVisible();

  await page.getByRole("tab", { name: "周计划" }).click();
  const firstTask = page.getByText("框架与工程基础：概念验证").first();
  await expect(firstTask).toBeVisible();

  await page.getByPlaceholder(/把第 3 周改为更多实践/).fill("把第 3 周改为更多实践任务");
  await page.getByRole("button", { name: "生成新版本" }).click();
  await expect(page.getByText("新版本已保存")).toBeVisible({ timeout: 10_000 });

  await page.getByRole("tab", { name: "复盘" }).click();
  await page.getByLabel("本周收获").fill("已经完成核心产品闭环");
  await page.getByLabel("主要阻碍").fill("工作日晚间时间不足");
  await page.getByLabel("下周约束").fill("单次任务不超过 90 分钟");
  await page.getByRole("button", { name: "保存复盘" }).click();
  await expect(page.getByText("复盘已保存")).toBeVisible();
  await page.getByRole("button", { name: "生成调整草案" }).click();
  await expect(page.getByRole("heading", { name: "调整草案" })).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "确认并创建新版本" }).click();
  await expect(page.getByText("新版本已确认并保存")).toBeVisible();

  if (testInfo.project.name === "desktop") {
    await page.screenshot({ path: "docs/screenshots/plan-workspace.png", fullPage: true, caret: "initial" });
  }
});

test("mobile layout keeps primary controls visible", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile");
  await page.goto("/plans/demo-plan");
  await expect(page.getByRole("tab", { name: "周计划" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "复盘" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Markdown/ })).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/mobile-plan.png", fullPage: true, caret: "initial" });
});

test("key pages do not overflow narrow viewports", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop");
  for (const width of [320, 375, 414, 768]) {
    await page.setViewportSize({ width, height: 860 });
    for (const path of ["/dashboard", "/calendar", "/plans", "/plans/demo-plan"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} overflows at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});
