import { expect, test } from "@playwright/test";

test("dashboard, generation, plan execution, and refinement flow", async ({ page }, testInfo) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /今天从哪一步继续/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "打开 6 周 Next.js 全栈进阶路线" })).toBeVisible();

  if (testInfo.project.name === "desktop") {
    await page.screenshot({ path: "docs/screenshots/dashboard.png", fullPage: true, caret: "initial" });
  }

  await page.getByRole("link", { name: "创建学习计划" }).first().click();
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

  if (testInfo.project.name === "desktop") {
    await page.screenshot({ path: "docs/screenshots/plan-workspace.png", fullPage: true, caret: "initial" });
  }
});

test("mobile layout keeps primary controls visible", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile");
  await page.goto("/plans/demo-plan");
  await expect(page.getByRole("tab", { name: "周计划" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Markdown/ })).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/mobile-plan.png", fullPage: true, caret: "initial" });
});
