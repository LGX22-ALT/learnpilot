"use client";

import { Check, LoaderCircle, MessageSquareText, X } from "lucide-react";
import { useState } from "react";

export function TaskNoteButton({ planId, taskId, taskTitle, initialNote = "", compact = false }: { planId: string; taskId: string; taskTitle: string; initialNote?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setSaving(true);
    setSaved(false);
    setError("");
    const response = await fetch(`/api/plans/${planId}/tasks/${encodeURIComponent(taskId)}/note`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => null) as { error?: string } | null;
      setError(result?.error ?? "笔记保存失败");
    } else {
      setSaved(true);
    }
    setSaving(false);
  }

  return (
    <>
      <button className={compact ? "icon-button task-tool" : "button button-secondary button-small"} type="button" onClick={() => setOpen(true)} title="任务笔记" aria-label={`编辑笔记：${taskTitle}`}><MessageSquareText size={compact ? 16 : 15} />{!compact && "笔记"}</button>
      {open && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
        <section className="modal-panel note-modal" role="dialog" aria-modal="true" aria-labelledby="note-title">
          <button className="icon-button modal-close" type="button" onClick={() => setOpen(false)} aria-label="关闭"><X size={18} /></button>
          <span className="modal-icon"><MessageSquareText size={20} /></span>
          <h2 id="note-title">任务笔记</h2>
          <p>{taskTitle}</p>
          <textarea aria-label="任务笔记内容" value={content} onChange={(event) => { setContent(event.target.value); setSaved(false); }} onBlur={() => content !== initialNote && void save()} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") void save(); }} rows={10} maxLength={5000} placeholder="记录理解、卡点、链接或下一步…" />
          <div className="modal-footer"><span>{content.length}/5000</span>{saved && <span className="saved-state"><Check size={14} />已保存</span>}<button className="button button-primary" type="button" onClick={() => void save()} disabled={saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />}保存笔记</button></div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </section>
      </div>}
    </>
  );
}
