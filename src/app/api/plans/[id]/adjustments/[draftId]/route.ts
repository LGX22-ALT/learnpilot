import { requireApiUser } from "@/lib/auth";
import { confirmAdjustmentDraft, dismissAdjustmentDraft, getPlanBundle } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { isDemoMode } from "@/lib/env";

async function getOwnedDraft(planId: string, draftId: string, userId: string) {
  const bundle = await getPlanBundle(planId, userId);
  const draft = bundle?.drafts.find((item) => item.id === draftId);
  if (!bundle || !draft) throw new Response("调整草案不存在", { status: 404 });
  return draft;
}

export async function POST(_request: Request, context: { params: Promise<{ id: string; draftId: string }> }) {
  try {
    const user = await requireApiUser();
    const { id, draftId } = await context.params;
    if (isDemoMode() && draftId === "demo-draft") return Response.json({ revision: 3 });
    const draft = await getOwnedDraft(id, draftId, user.id);
    if (draft.status !== "pending") return Response.json({ error: "草案已经处理" }, { status: 409 });
    if (new Date(draft.expires_at).getTime() <= Date.now()) return Response.json({ error: "草案已过期" }, { status: 410 });
    return Response.json({ revision: await confirmAdjustmentDraft(user.id, draftId) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string; draftId: string }> }) {
  try {
    const user = await requireApiUser();
    const { id, draftId } = await context.params;
    if (isDemoMode() && draftId === "demo-draft") return new Response(null, { status: 204 });
    await getOwnedDraft(id, draftId, user.id);
    await dismissAdjustmentDraft(user.id, draftId);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
