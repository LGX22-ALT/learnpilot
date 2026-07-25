import { requireApiUser } from "@/lib/auth";
import { createScheduleBlock, getPlanBundle } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { scheduleBlockCreateSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const input = scheduleBlockCreateSchema.parse(await request.json());
    const bundle = await getPlanBundle(input.planId, user.id);
    const taskExists = bundle?.plan.content.weeks.some((week) => week.tasks.some((task) => task.id === input.taskId));
    if (!bundle || !taskExists) return Response.json({ error: "计划或任务不存在" }, { status: 404 });
    return Response.json(await createScheduleBlock(user.id, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
