import { requireApiUser } from "@/lib/auth";
import { getPlanBundle, upsertTaskNote } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { taskNoteInputSchema } from "@/lib/schemas";

export async function PUT(request: Request, context: { params: Promise<{ id: string; taskId: string }> }) {
  try {
    const user = await requireApiUser();
    const { id, taskId } = await context.params;
    const { content } = taskNoteInputSchema.parse(await request.json());
    const bundle = await getPlanBundle(id, user.id);
    const taskExists = bundle?.plan.content.weeks.some((week) => week.tasks.some((task) => task.id === taskId));
    if (!bundle || !taskExists) return Response.json({ error: "计划或任务不存在" }, { status: 404 });
    return Response.json(await upsertTaskNote(user.id, id, taskId, content));
  } catch (error) {
    return errorResponse(error);
  }
}
