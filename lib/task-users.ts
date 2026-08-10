import { querySnowflake } from "@/lib/snowflake"
import { randomUUID } from "crypto"

import { DB_SCHEMA } from "@/lib/constants"
const CR = { callersRights: true }

export class DuplicateEmailError extends Error {}

export async function listTaskUsers() {
  return querySnowflake(
    `SELECT user_id, email, display_name FROM ${DB_SCHEMA}.task_users WHERE deleted_at IS NULL ORDER BY last_seen_at DESC`,
    CR
  )
}

/** 既に同じメールアドレスがゴミ箱にある場合は復元も兼ねる。login_nameはこの行が初めて作られた時の
 *  emailを固定で保持する内部専用キーで、以後絶対に更新しない（emailは編集可能な属性のため） */
export async function createTaskUser(input: { email: string; display_name: string }) {
  const email = input.email.trim().slice(0, 200)
  const displayName = input.display_name.trim().slice(0, 100)
  const userId = `user_${randomUUID().replace(/-/g, "").slice(0, 12)}`
  await querySnowflake(
    `MERGE INTO ${DB_SCHEMA}.task_users u
     USING (SELECT ? AS email) c
     ON u.email = c.email
     WHEN MATCHED THEN UPDATE SET deleted_at = NULL, display_name = ?
     WHEN NOT MATCHED THEN INSERT (user_id, email, display_name, last_seen_at, login_name)
       VALUES (?, c.email, ?, CURRENT_TIMESTAMP(), c.email)`,
    { ...CR, binds: [email, displayName, userId, displayName] }
  )
}

/** email変更時は他のユーザーと重複しないか事前チェックする（Snowflakeはemailの一意性を強制しないため） */
export async function updateTaskUser(userId: string, fields: { email?: string; display_name?: string }) {
  const sets: string[] = []
  const binds: string[] = []

  if (fields.email !== undefined) {
    const email = fields.email.trim().slice(0, 200)
    const dupRows = await querySnowflake(
      `SELECT 1 FROM ${DB_SCHEMA}.task_users WHERE email = ? AND user_id != ?`,
      { ...CR, binds: [email, userId] }
    )
    if (dupRows.length > 0) throw new DuplicateEmailError("このメールアドレスは既に使用されています")
    sets.push("email = ?")
    binds.push(email)
  }
  if (fields.display_name !== undefined) {
    sets.push("display_name = ?")
    binds.push(fields.display_name.trim().slice(0, 100))
  }
  if (sets.length === 0) return

  binds.push(userId)
  await querySnowflake(
    `UPDATE ${DB_SCHEMA}.task_users SET ${sets.join(", ")} WHERE user_id = ?`,
    { ...CR, binds }
  )
}

/** 即時に完全削除する（元に戻せない） */
export async function deleteTaskUser(userId: string) {
  await querySnowflake(
    `DELETE FROM ${DB_SCHEMA}.task_users WHERE user_id = ?`,
    { ...CR, binds: [userId] }
  )
}
