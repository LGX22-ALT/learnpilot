import { redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export interface AppUser {
  id: string;
  email?: string;
  name: string;
  avatarUrl?: string;
}

export async function getUser(): Promise<AppUser | null> {
  if (isDemoMode()) {
    return { id: "demo-user", email: "demo@learnpilot.dev", name: "演示学习者" };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) return null;
    const metadata = data.claims.user_metadata as Record<string, string> | undefined;
    return {
      id: data.claims.sub,
      email: typeof data.claims.email === "string" ? data.claims.email : undefined,
      name: metadata?.full_name ?? metadata?.user_name ?? "学习者",
      avatarUrl: metadata?.avatar_url,
    };
  } catch {
    return null;
  }
}

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireApiUser() {
  const user = await getUser();
  if (!user) throw new Response("未登录或会话已过期", { status: 401 });
  return user;
}
