import { requireApiUser } from "@/lib/auth";
import { getPlanBundle, setTaskProgress } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { z } from "zod";

const progressSchema = z.object({ completed: z.boolean() });

export async function PATCH(request: Request, context: { params: Promise<{ id: string; taskId: string }> }) {
  try {
    const user = await requireApiUser();
    const { id, taskId } = await context.params;
    const { completed } = progressSchema.parse(await request.json());
    const bundle = await getPlanBundle(id, user.id);
    if (!bundle) return Response.json({ error: "学习计划不存在" }, { status: 404 });
    const taskExists = bundle.plan.content.weeks.some((week) => week.tasks.some((task) => task.id === taskId));
    if (!taskExists) return Response.json({ error: "任务不存在" }, { status: 404 });
    await setTaskProgress(id, taskId, completed);
    return Response.json({ completed, completedAt: completed ? new Date().toISOString() : null });
  } catch (error) {
    return errorResponse(error);
  }
}
