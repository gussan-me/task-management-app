import { querySnowflake } from "@/lib/snowflake"
import { randomUUID } from "crypto"

import { DB_SCHEMA } from "@/lib/constants"
const CR = { callersRights: true }

/** タイマーUIは持たない、日付＋時間の手入力のみの最小構成の工数記録 */
export async function listTimeEntries(taskId: number) {
  return querySnowflake(
    `SELECT entry_id, user_email, entry_date, hours, note
     FROM ${DB_SCHEMA}.time_entries
     WHERE task_id = ?
     ORDER BY entry_date DESC, entry_id DESC`,
    { ...CR, binds: [taskId] }
  )
}

export async function createTimeEntry(taskId: number, input: { entry_date: string; hours: number; note?: string | null }) {
  const entryId = `entry_${randomUUID().replace(/-/g, "").slice(0, 12)}`
  const note = input.note?.trim().slice(0, 500) || null

  const columns = ["entry_id", "task_id", "user_email", "user_id", "entry_date", "hours"]
  const placeholders = [
    "?",
    "?",
    "CURRENT_USER()",
    `(SELECT user_id FROM ${DB_SCHEMA}.task_users WHERE login_name = CURRENT_USER())`,
    "?",
    "?",
  ]
  const binds: (string | number)[] = [entryId, taskId, input.entry_date, input.hours]
  if (note !== null) {
    columns.push("note")
    placeholders.push("?")
    binds.push(note)
  }

  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.time_entries (${columns.join(", ")}) SELECT ${placeholders.join(", ")}`,
    { ...CR, binds }
  )
  return { entry_id: entryId, entry_date: input.entry_date, hours: input.hours, note }
}

export async function deleteTimeEntry(entryId: string) {
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.time_entries WHERE entry_id = ?`, { ...CR, binds: [entryId] })
}

/** タスクの完全削除時に、そのタスクに紐づく工数記録も孤立させずに削除する */
export async function deleteTimeEntriesForTask(taskId: number) {
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.time_entries WHERE task_id = ?`, { ...CR, binds: [taskId] })
}
