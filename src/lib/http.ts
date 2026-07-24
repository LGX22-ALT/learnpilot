import { cookies } from "next/headers";
import { verifyAccessToken, accessCookie } from "@/lib/access";
import { getServerEnv, isDemoMode } from "@/lib/env";

export function errorResponse(error: unknown) {
  if (error instanceof Response) return error;
  return Response.json(
    { error: error instanceof Error ? error.message : "服务器处理请求失败" },
    { status: 500 },
  );
}

export async function requireGenerationAccess() {
  if (isDemoMode()) return;
  const env = getServerEnv();
  const cookieStore = await cookies();
  const token = cookieStore.get(accessCookie.name)?.value;
  if (!verifyAccessToken(token, env.ACCESS_SESSION_SECRET)) {
    throw new Response("需要输入有效的演示访问码", { status: 403 });
  }
}
