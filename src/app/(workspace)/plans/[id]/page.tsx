import { notFound } from "next/navigation";
import { PlanWorkspace } from "@/components/plan-workspace";
import { requireUser } from "@/lib/auth";
import { getPlanBundle } from "@/lib/data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const bundle = await getPlanBundle(id, user.id);
  return { title: bundle?.plan.content.title ?? "学习计划" };
}

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const bundle = await getPlanBundle(id, user.id);
  if (!bundle) notFound();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return <PlanWorkspace bundle={bundle} today={today} />;
}
