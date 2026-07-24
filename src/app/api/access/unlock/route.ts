import { cookies } from "next/headers";
import { accessCookie, createAccessToken, verifyAccessCode, verifyAccessToken } from "@/lib/access";
import { getServerEnv, isDemoMode } from "@/lib/env";
import { errorResponse } from "@/lib/http";
import { unlockSchema } from "@/lib/schemas";

export async function GET() {
  if (isDemoMode()) return Response.json({ unlocked: true });
  try {
    const env = getServerEnv();
    const cookieStore = await cookies();
    return Response.json({
      unlocked: verifyAccessToken(
        cookieStore.get(accessCookie.name)?.value,
        env.ACCESS_SESSION_SECRET,
      ),
    });
  } catch {
    return Response.json({ unlocked: false });
  }
}

export async function POST(request: Request) {
  try {
    if (isDemoMode()) return Response.json({ unlocked: true });
    const env = getServerEnv();
    const input = unlockSchema.parse(await request.json());
    if (!verifyAccessCode(input.code, env.DEMO_ACCESS_CODE)) {
      return Response.json({ error: "访问码不正确" }, { status: 401 });
    }
    const cookieStore = await cookies();
    cookieStore.set(
      accessCookie.name,
      createAccessToken(env.ACCESS_SESSION_SECRET),
      accessCookie.options,
    );
    return Response.json({ unlocked: true });
  } catch (error) {
    return errorResponse(error);
  }
}
