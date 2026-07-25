import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { FocusTimerProvider } from "@/components/focus-timer";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <FocusTimerProvider><AppShell user={user}>{children}</AppShell></FocusTimerProvider>;
}
