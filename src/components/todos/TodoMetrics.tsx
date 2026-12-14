export function TodoMetrics({ pending, completed, high, topicTasks }: {
  pending: number;
  completed: number;
  high: number;
  topicTasks: number;
}) {
  const metrics = [
    { label: "Pending", value: pending, hint: "Open personal todos" },
    { label: "Completed", value: completed, hint: "Finished items" },
    { label: "High Priority", value: high, hint: "Needs focus" },
    { label: "Topic Tasks", value: topicTasks, hint: "From study topics" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map((metric) => (
        <div key={metric.label} className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wide text-[#525252]">{metric.label}</p>
          <p className="mt-2 text-2xl font-semibold text-[#161616]">{metric.value}</p>
          <p className="mt-1 text-xs text-[#525252]">{metric.hint}</p>
        </div>
      ))}
    </div>
  );
}
