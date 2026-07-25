import { requireApiUser } from "@/lib/auth";
import { createStudySession, getPlanBundle, setTaskProgress } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { studySessionCreateSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const input = studySessionCreateSchema.parse(await request.json());
    const bundle = await getPlanBundle(input.planId, user.id);
    const taskExists = bundle?.plan.content.weeks.some((week) => week.tasks.some((task) => task.id === input.taskId));
    if (!bundle || !taskExists) return Response.json({ error: "计划或任务不存在" }, { status: 404 });
    const session = await createStudySession(user.id, input);
    if (input.completeTask) await setTaskProgress(input.planId, input.taskId, true);
    return Response.json(session, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
