import { createPlan, consumeQuota, demoPlan } from "@/lib/data";
import { demoPlanStream, planStreamHeaders, streamPlan } from "@/lib/ai";
import { getServerEnv, isDemoMode } from "@/lib/env";
import { errorResponse, requireGenerationAccess } from "@/lib/http";
import { planInputSchema } from "@/lib/schemas";
import { requireApiUser } from "@/lib/auth";

export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    await requireApiUser();
    await requireGenerationAccess();
    const input = planInputSchema.parse(await request.json());

    if (isDemoMode()) {
      return new Response(demoPlanStream(demoPlan, "demo-plan"), { headers: planStreamHeaders });
    }

    const env = getServerEnv();
    await consumeQuota(env.AI_DAILY_LIMIT, env.AI_MIN_INTERVAL_SECONDS);
    const stream = streamPlan({
      input,
      onComplete: async (plan) => ({ planId: await createPlan(input, plan), revision: 1 }),
    });
    return new Response(stream, { headers: planStreamHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}
