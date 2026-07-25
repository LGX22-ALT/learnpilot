export interface CalendarExportItem {
  id: string;
  date: string;
  plannedMinutes: number;
  taskTitle: string;
  planTitle: string;
  url: string;
}

function escapeText(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll(",", "\\,").replaceAll(";", "\\;");
}

function nextDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10).replaceAll("-", "");
}

export function buildIcs(items: CalendarExportItem[]) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LearnPilot//Study Calendar//ZH-CN", "CALSCALE:GREGORIAN"];
  for (const item of items) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeText(item.id)}@learnpilot`,
      `DTSTAMP:${new Date(0).toISOString().replaceAll(/[-:]/g, "").replace(".000", "")}`,
      `DTSTART;VALUE=DATE:${item.date.replaceAll("-", "")}`,
      `DTEND;VALUE=DATE:${nextDate(item.date)}`,
      `SUMMARY:${escapeText(item.taskTitle)}`,
      `DESCRIPTION:${escapeText(`${item.planTitle} · 计划 ${item.plannedMinutes} 分钟`)}`,
      `URL:${escapeText(item.url)}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}
