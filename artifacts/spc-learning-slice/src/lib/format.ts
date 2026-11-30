export const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};
export const jobTitle = (role: string, company: string) => (role || "Untitled role") + (company ? ` · ${company}` : "");
