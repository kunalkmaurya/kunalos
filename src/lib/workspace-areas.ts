export type WorkspaceAreaKey = "content" | "finance" | "health" | "goals";

export interface AreaConfig {
  key: WorkspaceAreaKey;
  eyebrow: string;
  title: string;
  subtitle: string;
  metrics: Array<{ label: string; value: string; hint: string }>;
  highlights: Array<{ title: string; status: string; detail: string }>;
}

export const WORKSPACE_AREAS: Record<WorkspaceAreaKey, AreaConfig> = {
  content: {
    key: "content",
    eyebrow: "Workspace / Content",
    title: "Content Dashboard",
    subtitle: "Plan articles, technical notes, drafts, and publishing pipelines.",
    metrics: [
      { label: "Pipeline", value: "Drafts & Notes", hint: "Markdown + Rich Text" },
      { label: "Publishing", value: "Ready", hint: "Structured outlines" },
      { label: "References", value: "Linked", hint: "Topic resources" },
      { label: "Search", value: "Indexed", hint: "Full-text enabled" },
    ],
    highlights: [
      {
        title: "Long-form technical writing",
        status: "Active",
        detail: "Use Topic Notes in Edit, Markdown, or Split Preview mode to draft posts.",
      },
      {
        title: "Reference & source curation",
        status: "Ready",
        detail: "Attach verified http/https links alongside each content topic.",
      },
      {
        title: "Editorial checklist",
        status: "Ready",
        detail: "Track outline, draft, review, and publish steps with topic checklists.",
      },
    ],
  },
  finance: {
    key: "finance",
    eyebrow: "Workspace / Finance",
    title: "Finance Dashboard",
    subtitle: "Track financial study, budgets, investments, and key milestones.",
    metrics: [
      { label: "Focus", value: "Personal & Markets", hint: "Structured study" },
      { label: "Planning", value: "Quarterly", hint: "Goal & date tracking" },
      { label: "Checklists", value: "Active", hint: "Action items per topic" },
      { label: "Backups", value: "Portable", hint: "JSON export supported" },
    ],
    highlights: [
      {
        title: "Investment & portfolio notes",
        status: "Active",
        detail: "Document theses, ratios, and review dates in dedicated subjects.",
      },
      {
        title: "Tax & compliance checklists",
        status: "Ready",
        detail: "Keep recurring deadlines and required documents organized by section.",
      },
      {
        title: "Monthly review cadence",
        status: "Ready",
        detail: "Schedule review dates on topics so they surface in the Review Queue.",
      },
    ],
  },
  health: {
    key: "health",
    eyebrow: "Workspace / Health",
    title: "Health Dashboard",
    subtitle: "Organize fitness routines, nutrition notes, recovery, and habits.",
    metrics: [
      { label: "Routines", value: "Weekly", hint: "Structured sections" },
      { label: "Reviews", value: "Scheduled", hint: "Habit check-ins" },
      { label: "Resources", value: "Curated", hint: "Guides & references" },
      { label: "Status", value: "Active", hint: "Tracked progress" },
    ],
    highlights: [
      {
        title: "Training & mobility plans",
        status: "Active",
        detail: "Break workouts into sections and track completed sessions as topics.",
      },
      {
        title: "Nutrition & sleep logs",
        status: "Ready",
        detail: "Keep Markdown notes and daily action checklists per topic.",
      },
      {
        title: "Preventive checkup reminders",
        status: "Ready",
        detail: "Set review dates on health topics to stay on top of checkups.",
      },
    ],
  },
  goals: {
    key: "goals",
    eyebrow: "Workspace / Goals",
    title: "Goals Dashboard",
    subtitle: "Monitor subject learning goals, target dates, and completion progress.",
    metrics: [
      { label: "Tracking", value: "Goal + Target Date", hint: "Persisted in PostgreSQL" },
      { label: "Progress", value: "Topic-driven", hint: "Completed / total" },
      { label: "Reviews", value: "Queue", hint: "Due & overdue alerts" },
      { label: "Priority", value: "Low / Normal / High", hint: "Focus sorting" },
    ],
    highlights: [
      {
        title: "Subject-level learning goals",
        status: "Active",
        detail: "Edit any subject's details to set a clear goal and target completion date.",
      },
      {
        title: "Milestone checklists",
        status: "Ready",
        detail: "Use topic tasks to break big goals into concrete deliverables.",
      },
    ],
  },
};
