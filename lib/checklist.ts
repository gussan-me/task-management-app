import { querySnowflake } from "@/lib/snowflake"
import { randomUUID } from "crypto"

import { DB_SCHEMA } from "@/lib/constants"
const CR = { callersRights: true }

/** サブタスクとは別の、タスク内の軽量チェックリスト（テキスト＋チェックのみ、ソフトデリート無し） */
export async function listChecklistItems(taskId: number) {
  return querySnowflake(
    `SELECT item_id, text, is_checked, sort_order
     FROM ${DB_SCHEMA}.task_checklist_items
     WHERE task_id = ?
     ORDER BY sort_order ASC, item_id ASC`,
    { ...CR, binds: [taskId] }
  )
}

export async function createChecklistItem(taskId: number, text: string) {
  const itemId = `check_${randomUUID().replace(/-/g, "").slice(0, 12)}`
  const trimmedText = text.trim().slice(0, 500)
  const maxRow = await querySnowflake(
    `SELECT COALESCE(MAX(sort_order), 0) AS MAX_SORT FROM ${DB_SCHEMA}.task_checklist_items WHERE task_id = ?`,
    { ...CR, binds: [taskId] }
  )
  const nextSort = Number(maxRow[0]?.MAX_SORT ?? 0) + 10
  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.task_checklist_items (item_id, task_id, text, sort_order) VALUES (?, ?, ?, ?)`,
    { ...CR, binds: [itemId, taskId, trimmedText, nextSort] }
  )
  return { item_id: itemId, text: trimmedText, is_checked: false, sort_order: nextSort }
}

export async function toggleChecklistItem(itemId: string, isChecked: boolean) {
  // isChecked はAPI層でBoolean()検証済みのbooleanでユーザー文字列ではないため、bindせずリテラル埋め込みで安全
  await querySnowflake(
    `UPDATE ${DB_SCHEMA}.task_checklist_items SET is_checked = ${isChecked} WHERE item_id = ?`,
    { ...CR, binds: [itemId] }
  )
}

export async function deleteChecklistItem(itemId: string) {
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.task_checklist_items WHERE item_id = ?`, { ...CR, binds: [itemId] })
}

/** タスクの完全削除時に、そのタスクに紐づくチェックリスト項目も孤立させずに削除する */
export async function deleteChecklistItemsForTask(taskId: number) {
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.task_checklist_items WHERE task_id = ?`, { ...CR, binds: [taskId] })
}
