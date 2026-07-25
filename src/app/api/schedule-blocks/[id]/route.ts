import { requireApiUser } from "@/lib/auth";
import { deleteScheduleBlock, updateScheduleBlock } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { scheduleBlockUpdateSchema } from "@/lib/schemas";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const input = scheduleBlockUpdateSchema.parse(await request.json());
    return Response.json(await updateScheduleBlock(user.id, id, input));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    await deleteScheduleBlock(user.id, id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
