import { requireApiUser } from "@/lib/auth";
import { getPlanBundle, upsertWeeklyReview } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { weeklyReviewInputSchema } from "@/lib/schemas";

export async function PUT(request: Request, context: { params: Promise<{ id: string; week: string }> }) {
  try {
    const user = await requireApiUser();
    const { id, week } = await context.params;
    const weekNumber = Number(week);
    const input = weeklyReviewInputSchema.parse(await request.json());
    const bundle = await getPlanBundle(id, user.id);
    if (!bundle || !Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > bundle.plan.content.weeks.length) {
      return Response.json({ error: "计划或周次不存在" }, { status: 404 });
    }
    return Response.json(await upsertWeeklyReview(user.id, id, weekNumber, input));
  } catch (error) {
    return errorResponse(error);
  }
}
