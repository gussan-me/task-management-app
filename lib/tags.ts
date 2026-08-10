import { querySnowflake } from "@/lib/snowflake"
import { randomUUID } from "crypto"

import { DB_SCHEMA } from "@/lib/constants"
const CR = { callersRights: true }

export const TAG_COLORS = ["slate", "amber", "emerald", "blue", "violet", "rose", "cyan", "orange"] as const
export type TagColor = (typeof TAG_COLORS)[number]

export async function listTags() {
  return querySnowflake(
    `SELECT tag_id, label, color FROM ${DB_SCHEMA}.tags WHERE deleted_at IS NULL ORDER BY label ASC`,
    CR
  )
}

/** タスク一覧の各カードにタグバッジを付けるための全件マッピング（task_id -> tag_id[]）。ソフトデリート済みタグは除外する */
export async function listAllTaskTagLinks() {
  return querySnowflake(
    `SELECT tt.task_id, tt.tag_id
     FROM ${DB_SCHEMA}.task_tags tt
     JOIN ${DB_SCHEMA}.tags tg ON tg.tag_id = tt.tag_id
     WHERE tg.deleted_at IS NULL`,
    CR
  )
}

export async function listTagsForTask(taskId: number) {
  return querySnowflake(
    `SELECT tg.tag_id, tg.label, tg.color
     FROM ${DB_SCHEMA}.task_tags tt
     JOIN ${DB_SCHEMA}.tags tg ON tg.tag_id = tt.tag_id
     WHERE tt.task_id = ? AND tg.deleted_at IS NULL
     ORDER BY tg.label ASC`,
    { ...CR, binds: [taskId] }
  )
}

export async function createTag(input: { label: string; color: TagColor }) {
  const tagId = `tag_${randomUUID().replace(/-/g, "").slice(0, 12)}`
  const label = input.label.trim().slice(0, 100)
  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.tags (tag_id, label, color) VALUES (?, ?, ?)`,
    { ...CR, binds: [tagId, label, input.color] }
  )
  return { tag_id: tagId, label: input.label, color: input.color }
}

export async function updateTag(tagId: string, patch: Partial<{ label: string; color: TagColor }>) {
  const sets: string[] = []
  const binds: (string | number)[] = []
  function set(column: string, value: string) {
    sets.push(`${column} = ?`)
    binds.push(value)
  }
  if (patch.label !== undefined) set("label", patch.label.trim().slice(0, 100))
  if (patch.color !== undefined) set("color", patch.color)
  if (sets.length === 0) return
  binds.push(tagId)
  await querySnowflake(`UPDATE ${DB_SCHEMA}.tags SET ${sets.join(", ")} WHERE tag_id = ?`, { ...CR, binds })
}

/** タスクにタグを付ける。既に付いている場合は何もしない */
export async function attachTag(taskId: number, tagId: string) {
  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.task_tags (task_id, tag_id)
     SELECT ?, ?
     WHERE NOT EXISTS (
       SELECT 1 FROM ${DB_SCHEMA}.task_tags WHERE task_id = ? AND tag_id = ?
     )`,
    { ...CR, binds: [taskId, tagId, taskId, tagId] }
  )
}

export async function detachTag(taskId: number, tagId: string) {
  await querySnowflake(
    `DELETE FROM ${DB_SCHEMA}.task_tags WHERE task_id = ? AND tag_id = ?`,
    { ...CR, binds: [taskId, tagId] }
  )
}

/** 即時に完全削除する（元に戻せない）。タスクとの紐づけも削除する */
export async function permanentlyDeleteTag(tagId: string) {
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.task_tags WHERE tag_id = ?`, { ...CR, binds: [tagId] })
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.tags WHERE tag_id = ?`, { ...CR, binds: [tagId] })
}
