import { demoPlanStream, planStreamHeaders, streamPlan } from "@/lib/ai";
import { requireApiUser } from "@/lib/auth";
import { consumeQuota, getPlanBundle, revisePlan } from "@/lib/data";
import { getServerEnv, isDemoMode } from "@/lib/env";
import { errorResponse, requireGenerationAccess } from "@/lib/http";
import { refineSchema } from "@/lib/schemas";

export const maxDuration = 120;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    await requireGenerationAccess();
    const { id } = await context.params;
    const { instruction } = refineSchema.parse(await request.json());
    const bundle = await getPlanBundle(id, user.id);
    if (!bundle) return Response.json({ error: "学习计划不存在" }, { status: 404 });

    if (isDemoMode()) {
      return new Response(demoPlanStream(bundle.plan.content, id), { headers: planStreamHeaders });
    }

    const env = getServerEnv();
    await consumeQuota(env.AI_DAILY_LIMIT, env.AI_MIN_INTERVAL_SECONDS);
    const stream = streamPlan({
      input: bundle.plan.input,
      current: bundle.plan.content,
      instruction,
      onComplete: async (plan) => ({
        planId: id,
        revision: await revisePlan(id, instruction, plan),
      }),
    });
    return new Response(stream, { headers: planStreamHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}
