"use client";

import { Check, KeyRound, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

export function AccessUnlock({ onChange }: { onChange: (unlocked: boolean) => void }) {
  const [status, setStatus] = useState<"checking" | "locked" | "unlocked">("checking");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/access/unlock")
      .then((response) => response.json())
      .then((data: { unlocked: boolean }) => {
        setStatus(data.unlocked ? "unlocked" : "locked");
        onChange(data.unlocked);
      })
      .catch(() => setStatus("locked"));
  }, [onChange]);

  async function unlock() {
    setError("");
    setStatus("checking");
    const response = await fetch("/api/access/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error ?? "访问码验证失败");
      setStatus("locked");
      onChange(false);
      return;
    }
    setStatus("unlocked");
    setCode("");
    onChange(true);
  }

  if (status === "unlocked") {
    return <div className="access-status unlocked"><Check size={16} />AI 生成权限已解锁</div>;
  }

  return (
    <div className="access-gate">
      <div className="access-copy"><span className="access-icon"><KeyRound size={17} /></span><div><strong>演示访问码</strong><small>用于保护模型调用额度</small></div></div>
      <div className="access-input-row">
        <input aria-label="演示访问码" type="password" value={code} onChange={(event) => setCode(event.target.value)} placeholder="输入访问码" disabled={status === "checking"} />
        <button className="button button-secondary" type="button" onClick={() => void unlock()} disabled={!code || status === "checking"}>{status === "checking" ? <LoaderCircle className="spin" size={16} /> : "解锁"}</button>
      </div>
      {error && <span className="form-error" role="alert">{error}</span>}
    </div>
  );
}
