import { requireApiUser } from "@/lib/auth";
import { getPlanBundle, restorePlan } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { z } from "zod";

const restoreSchema = z.object({ revision: z.number().int().positive() });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const { revision } = restoreSchema.parse(await request.json());
    const bundle = await getPlanBundle(id, user.id);
    if (!bundle || !bundle.revisions.some((item) => item.revision === revision)) {
      return Response.json({ error: "历史版本不存在" }, { status: 404 });
    }
    const nextRevision = await restorePlan(id, revision);
    return Response.json({ revision: nextRevision });
  } catch (error) {
    return errorResponse(error);
  }
}
