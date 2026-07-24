import { requireApiUser } from "@/lib/auth";
import { deletePlan, getPlanBundle } from "@/lib/data";
import { errorResponse } from "@/lib/http";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const bundle = await getPlanBundle(id, user.id);
    if (!bundle) return Response.json({ error: "学习计划不存在" }, { status: 404 });
    return Response.json(bundle);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    await deletePlan(id, user.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
