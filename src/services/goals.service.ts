import { query } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { horizons, type Goal, type GoalInput, type Horizon } from "@/lib/goals";


const select = `SELECT id, parent_id AS "parentId", title, description, horizon, status,
  to_char(target_date, 'YYYY-MM-DD') AS "targetDate" FROM goals`;

export async function listGoals(ownerId: string): Promise<Goal[]> {
  const result = await query<Goal>(`${select} WHERE owner_id = $1 ORDER BY created_at DESC, id`, [ownerId]);
  return result.rows;
}

async function checkParent(ownerId: string, parentId: string | null, horizon: Horizon, selfId?: string) {
  if (!parentId) return;
  const parent = await query<{ horizon: Horizon }>("SELECT horizon FROM goals WHERE id = $1 AND owner_id = $2", [parentId, ownerId]);
  if (!parent.rows[0]) throw new ApiError(404, "NOT_FOUND", "Parent goal was not found.");
  if (parentId === selfId || horizons.indexOf(parent.rows[0].horizon) >= horizons.indexOf(horizon)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Choose a parent goal from a longer time frame.");
  }
}

export async function createGoal(ownerId: string, input: GoalInput): Promise<Goal> {
  await checkParent(ownerId, input.parentId, input.horizon);
  const result = await query<Goal>(`INSERT INTO goals(owner_id,parent_id,title,description,horizon,status,target_date)
    VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id, parent_id AS "parentId", title, description, horizon, status,
    to_char(target_date, 'YYYY-MM-DD') AS "targetDate"`,
    [ownerId,input.parentId,input.title,input.description,input.horizon,input.status,input.targetDate]);
  return result.rows[0];
}

export async function updateGoal(ownerId: string, id: string, input: GoalInput): Promise<Goal> {
  await checkParent(ownerId, input.parentId, input.horizon, id);
  const children = await query<{ horizon: Horizon }>("SELECT horizon FROM goals WHERE parent_id = $1 AND owner_id = $2", [id, ownerId]);
  if (children.rows.some(child => horizons.indexOf(child.horizon) <= horizons.indexOf(input.horizon))) {
    throw new ApiError(400, "VALIDATION_ERROR", "This time frame must stay longer than its linked goals.");
  }
  const result = await query<Goal>(`UPDATE goals SET parent_id=$3,title=$4,description=$5,horizon=$6,status=$7,target_date=$8
    WHERE id=$1 AND owner_id=$2 RETURNING id, parent_id AS "parentId", title, description, horizon, status,
    to_char(target_date, 'YYYY-MM-DD') AS "targetDate"`,
    [id,ownerId,input.parentId,input.title,input.description,input.horizon,input.status,input.targetDate]);
  if (!result.rows[0]) throw new ApiError(404, "NOT_FOUND", "Goal was not found.");
  return result.rows[0];
}

export async function deleteGoal(ownerId: string, id: string) {
  const result = await query("DELETE FROM goals WHERE id=$1 AND owner_id=$2", [id,ownerId]);
  if (!result.rowCount) throw new ApiError(404, "NOT_FOUND", "Goal was not found.");
}
