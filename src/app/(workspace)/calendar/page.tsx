import { CalendarDays } from "lucide-react";
import { CalendarWorkspace } from "@/components/calendar-workspace";
import { requireUser } from "@/lib/auth";
import { listPlans, listScheduleBlocks } from "@/lib/data";

export const metadata = { title: "学习日历" };

function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default async function CalendarPage() {
  const user = await requireUser();
  const [plans, blocks] = await Promise.all([listPlans(user.id), listScheduleBlocks(user.id)]);
  const today = dateKey();
  const calendarPlans = plans.map((plan) => ({ id: plan.id, title: plan.content.title, tasks: plan.content.weeks.flatMap((week) => week.tasks.map((task) => ({ id: task.id, title: task.title, hours: task.hours }))) }));

  return <div className="calendar-page">
    <section className="page-heading"><div><span className="eyebrow">EXECUTION CALENDAR</span><h1>学习日历</h1><p>把任务拆成今天真正能完成的学习时段。</p></div><span className="heading-mark"><CalendarDays size={22} />{blocks.length} 个时段</span></section>
    {plans.length ? <CalendarWorkspace plans={calendarPlans} initialBlocks={blocks} initialMonth={today.slice(0, 7)} today={today} /> : <div className="empty-state"><h3>先创建一份学习计划</h3><p>生成计划后会自动拆分学习时段。</p></div>}
  </div>;
}
