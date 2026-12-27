import equity from "@/content/ripple-equity.json";

export const AI_LAB_TASKS = ["EXP-001", "EXP-003", "EXP-006"] as const;
export type AiLabTaskId = (typeof AI_LAB_TASKS)[number];
export type RippleView = "equity" | "costs";

const RIPPLE_DATE_INDEX = new Map<string, number>(
  equity.map((row, index) => [String(row[0]), index]),
);
const DEFAULT_RIPPLE_DATE = String(equity[equity.length - 1][0]);

export function buildRippleSharePath(view: RippleView, date: string): string {
  const safeView: RippleView = view === "costs" ? "costs" : "equity";
  const safeDate = RIPPLE_DATE_INDEX.has(date) ? date : DEFAULT_RIPPLE_DATE;
  const params = new URLSearchParams({
    view: safeView,
    date: safeDate,
  });
  return `/projects/ripple?${params.toString()}`;
}

export function parseRippleShareSearch(search: string): {
  view?: RippleView;
  sampleIndex?: number;
  date?: string;
} | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const rawView = params.get("view")?.trim().toLowerCase();
  const rawDate = params.get("date")?.trim();

  const view: RippleView | undefined =
    rawView === "equity" || rawView === "costs" ? rawView : undefined;
  const sampleIndex =
    rawDate !== undefined ? RIPPLE_DATE_INDEX.get(rawDate) : undefined;
  const date = sampleIndex !== undefined ? rawDate : undefined;

  if (view === undefined && sampleIndex === undefined) {
    return null;
  }

  return { view, sampleIndex, date };
}

export function buildAiLabSharePath(task: string): string {
  const normalized = task.trim().toUpperCase();
  const safeTask: AiLabTaskId = AI_LAB_TASKS.includes(normalized as AiLabTaskId)
    ? (normalized as AiLabTaskId)
    : "EXP-006";
  const params = new URLSearchParams({ task: safeTask });
  return `/projects/ai-lab?${params.toString()}`;
}

export function parseAiLabShareSearch(search: string): {
  taskIndex: number;
  task: AiLabTaskId;
} | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const rawTask = params.get("task")?.trim().toUpperCase();
  if (!rawTask) return null;
  const taskIndex = AI_LAB_TASKS.indexOf(rawTask as AiLabTaskId);
  if (taskIndex === -1) return null;
  return { taskIndex, task: AI_LAB_TASKS[taskIndex] };
}
