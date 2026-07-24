import Link from "next/link";
import { BookOpen, History, LayoutDashboard, LogOut, Plus } from "lucide-react";
import type { AppUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const nav = [
  { href: "/dashboard", label: "概览", icon: LayoutDashboard },
  { href: "/plans/new", label: "新建计划", icon: Plus },
  { href: "/dashboard#plans", label: "我的计划", icon: BookOpen },
  { href: "/dashboard#recent", label: "最近更新", icon: History },
];

export function AppShell({ user, children }: { user: AppUser; children: React.ReactNode }) {
  const initial = user.name.slice(0, 1).toUpperCase();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-head"><Logo /></div>
        <nav className="sidebar-nav" aria-label="主导航">
          {nav.map((item) => (
            <Link href={item.href} key={item.href} className="nav-item">
              <item.icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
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
    </div>
  );
}
