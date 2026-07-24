"use client";

import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, LoaderCircle, Sparkles, Target } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { AccessUnlock } from "@/components/access-unlock";
import { planInputSchema, type PlanInput, type StudyPlan } from "@/lib/schemas";
import { readPlanStream } from "@/lib/stream-client";

const dayOptions = [
  [1, "一"], [2, "二"], [3, "三"], [4, "四"], [5, "五"], [6, "六"], [0, "日"],
] as const;

function localDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const initialForm: PlanInput = {
  goal: "",
  currentLevel: "",
  targetOutcome: "",
  startDate: localDate(),
  durationWeeks: 6,
  weeklyHours: 8,
  preferences: "项目驱动，理论与实践结合",
  availableDays: [2, 4, 6],
  constraints: "",
};

export function PlanWizard() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [unlocked, setUnlocked] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [status, setStatus] = useState("等待生成");
  const [partial, setPartial] = useState<Partial<StudyPlan> | null>(null);
  const [error, setError] = useState("");
  const onAccessChange = useCallback((value: boolean) => setUnlocked(value), []);

  const totalHours = useMemo(() => form.durationWeeks * form.weeklyHours, [form.durationWeeks, form.weeklyHours]);

  function update<K extends keyof PlanInput>(key: K, value: PlanInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleDay(day: number) {
    setForm((current) => ({
      ...current,
      availableDays: current.availableDays.includes(day)
        ? current.availableDays.filter((item) => item !== day)
        : [...current.availableDays, day],
    }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const parsed = planInputSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "请检查输入内容");
      return;
    }
    if (!unlocked) {
      setError("请先输入演示访问码");
      return;
    }

    setGenerating(true);
    setPartial(null);
    setStatus("正在连接模型…");
    try {
      const response = await fetch("/api/plans/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      await readPlanStream(response, (streamEvent) => {
        if (streamEvent.type === "status") setStatus(streamEvent.message);
        if (streamEvent.type === "partial") {
          setPartial(streamEvent.plan as Partial<StudyPlan>);
          setStatus("正在编排学习路线…");
        }
        if (streamEvent.type === "error") throw new Error(streamEvent.message);
        if (streamEvent.type === "complete") {
          setPartial(streamEvent.plan);
          setStatus("计划已保存");
          router.push(`/plans/${streamEvent.planId}`);
        }
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "生成失败，请重试");
      setStatus("生成中断");
      setGenerating(false);
    }
  }

  return (
    <div className="wizard-page">
      <div className="wizard-heading">
        <div><Link href="/dashboard" className="back-link"><ArrowLeft size={16} />返回概览</Link><h1>创建学习路线</h1><p>先确定成果，再分配时间。</p></div>
        <div className="hour-summary"><span>{totalHours}</span><small>总规划小时</small></div>
      </div>

      <AccessUnlock onChange={onAccessChange} />

      <div className="wizard-layout">
        <form className="wizard-form" onSubmit={submit}>
          <section className="form-section">
            <div className="form-section-title"><span>01</span><div><h2>目标与起点</h2><p>定义可验证的学习结果</p></div></div>
            <label className="field field-wide"><span>学习目标</span><textarea value={form.goal} onChange={(event) => update("goal", event.target.value)} placeholder="例如：系统掌握数据分析，并完成一份可展示的业务分析报告" rows={3} maxLength={500} required /></label>
            <div className="field-grid">
              <label className="field"><span>当前水平</span><input value={form.currentLevel} onChange={(event) => update("currentLevel", event.target.value)} placeholder="已有知识、经验或卡点" required /></label>
              <label className="field"><span>目标成果</span><input value={form.targetOutcome} onChange={(event) => update("targetOutcome", event.target.value)} placeholder="最终可以独立完成什么" required /></label>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-title"><span>02</span><div><h2>时间边界</h2><p>计划会严格遵守这些约束</p></div></div>
            <div className="field-grid three">
              <label className="field"><span>开始日期</span><input type="date" value={form.startDate} onChange={(event) => update("startDate", event.target.value)} required /></label>
              <label className="field"><span>学习周期</span><div className="input-suffix"><input type="number" min={2} max={24} value={form.durationWeeks} onChange={(event) => update("durationWeeks", Number(event.target.value))} /><em>周</em></div></label>
              <label className="field"><span>每周投入</span><div className="input-suffix"><input type="number" min={1} max={40} step={0.5} value={form.weeklyHours} onChange={(event) => update("weeklyHours", Number(event.target.value))} /><em>小时</em></div></label>
            </div>
            <fieldset className="field day-field"><legend>可学习日期</legend><div className="day-selector">{dayOptions.map(([value, label]) => <button type="button" className={form.availableDays.includes(value) ? "day active" : "day"} onClick={() => toggleDay(value)} key={value} aria-pressed={form.availableDays.includes(value)}>周{label}</button>)}</div></fieldset>
          </section>

          <section className="form-section">
            <div className="form-section-title"><span>03</span><div><h2>学习方式</h2><p>决定任务类型与节奏</p></div></div>
            <label className="field field-wide"><span>学习偏好</span><input value={form.preferences} onChange={(event) => update("preferences", event.target.value)} placeholder="项目驱动、视频优先、偏好中文材料…" required /></label>
            <label className="field field-wide"><span>补充约束 <small>选填</small></span><textarea value={form.constraints} onChange={(event) => update("constraints", event.target.value)} placeholder="例如：工作日晚上最多 1 小时，不安排付费课程" rows={2} maxLength={500} /></label>
          </section>

          {error && <div className="error-banner" role="alert">{error}</div>}
          <button className="button button-primary generate-button" type="submit" disabled={generating || !unlocked}>{generating ? <><LoaderCircle className="spin" size={18} />{status}</> : <><Sparkles size={18} />生成学习路线<ArrowRight size={17} /></>}</button>
        </form>

        <aside className="generation-preview">
          <div className="preview-label"><span className={generating ? "pulse-dot" : "status-dot"} />{status}</div>
          {partial ? (
            <div className="partial-content">
              <span className="eyebrow">LIVE PLAN</span>
              <h2>{partial.title ?? "正在命名路线…"}</h2>
              <p>{partial.summary ?? "正在分析目标…"}</p>
              <div className="partial-stats"><span><CalendarDays size={17} />{partial.weeks?.length ?? 0} 周已编排</span><span><Clock3 size={17} />{form.weeklyHours}h / 周</span></div>
              <div className="mini-timeline">{partial.weeks?.slice(0, 5).map((week) => <div key={week.week}><span>{String(week.week).padStart(2, "0")}</span><strong>{week.theme}</strong><Check size={15} /></div>)}</div>
            </div>
          ) : (
            <div className="preview-placeholder">
              <span className="placeholder-icon"><Target size={24} /></span>
              <h3>学习路线预览</h3>
              <div className="skeleton-lines"><i /><i /><i /></div>
              <div className="constraint-summary"><span><CalendarDays size={16} />{form.durationWeeks} 周</span><span><Clock3 size={16} />{form.weeklyHours} 小时 / 周</span><span><Target size={16} />{form.targetOutcome || "待定义成果"}</span></div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
