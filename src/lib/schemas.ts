import { z } from "zod";

export const taskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(500),
  hours: z.number().positive().max(40),
  deliverable: z.string().min(1).max(240),
});

export const weekSchema = z.object({
  week: z.number().int().positive(),
  dateRange: z.string().min(1),
  theme: z.string().min(1).max(120),
  objective: z.string().min(1).max(400),
  hours: z.number().positive().max(80),
  tasks: z.array(taskSchema).min(1).max(8),
  checkpoint: z.string().min(1).max(300),
});

export const studyPlanSchema = z.object({
  title: z.string().min(1).max(100),
  summary: z.string().min(1).max(800),
  outcome: z.string().min(1).max(500),
  milestones: z.array(
    z.object({
      week: z.number().int().positive(),
      title: z.string().min(1).max(120),
      evidence: z.string().min(1).max(300),
    }),
  ).min(1).max(8),
  weeks: z.array(weekSchema).min(1).max(52),
  risks: z.array(
    z.object({
      risk: z.string().min(1).max(200),
      response: z.string().min(1).max(300),
    }),
  ).min(1).max(8),
  adjustmentTips: z.array(z.string().min(1).max(240)).min(1).max(8),
  resourceKeywords: z.array(z.string().min(1).max(120)).min(1).max(12),
});

export const planInputSchema = z.object({
  goal: z.string().trim().min(6, "请具体描述学习目标").max(500),
  currentLevel: z.string().trim().min(2).max(200),
  targetOutcome: z.string().trim().min(4).max(300),
  startDate: z.iso.date(),
  durationWeeks: z.number().int().min(2).max(24),
  weeklyHours: z.number().min(1).max(40),
  preferences: z.string().trim().min(2).max(300),
  availableDays: z.array(z.number().int().min(0).max(6)).min(1),
  constraints: z.string().trim().max(500).default(""),
});

export const unlockSchema = z.object({
  code: z.string().min(1).max(256),
});

export const refineSchema = z.object({
  instruction: z.string().trim().min(4).max(500),
});

export const scheduleBlockDraftSchema = z.object({
  taskId: z.string().min(1),
  scheduledDate: z.iso.date(),
  plannedMinutes: z.number().int().min(5).max(480),
});

export const scheduleBlockCreateSchema = scheduleBlockDraftSchema.extend({
  planId: z.string().min(1),
});

export const scheduleBlockUpdateSchema = z.object({
  scheduledDate: z.iso.date().optional(),
  plannedMinutes: z.number().int().min(5).max(480).optional(),
}).refine((value) => value.scheduledDate !== undefined || value.plannedMinutes !== undefined, {
  message: "至少修改一个排期字段",
});

export const studySessionCreateSchema = z.object({
  planId: z.string().min(1),
  taskId: z.string().min(1),
  sessionDate: z.iso.date(),
  durationMinutes: z.number().int().min(1).max(720),
  startedAt: z.iso.datetime({ offset: true }).optional(),
  note: z.string().trim().max(1000).default(""),
  completeTask: z.boolean().default(false),
});

export const taskNoteInputSchema = z.object({
  content: z.string().max(5000),
});

export const weeklyReviewInputSchema = z.object({
  energy: z.number().int().min(1).max(5),
  wins: z.string().trim().min(2, "请记录本周收获").max(2000),
  blockers: z.string().trim().max(2000).default(""),
  nextConstraint: z.string().trim().max(1000).default(""),
});

export const adjustmentPreviewInputSchema = z.object({
  weekNumber: z.number().int().positive(),
});

export type StudyTask = z.infer<typeof taskSchema>;
export type StudyWeek = z.infer<typeof weekSchema>;
export type StudyPlan = z.infer<typeof studyPlanSchema>;
export type PlanInput = z.infer<typeof planInputSchema>;
export type ScheduleBlockDraft = z.infer<typeof scheduleBlockDraftSchema>;

export interface PlanRecord {
  id: string;
  user_id: string;
  input: PlanInput;
  content: StudyPlan;
  status: "active" | "completed" | "archived";
  current_revision: number;
  created_at: string;
  updated_at: string;
}

export interface PlanRevision {
  id: string;
  plan_id: string;
  revision: number;
  instruction: string | null;
  content: StudyPlan;
  created_at: string;
}

export interface TaskProgress {
  plan_id: string;
  task_id: string;
  completed: boolean;
  completed_at: string | null;
}

export interface ScheduleBlock {
  id: string;
  user_id: string;
  plan_id: string;
  task_id: string;
  scheduled_date: string;
  planned_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  plan_id: string;
  task_id: string;
  session_date: string;
  duration_minutes: number;
  started_at: string;
  ended_at: string;
  note: string;
  created_at: string;
}

export interface TaskNote {
  user_id: string;
  plan_id: string;
  task_id: string;
  content: string;
  updated_at: string;
}

export interface WeeklyReview {
  id: string;
  user_id: string;
  plan_id: string;
  week_number: number;
  energy: number;
  wins: string;
  blockers: string;
  next_constraint: string;
  created_at: string;
  updated_at: string;
}

export interface PlanChangeItem {
  type: "added" | "removed" | "changed";
  taskId: string;
  title: string;
  detail: string;
}

export interface PlanChangeSummary {
  added: number;
  removed: number;
  changed: number;
  totalHoursBefore: number;
  totalHoursAfter: number;
  items: PlanChangeItem[];
}

export interface AdjustmentDraft {
  id: string;
  user_id: string;
  plan_id: string;
  review_id: string;
  proposed_content: StudyPlan;
  proposed_schedule: ScheduleBlockDraft[];
  change_summary: PlanChangeSummary;
  status: "pending" | "confirmed" | "dismissed";
  expires_at: string;
  created_at: string;
}

export interface ExecutionOverview {
  plannedMinutesThisWeek: number;
  actualMinutesThisWeek: number;
  completedTasks: number;
  totalTasks: number;
  overdueBlocks: number;
  streakDays: number;
}
