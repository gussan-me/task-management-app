import { querySnowflake } from "@/lib/snowflake"
import { randomUUID } from "crypto"

import { DB_SCHEMA } from "@/lib/constants"
const CR = { callersRights: true }

export const STATUS_COLORS = ["slate", "amber", "emerald", "blue", "violet", "rose", "cyan", "orange"] as const
export type StatusColor = (typeof STATUS_COLORS)[number]

export async function listStatuses() {
  return querySnowflake(
    `SELECT status_id, label, color, is_done, sort_order, wip_limit
     FROM ${DB_SCHEMA}.task_statuses
     WHERE deleted_at IS NULL
     ORDER BY sort_order ASC, status_id ASC`,
    CR
  )
}

export async function getValidStatusIds(): Promise<string[]> {
  const rows = await listStatuses()
  return rows.map((r) => r.STATUS_ID as string)
}

export async function createStatus(input: { label: string; color: StatusColor; is_done: boolean }) {
  const statusId = `status_${randomUUID().replace(/-/g, "").slice(0, 12)}`
  const label = input.label.trim().slice(0, 100)
  const maxRow = await querySnowflake(
    `SELECT COALESCE(MAX(sort_order), 0) AS MAX_SORT FROM ${DB_SCHEMA}.task_statuses`,
    CR
  )
  const nextSort = Number(maxRow[0]?.MAX_SORT ?? 0) + 10
  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.task_statuses (status_id, label, color, is_done, sort_order)
     VALUES (?, ?, ?, ${input.is_done}, ?)`,
    { ...CR, binds: [statusId, label, input.color, nextSort] }
  )
  return { status_id: statusId, label: input.label, color: input.color, is_done: input.is_done, sort_order: nextSort }
}

export async function updateStatus(
  statusId: string,
  patch: Partial<{ label: string; color: StatusColor; is_done: boolean; wip_limit: number | null }>
) {
  const sets: string[] = []
  const binds: (string | number)[] = []
  function set(column: string, value: string | number) {
    sets.push(`${column} = ?`)
    binds.push(value)
  }
  if (patch.label !== undefined) set("label", patch.label.trim().slice(0, 100))
  if (patch.color !== undefined) set("color", patch.color)
  // is_done は boolean（ユーザー文字列ではなくAPI層でBoolean()検証済み）なのでbindせずリテラル埋め込みで安全
  if (patch.is_done !== undefined) sets.push(`is_done = ${patch.is_done}`)
  if (patch.wip_limit !== undefined) {
    if (patch.wip_limit === null) sets.push("wip_limit = NULL")
    else set("wip_limit", patch.wip_limit)
  }
  if (sets.length === 0) return
  binds.push(statusId)
  await querySnowflake(
    `UPDATE ${DB_SCHEMA}.task_statuses SET ${sets.join(", ")} WHERE status_id = ?`,
    { ...CR, binds }
  )
}

export async function countTasksUsingStatus(statusId: string): Promise<number> {
  const rows = await querySnowflake(
    `SELECT COUNT(*) AS CNT FROM ${DB_SCHEMA}.tasks WHERE status = ? AND deleted_at IS NULL`,
    { ...CR, binds: [statusId] }
  )
  return Number(rows[0]?.CNT ?? 0)
}

export async function countStatuses(): Promise<number> {
  const rows = await querySnowflake(
    `SELECT COUNT(*) AS CNT FROM ${DB_SCHEMA}.task_statuses WHERE deleted_at IS NULL`,
    CR
  )
  return Number(rows[0]?.CNT ?? 0)
}

/** サブタスク完了トグル（is_done=TRUE/FALSEそれぞれ最低1件）が破綻しないためのガード */
export async function isLastOfDoneCategory(statusId: string): Promise<boolean> {
  const rows = await querySnowflake(
    `SELECT is_done FROM ${DB_SCHEMA}.task_statuses WHERE status_id = ?`,
    { ...CR, binds: [statusId] }
  )
  const isDone = rows[0]?.IS_DONE
  if (isDone === undefined) return false
  // isDoneはDBから取得したboolean（ユーザー文字列ではない）なのでbindせずリテラル埋め込みで安全
  const countRows = await querySnowflake(
    `SELECT COUNT(*) AS CNT FROM ${DB_SCHEMA}.task_statuses WHERE is_done = ${isDone} AND deleted_at IS NULL`,
    CR
  )
  return Number(countRows[0]?.CNT ?? 0) <= 1
}

/**
 * 隣接する列とsort_orderをスワップして左右に1つ移動する。既に端の場合は何もしない。
 * 対象2行を1本のUPDATEで同時にスワップする（2本に分けると、間に他の移動操作が挟まった際に
 * 片方だけ反映されてsort_orderが重複する不具合が実際に発生したため、原子性を確保している）。
 */
export async function moveStatus(statusId: string, direction: "left" | "right") {
  const rows = await listStatuses()
  const idx = rows.findIndex((r) => r.STATUS_ID === statusId)
  if (idx === -1) return
  const swapIdx = direction === "left" ? idx - 1 : idx + 1
  if (swapIdx < 0 || swapIdx >= rows.length) return

  const a = rows[idx]
  const b = rows[swapIdx]
  await querySnowflake(
    `UPDATE ${DB_SCHEMA}.task_statuses
     SET sort_order = CASE status_id
       WHEN ? THEN ?
       WHEN ? THEN ?
     END
     WHERE status_id IN (?, ?)`,
    { ...CR, binds: [a.STATUS_ID, b.SORT_ORDER, b.STATUS_ID, a.SORT_ORDER, a.STATUS_ID, b.STATUS_ID] }
  )
}

/** 即時に完全削除する（元に戻せない）。呼び出し側でcountTasksUsingStatus等のガードを通過済みであること */
export async function permanentlyDeleteStatus(statusId: string) {
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.task_statuses WHERE status_id = ?`, { ...CR, binds: [statusId] })
}
