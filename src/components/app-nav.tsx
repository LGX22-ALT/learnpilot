"use client";

import { CalendarDays, LayoutDashboard, Library, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/dashboard", label: "今日", icon: LayoutDashboard },
  { href: "/calendar", label: "日历", icon: CalendarDays },
  { href: "/plans", label: "计划", icon: Library },
  { href: "/plans/new", label: "新建", icon: Plus },
];

export function AppNav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={mobile ? "mobile-nav" : "sidebar-nav"} aria-label={mobile ? "移动端主导航" : "主导航"}>
      {nav.map((item) => {
        const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link href={item.href} key={item.href} className={active ? "nav-item active" : "nav-item"} aria-current={active ? "page" : undefined}>
            <item.icon size={18} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
