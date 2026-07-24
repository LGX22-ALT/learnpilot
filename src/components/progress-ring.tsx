export function ProgressRing({ value, size = 74 }: { value: number; size?: number }) {
  const normalized = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="progress-ring"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(var(--green) ${normalized}%, var(--line) 0)`,
      }}
      aria-label={`完成进度 ${normalized}%`}
      role="img"
    >
      <span>{normalized}<small>%</small></span>
    </div>
  );
}
