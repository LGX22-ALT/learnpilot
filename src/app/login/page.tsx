import { ArrowUpRight, Check, Clock3, Route } from "lucide-react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { LoginButton } from "@/components/login-button";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata = { title: "登录" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getUser();
  if (user) redirect("/dashboard");
  const params = await searchParams;

  return (
    <main className="login-page">
      <header className="login-header"><Logo /><ThemeToggle /></header>
      <section className="login-layout">
        <div className="login-copy">
          <span className="eyebrow">AI STUDY OPERATING SYSTEM</span>
          <h1>把学习目标，变成每周能完成的路线。</h1>
          <p>以时间约束为起点，让目标、任务、检查点和进度保持在同一条路径上。</p>
          <LoginButton />
          {params.error && <p className="form-error">GitHub 授权未完成，请重试。</p>}
          <small className="privacy-note">登录即创建私有工作区。计划默认仅你可见。</small>
        </div>
        <div className="route-preview" aria-label="学习路线预览">
          <div className="preview-top"><span>全栈开发进阶</span><strong>6 周</strong></div>
          <div className="route-line">
            {[
              ["01", "工程基础", true],
              ["02", "数据与认证", true],
              ["03", "AI 流式交互", false],
              ["04", "产品闭环", false],
            ].map(([number, title, done]) => (
              <div className="route-node" key={String(number)}>
                <span className={done ? "node-dot done" : "node-dot"}>{done ? <Check size={14} /> : number}</span>
                <div><strong>{title}</strong><small>{done ? "已完成" : "待推进"}</small></div>
                <ArrowUpRight size={16} />
              </div>
            ))}
          </div>
          <div className="preview-foot"><span><Clock3 size={15} />每周 8 小时</span><span><Route size={15} />12 个交付物</span></div>
        </div>
      </section>
    </main>
  );
}
