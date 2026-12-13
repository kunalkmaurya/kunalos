import { Suspense } from "react";
import { TodosDashboardClient } from "@/components/todos/TodosDashboardClient";
import { requirePageUser } from "@/lib/current-user";
import { listTodosDashboard } from "@/services/todos.service";

async function TodosDataLoader() {
  const user = await requirePageUser("/todos");
  const initial = await listTodosDashboard(user.appUserId);
  return <TodosDashboardClient initial={initial} />;
}

export default function TodosPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#525252]">Loading todos...</div>}>
      <TodosDataLoader />
    </Suspense>
  );
}
