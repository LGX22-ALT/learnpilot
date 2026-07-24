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

export type StudyTask = z.infer<typeof taskSchema>;
export type StudyWeek = z.infer<typeof weekSchema>;
export type StudyPlan = z.infer<typeof studyPlanSchema>;
export type PlanInput = z.infer<typeof planInputSchema>;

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
