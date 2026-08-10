import { querySnowflake } from "@/lib/snowflake"
import { randomUUID } from "crypto"

import { DB_SCHEMA } from "@/lib/constants"
const CR = { callersRights: true }

/** 現在のユーザーに対応するtask_users.user_idを、mutableなemailではなく不変のlogin_nameで解決する */
const CURRENT_USER_ID_SUBQUERY = `(SELECT user_id FROM ${DB_SCHEMA}.task_users WHERE login_name = CURRENT_USER())`

export async function listComments(taskId: number) {
  return querySnowflake(
    `SELECT c.comment_id, c.task_id, c.author_email, c.author_user_id, u.display_name, c.body, c.created_at
     FROM ${DB_SCHEMA}.task_comments c
     LEFT JOIN ${DB_SCHEMA}.task_users u
       ON (c.author_user_id IS NOT NULL AND u.user_id = c.author_user_id)
       OR (c.author_user_id IS NULL AND u.email = c.author_email)
     WHERE c.task_id = ?
     ORDER BY c.created_at ASC`,
    { ...CR, binds: [taskId] }
  )
}

/** author_emailはクライアント値を信用せずCURRENT_USER()をSQLに直接埋め込む */
export async function createComment(taskId: number, body: string) {
  const commentId = `comment_${randomUUID().replace(/-/g, "").slice(0, 12)}`
  const trimmedBody = body.trim().slice(0, 2000)
  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.task_comments (comment_id, task_id, author_email, author_user_id, body)
     SELECT ?, ?, CURRENT_USER(), ${CURRENT_USER_ID_SUBQUERY}, ?`,
    { ...CR, binds: [commentId, taskId, trimmedBody] }
  )
}

/** 本人（CURRENT_USER()に対応するuser_id、無ければemail）のコメントのみ更新できる */
export async function updateComment(commentId: string, body: string) {
  const trimmedBody = body.trim().slice(0, 2000)
  await querySnowflake(
    `UPDATE ${DB_SCHEMA}.task_comments
     SET body = ?
     WHERE comment_id = ?
       AND (
         (author_user_id IS NOT NULL AND author_user_id = ${CURRENT_USER_ID_SUBQUERY})
         OR (author_user_id IS NULL AND author_email = CURRENT_USER())
       )`,
    { ...CR, binds: [trimmedBody, commentId] }
  )
}

/** 本人（CURRENT_USER()に対応するuser_id、無ければemail）のコメントのみ削除できる */
export async function deleteComment(commentId: string) {
  await querySnowflake(
    `DELETE FROM ${DB_SCHEMA}.task_comments
     WHERE comment_id = ?
       AND (
         (author_user_id IS NOT NULL AND author_user_id = ${CURRENT_USER_ID_SUBQUERY})
         OR (author_user_id IS NULL AND author_email = CURRENT_USER())
       )`,
    { ...CR, binds: [commentId] }
  )
}
