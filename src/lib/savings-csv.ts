import type { SavingsEntry } from "./trip-store";

function textCell(value: string) {
  // Spare spreadsheet readers from interpreting member-entered text as formulas.
  const escaped = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + escaped.replaceAll('"', '""') + '"';
}

export function savingsCsv(entries: SavingsEntry[]) {
  const lines = ["Date (UTC),Contributor,Amount (INR),Note"];
  for (const entry of entries) {
    const timestamp = entry.createdAt as { toDate?: () => Date } | undefined;
    const date = timestamp?.toDate?.().toISOString() ?? "";
    lines.push([textCell(date), textCell(entry.displayName), entry.amount, textCell(entry.note ?? "")].join(","));
  }
  return "\uFEFF" + lines.join("\r\n");
}

export function downloadSavings(entries: SavingsEntry[]) {
  const url = URL.createObjectURL(new Blob([savingsCsv(entries)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "mytripbud-savings.csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
