import { demoPlanStream, planStreamHeaders, streamPlan } from "@/lib/ai";
import { requireApiUser } from "@/lib/auth";
import {
  consumeQuota,
  createAdjustmentDraft,
  getPlanBundle,
} from "@/lib/data";
import { demoAdjustedPlan, demoReviews } from "@/lib/demo-data";
import { getServerEnv, isDemoMode } from "@/lib/env";
import { errorResponse, requireGenerationAccess } from "@/lib/http";
import { assertSafeAdjustment, summarizePlanChanges } from "@/lib/plan-diff";
import { buildInitialScheduleBlocks } from "@/lib/schedule";
import { adjustmentPreviewInputSchema } from "@/lib/schemas";

export const maxDuration = 120;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    await requireGenerationAccess();
    const { id } = await context.params;
    const { weekNumber } = adjustmentPreviewInputSchema.parse(await request.json());
    const bundle = await getPlanBundle(id, user.id);
    const review = bundle?.reviews.find((item) => item.week_number === weekNumber) ?? (isDemoMode() ? { ...demoReviews[0], week_number: weekNumber } : undefined);
    if (!bundle || !review) return Response.json({ error: "请先保存本周复盘" }, { status: 404 });

    const completed = new Set(bundle.progress.filter((item) => item.completed).map((item) => item.task_id));
    const saveDraft = async (plan: typeof bundle.plan.content) => {
      assertSafeAdjustment(bundle.plan.content, plan, completed, weekNumber);
      const summary = summarizePlanChanges(bundle.plan.content, plan);
      const draft = await createAdjustmentDraft(
        user.id,
        id,
        review.id,
        plan,
        buildInitialScheduleBlocks(bundle.plan.input, plan),
        summary,
      );
      return { planId: id, draftId: draft.id, changeSummary: summary };
    };

    if (isDemoMode()) {
      const saved = await saveDraft(demoAdjustedPlan);
      return new Response(demoPlanStream(demoAdjustedPlan, id, saved), { headers: planStreamHeaders });
    }

    const env = getServerEnv();
    await consumeQuota(env.AI_DAILY_LIMIT, env.AI_MIN_INTERVAL_SECONDS);
    const instruction = `根据第 ${weekNumber} 周复盘调整当前周及未来计划。精力评分：${review.energy}/5；收获：${review.wins}；阻碍：${review.blockers || "无"}；下周约束：${review.next_constraint || "无"}。不得修改第 ${weekNumber} 周之前的内容，不得修改或删除已完成任务，只调整未完成任务，保持总时间约束。`;
    return new Response(streamPlan({
      input: bundle.plan.input,
      current: bundle.plan.content,
      instruction,
      onComplete: saveDraft,
    }), { headers: planStreamHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}
