import { querySnowflake } from "@/lib/snowflake"
import { randomUUID } from "crypto"

import { DB_SCHEMA } from "@/lib/constants"
const CR = { callersRights: true }

export const EPIC_COLORS = ["slate", "amber", "emerald", "blue", "violet", "rose", "cyan", "orange"] as const
export type EpicColor = (typeof EPIC_COLORS)[number]

export async function listEpics() {
  return querySnowflake(
    `SELECT epic_id, label, color FROM ${DB_SCHEMA}.epics WHERE deleted_at IS NULL ORDER BY label ASC`,
    CR
  )
}

export async function createEpic(input: { label: string; color: EpicColor }) {
  const epicId = `epic_${randomUUID().replace(/-/g, "").slice(0, 12)}`
  const label = input.label.trim().slice(0, 100)
  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.epics (epic_id, label, color) VALUES (?, ?, ?)`,
    { ...CR, binds: [epicId, label, input.color] }
  )
  return { epic_id: epicId, label: input.label, color: input.color }
}

export async function updateEpic(epicId: string, patch: Partial<{ label: string; color: EpicColor }>) {
  const sets: string[] = []
  const binds: string[] = []
  function set(column: string, value: string) {
    sets.push(`${column} = ?`)
    binds.push(value)
  }
  if (patch.label !== undefined) set("label", patch.label.trim().slice(0, 100))
  if (patch.color !== undefined) set("color", patch.color)
  if (sets.length === 0) return
  binds.push(epicId)
  await querySnowflake(`UPDATE ${DB_SCHEMA}.epics SET ${sets.join(", ")} WHERE epic_id = ?`, { ...CR, binds })
}

/** 即時に完全削除する（元に戻せない）。紐づくタスクのepic_idをNULLに戻してから削除する */
export async function permanentlyDeleteEpic(epicId: string) {
  await querySnowflake(
    `UPDATE ${DB_SCHEMA}.tasks SET epic_id = NULL WHERE epic_id = ?`,
    { ...CR, binds: [epicId] }
  )
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.epics WHERE epic_id = ?`, { ...CR, binds: [epicId] })
}
