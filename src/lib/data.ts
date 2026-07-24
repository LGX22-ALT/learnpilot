import { demoInput, demoPlan, demoProgress, demoRecord } from "@/lib/demo-data";
import { isDemoMode } from "@/lib/env";
import type {
  PlanInput,
  PlanRecord,
  PlanRevision,
  StudyPlan,
  TaskProgress,
} from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

export interface PlanBundle {
  plan: PlanRecord;
  revisions: PlanRevision[];
  progress: TaskProgress[];
}

function assertNoError(error: { message: string } | null, fallback: string) {
  if (error) throw new Error(`${fallback}：${error.message}`);
}

export async function listPlans(userId: string): Promise<PlanRecord[]> {
  if (isDemoMode()) return [{ ...demoRecord, user_id: userId }];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("learning_plans")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  assertNoError(error, "读取学习计划失败");
  return (data ?? []) as unknown as PlanRecord[];
}

export async function getPlanBundle(id: string, userId: string): Promise<PlanBundle | null> {
  if (isDemoMode() && id === demoRecord.id) {
    return {
      plan: { ...demoRecord, user_id: userId },
      revisions: [
        {
          id: "demo-revision-2",
          plan_id: id,
          revision: 2,
          instruction: "把实践任务增加一些",
          content: demoPlan,
          created_at: demoRecord.updated_at,
        },
        {
          id: "demo-revision-1",
          plan_id: id,
          revision: 1,
          instruction: null,
          content: demoPlan,
          created_at: demoRecord.created_at,
        },
      ],
      progress: demoProgress,
    };
  }

  const supabase = await createClient();
  const [planResult, revisionsResult, progressResult] = await Promise.all([
    supabase.from("learning_plans").select("*").eq("id", id).eq("user_id", userId).maybeSingle(),
    supabase.from("plan_revisions").select("id, plan_id, revision, instruction, content, created_at").eq("plan_id", id).order("revision", { ascending: false }),
    supabase.from("task_progress").select("plan_id, task_id, completed, completed_at").eq("plan_id", id),
  ]);

  assertNoError(planResult.error, "读取学习计划失败");
  assertNoError(revisionsResult.error, "读取版本记录失败");
  assertNoError(progressResult.error, "读取任务进度失败");
  if (!planResult.data) return null;

  return {
    plan: planResult.data as unknown as PlanRecord,
    revisions: (revisionsResult.data ?? []) as unknown as PlanRevision[],
    progress: (progressResult.data ?? []) as unknown as TaskProgress[],
  };
}

export async function consumeQuota(dailyLimit: number, minIntervalSeconds: number) {
  if (isDemoMode()) return { allowed: true, remaining: dailyLimit };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("consume_generation_quota", {
    p_daily_limit: dailyLimit,
    p_min_interval_seconds: minIntervalSeconds,
  });
  assertNoError(error, "检查调用额度失败");
  const result = data as unknown as { allowed: boolean; remaining: number; retry_after?: number };
  if (!result.allowed) {
    const wait = result.retry_after ? `，请在 ${result.retry_after} 秒后重试` : "，今日额度已用完";
    throw new Response(`请求过于频繁${wait}`, { status: 429 });
  }
  return result;
}

export async function createPlan(input: PlanInput, content: StudyPlan) {
  if (isDemoMode()) return demoRecord.id;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_learning_plan", {
    p_input: input,
    p_content: content,
  });
  assertNoError(error, "保存学习计划失败");
  return data as unknown as string;
}

export async function revisePlan(planId: string, instruction: string, content: StudyPlan) {
  if (isDemoMode()) return 3;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("revise_learning_plan", {
    p_plan_id: planId,
    p_instruction: instruction,
    p_content: content,
  });
  assertNoError(error, "保存计划新版本失败");
  return data as unknown as number;
}

export async function restorePlan(planId: string, revision: number) {
  if (isDemoMode()) return revision + 1;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("restore_plan_revision", {
    p_plan_id: planId,
    p_revision: revision,
  });
  assertNoError(error, "恢复历史版本失败");
  return data as unknown as number;
}

export async function setTaskProgress(planId: string, taskId: string, completed: boolean) {
  if (isDemoMode()) return;
  const supabase = await createClient();
  const { error } = await supabase.from("task_progress").upsert(
    {
      plan_id: planId,
      task_id: taskId,
      completed,
      completed_at: completed ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "plan_id,task_id" },
  );
  assertNoError(error, "更新任务状态失败");
}

export async function deletePlan(planId: string, userId: string) {
  if (isDemoMode()) return;
  const supabase = await createClient();
  const { error } = await supabase.from("learning_plans").delete().eq("id", planId).eq("user_id", userId);
  assertNoError(error, "删除学习计划失败");
}

export { demoInput, demoPlan };
