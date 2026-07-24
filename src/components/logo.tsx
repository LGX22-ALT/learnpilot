import Link from "next/link";
import { Route } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="logo" aria-label="LearnPilot 工作台">
      <span className="logo-mark"><Route aria-hidden="true" size={20} /></span>
      {!compact && <span>LearnPilot</span>}
    </Link>
  );
}
