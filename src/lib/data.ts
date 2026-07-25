import {
  demoDrafts,
  demoInput,
  demoNotes,
  demoPlan,
  demoProgress,
  demoRecord,
  demoReviews,
  demoScheduleBlocks,
  demoSessions,
} from "@/lib/demo-data";
import { isDemoMode } from "@/lib/env";
import type {
  AdjustmentDraft,
  PlanInput,
  PlanRecord,
  PlanRevision,
  PlanChangeSummary,
  ScheduleBlock,
  ScheduleBlockDraft,
  StudyPlan,
  StudySession,
  TaskNote,
  TaskProgress,
  WeeklyReview,
} from "@/lib/schemas";
import { buildInitialScheduleBlocks } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";

export interface PlanBundle {
  plan: PlanRecord;
  revisions: PlanRevision[];
  progress: TaskProgress[];
  scheduleBlocks: ScheduleBlock[];
  sessions: StudySession[];
  notes: TaskNote[];
  reviews: WeeklyReview[];
  drafts: AdjustmentDraft[];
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
      scheduleBlocks: demoScheduleBlocks,
      sessions: demoSessions,
      notes: demoNotes,
      reviews: demoReviews,
      drafts: demoDrafts,
    };
  }

  const supabase = await createClient();
  const [planResult, revisionsResult, progressResult, blocksResult, sessionsResult, notesResult, reviewsResult, draftsResult] = await Promise.all([
    supabase.from("learning_plans").select("*").eq("id", id).eq("user_id", userId).maybeSingle(),
    supabase.from("plan_revisions").select("id, plan_id, revision, instruction, content, created_at").eq("plan_id", id).order("revision", { ascending: false }),
    supabase.from("task_progress").select("plan_id, task_id, completed, completed_at").eq("plan_id", id),
    supabase.from("schedule_blocks").select("*").eq("plan_id", id).order("scheduled_date"),
    supabase.from("study_sessions").select("*").eq("plan_id", id).order("session_date", { ascending: false }),
    supabase.from("task_notes").select("*").eq("plan_id", id),
    supabase.from("weekly_reviews").select("*").eq("plan_id", id).order("week_number", { ascending: false }),
    supabase.from("plan_adjustment_drafts").select("*").eq("plan_id", id).order("created_at", { ascending: false }),
  ]);

  assertNoError(planResult.error, "读取学习计划失败");
  assertNoError(revisionsResult.error, "读取版本记录失败");
  assertNoError(progressResult.error, "读取任务进度失败");
  assertNoError(blocksResult.error, "读取学习日历失败");
  assertNoError(sessionsResult.error, "读取专注记录失败");
  assertNoError(notesResult.error, "读取任务笔记失败");
  assertNoError(reviewsResult.error, "读取周复盘失败");
  assertNoError(draftsResult.error, "读取调整草案失败");
  if (!planResult.data) return null;

  return {
    plan: planResult.data as unknown as PlanRecord,
    revisions: (revisionsResult.data ?? []) as unknown as PlanRevision[],
    progress: (progressResult.data ?? []) as unknown as TaskProgress[],
    scheduleBlocks: (blocksResult.data ?? []) as unknown as ScheduleBlock[],
    sessions: (sessionsResult.data ?? []) as unknown as StudySession[],
    notes: (notesResult.data ?? []) as unknown as TaskNote[],
    reviews: (reviewsResult.data ?? []) as unknown as WeeklyReview[],
    drafts: (draftsResult.data ?? []) as unknown as AdjustmentDraft[],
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
  const { data, error } = await supabase.rpc("create_learning_plan_with_schedule", {
    p_input: input,
    p_content: content,
    p_schedule: buildInitialScheduleBlocks(input, content),
  });
  assertNoError(error, "保存学习计划失败");
  return data as unknown as string;
}

export async function listScheduleBlocks(userId: string, from?: string, to?: string) {
  if (isDemoMode()) return demoScheduleBlocks.map((item) => ({ ...item, user_id: userId }));
  const supabase = await createClient();
  let query = supabase.from("schedule_blocks").select("*").eq("user_id", userId).order("scheduled_date");
  if (from) query = query.gte("scheduled_date", from);
  if (to) query = query.lte("scheduled_date", to);
  const { data, error } = await query;
  assertNoError(error, "读取学习日历失败");
  return (data ?? []) as unknown as ScheduleBlock[];
}

export async function listStudySessions(userId: string, from?: string, to?: string) {
  if (isDemoMode()) return demoSessions.map((item) => ({ ...item, user_id: userId }));
  const supabase = await createClient();
  let query = supabase.from("study_sessions").select("*").eq("user_id", userId).order("session_date", { ascending: false });
  if (from) query = query.gte("session_date", from);
  if (to) query = query.lte("session_date", to);
  const { data, error } = await query;
  assertNoError(error, "读取专注记录失败");
  return (data ?? []) as unknown as StudySession[];
}

export async function createScheduleBlock(userId: string, input: { planId: string; taskId: string; scheduledDate: string; plannedMinutes: number }) {
  if (isDemoMode()) return { ...demoScheduleBlocks[0], id: crypto.randomUUID(), user_id: userId, plan_id: input.planId, task_id: input.taskId, scheduled_date: input.scheduledDate, planned_minutes: input.plannedMinutes };
  const supabase = await createClient();
  const { data, error } = await supabase.from("schedule_blocks").insert({ user_id: userId, plan_id: input.planId, task_id: input.taskId, scheduled_date: input.scheduledDate, planned_minutes: input.plannedMinutes }).select("*").single();
  assertNoError(error, "添加学习时段失败");
  return data as unknown as ScheduleBlock;
}

export async function updateScheduleBlock(userId: string, id: string, input: { scheduledDate?: string; plannedMinutes?: number }) {
  if (isDemoMode()) return { ...demoScheduleBlocks[0], id, user_id: userId, scheduled_date: input.scheduledDate ?? demoScheduleBlocks[0].scheduled_date, planned_minutes: input.plannedMinutes ?? demoScheduleBlocks[0].planned_minutes };
  const updates = { ...(input.scheduledDate ? { scheduled_date: input.scheduledDate } : {}), ...(input.plannedMinutes ? { planned_minutes: input.plannedMinutes } : {}), updated_at: new Date().toISOString() };
  const supabase = await createClient();
  const { data, error } = await supabase.from("schedule_blocks").update(updates).eq("id", id).eq("user_id", userId).select("*").maybeSingle();
  assertNoError(error, "调整学习时段失败");
  if (!data) throw new Response("学习时段不存在", { status: 404 });
  return data as unknown as ScheduleBlock;
}

export async function deleteScheduleBlock(userId: string, id: string) {
  if (isDemoMode()) return;
  const supabase = await createClient();
  const { error } = await supabase.from("schedule_blocks").delete().eq("id", id).eq("user_id", userId);
  assertNoError(error, "删除学习时段失败");
}

export async function createStudySession(userId: string, input: { planId: string; taskId: string; sessionDate: string; durationMinutes: number; startedAt?: string; note: string }) {
  const startedAt = input.startedAt ?? new Date(Date.now() - input.durationMinutes * 60_000).toISOString();
  const endedAt = new Date(new Date(startedAt).getTime() + input.durationMinutes * 60_000).toISOString();
  if (isDemoMode()) return { ...demoSessions[0], id: crypto.randomUUID(), user_id: userId, plan_id: input.planId, task_id: input.taskId, session_date: input.sessionDate, duration_minutes: input.durationMinutes, started_at: startedAt, ended_at: endedAt, note: input.note };
  const supabase = await createClient();
  const { data, error } = await supabase.from("study_sessions").insert({ user_id: userId, plan_id: input.planId, task_id: input.taskId, session_date: input.sessionDate, duration_minutes: input.durationMinutes, started_at: startedAt, ended_at: endedAt, note: input.note }).select("*").single();
  assertNoError(error, "保存专注记录失败");
  return data as unknown as StudySession;
}

export async function upsertTaskNote(userId: string, planId: string, taskId: string, content: string) {
  const result: TaskNote = { user_id: userId, plan_id: planId, task_id: taskId, content, updated_at: new Date().toISOString() };
  if (isDemoMode()) return result;
  const supabase = await createClient();
  const { data, error } = await supabase.from("task_notes").upsert(result, { onConflict: "plan_id,task_id" }).select("*").single();
  assertNoError(error, "保存任务笔记失败");
  return data as unknown as TaskNote;
}

export async function upsertWeeklyReview(userId: string, planId: string, weekNumber: number, input: { energy: number; wins: string; blockers: string; nextConstraint: string }) {
  if (isDemoMode()) return { ...demoReviews[0], id: `demo-review-${weekNumber}`, user_id: userId, plan_id: planId, week_number: weekNumber, energy: input.energy, wins: input.wins, blockers: input.blockers, next_constraint: input.nextConstraint, updated_at: new Date().toISOString() };
  const supabase = await createClient();
  const { data, error } = await supabase.from("weekly_reviews").upsert({ user_id: userId, plan_id: planId, week_number: weekNumber, energy: input.energy, wins: input.wins, blockers: input.blockers, next_constraint: input.nextConstraint, updated_at: new Date().toISOString() }, { onConflict: "plan_id,week_number" }).select("*").single();
  assertNoError(error, "保存周复盘失败");
  return data as unknown as WeeklyReview;
}

export async function createAdjustmentDraft(userId: string, planId: string, reviewId: string, content: StudyPlan, schedule: ScheduleBlockDraft[], summary: PlanChangeSummary) {
  const draft = { user_id: userId, plan_id: planId, review_id: reviewId, proposed_content: content, proposed_schedule: schedule, change_summary: summary };
  if (isDemoMode()) return { ...draft, id: "demo-draft", status: "pending", expires_at: new Date(Date.now() + 86_400_000).toISOString(), created_at: new Date().toISOString() } as AdjustmentDraft;
  const supabase = await createClient();
  const { data, error } = await supabase.from("plan_adjustment_drafts").insert(draft).select("*").single();
  assertNoError(error, "保存 AI 调整草案失败");
  return data as unknown as AdjustmentDraft;
}

export async function confirmAdjustmentDraft(userId: string, draftId: string) {
  if (isDemoMode()) return 3;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("confirm_plan_adjustment", { p_draft_id: draftId });
  assertNoError(error, "确认调整草案失败");
  return data as unknown as number;
}

export async function dismissAdjustmentDraft(userId: string, draftId: string) {
  if (isDemoMode()) return;
  const supabase = await createClient();
  const { error } = await supabase.from("plan_adjustment_drafts").update({ status: "dismissed" }).eq("id", draftId).eq("user_id", userId).eq("status", "pending");
  assertNoError(error, "忽略调整草案失败");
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
