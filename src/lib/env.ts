import { z } from "zod";

const serverEnvSchema = z.object({
  AI_BASE_URL: z.url(),
  AI_MODEL: z.string().min(1),
  AI_API_KEY: z.string().min(1),
  AI_MODE: z.enum(["auto", "full", "text"]).default("auto"),
  DEMO_ACCESS_CODE: z.string().min(8),
  ACCESS_SESSION_SECRET: z.string().min(32),
  AI_DAILY_LIMIT: z.coerce.number().int().positive().default(10),
  AI_MIN_INTERVAL_SECONDS: z.coerce.number().int().nonnegative().default(15),
});

export function getServerEnv() {
  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`服务端环境变量未完整配置：${result.error.issues.map((issue) => issue.path.join(".")).join("、")}`);
  }
  return result.data;
}

export function isDemoMode() {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true" && process.env.VERCEL_ENV !== "production";
}

export function hasSupabaseConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
