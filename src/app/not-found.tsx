import Link from "next/link";
import { ArrowLeft, MapPinned } from "lucide-react";

export default function NotFound() {
  return <main className="standalone-state"><MapPinned size={28} /><h1>没有找到这条学习路线</h1><p>它可能已被删除，或不属于当前账号。</p><Link href="/dashboard" className="button button-primary"><ArrowLeft size={16} />返回概览</Link></main>;
}
