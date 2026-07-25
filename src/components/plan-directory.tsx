"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { PlanCard } from "@/components/plan-card";
import type { PlanRecord } from "@/lib/schemas";

type Status = "all" | PlanRecord["status"];

export function PlanDirectory({ items }: { items: Array<{ plan: PlanRecord; progress: number }> }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const filtered = useMemo(() => items.filter(({ plan }) => {
    const matchesQuery = `${plan.content.title} ${plan.input.goal}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (status === "all" || plan.status === status);
  }), [items, query, status]);

  return (
    <>
      <div className="directory-toolbar">
        <label className="search-field"><Search size={17} /><span className="sr-only">搜索计划</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题或学习目标" /></label>
        <div className="filter-tabs" aria-label="计划状态筛选">
          {(["all", "active", "completed", "archived"] as const).map((value) => <button type="button" key={value} className={status === value ? "active" : ""} aria-pressed={status === value} onClick={() => setStatus(value)}>{value === "all" ? "全部" : value === "active" ? "进行中" : value === "completed" ? "已完成" : "已归档"}</button>)}
        </div>
      </div>
      <div className="directory-summary"><span>显示 {filtered.length} / {items.length} 个计划</span></div>
      {filtered.length ? <div className="plan-grid">{filtered.map(({ plan, progress }) => <PlanCard key={plan.id} plan={plan} progress={progress} />)}</div> : <div className="empty-state compact-empty"><h3>没有匹配的计划</h3><p>调整关键词或状态筛选。</p></div>}
    </>
  );
}
