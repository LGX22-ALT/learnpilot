import Link from "next/link";
import { LogOut, Plus } from "lucide-react";
import type { AppUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppNav } from "@/components/app-nav";

export function AppShell({ user, children }: { user: AppUser; children: React.ReactNode }) {
  const initial = user.name.slice(0, 1).toUpperCase();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-head"><Logo /></div>
        <AppNav />
        <div className="sidebar-foot">
          <div className="user-summary">
            <span className="avatar">{initial}</span>
            <span className="user-copy"><strong>{user.name}</strong><small>{user.email ?? "GitHub 用户"}</small></span>
          </div>
          <form action="/auth/signout" method="post">
            <button className="icon-button" type="submit" title="退出登录" aria-label="退出登录"><LogOut size={18} /></button>
          </form>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <Logo compact />
          <div className="topbar-actions">
            <Link href="/plans/new" className="button button-primary topbar-create"><Plus size={16} />新建计划</Link>
            <ThemeToggle />
            <span className="avatar avatar-small">{initial}</span>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
      <AppNav mobile />
    </div>
  );
}
