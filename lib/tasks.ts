import { querySnowflake } from "@/lib/snowflake"
import { deleteChecklistItemsForTask } from "@/lib/checklist"
import { deleteTimeEntriesForTask } from "@/lib/time-entries"

import { DB_SCHEMA } from "@/lib/constants"

type AuthOpts = { callersRights: boolean }
const CR: AuthOpts = { callersRights: true }

/** カンバンボード表示用。親タスク・サブタスクの両方を、それぞれのstatus列にそのまま並べて返す */
export async function listBoardTasks() {
  return querySnowflake(`
    SELECT
      t.task_id,
      t.title,
      t.assignee,
      t.status,
      t.start_date,
      t.end_date,
      t.sort_order,
      t.owner_email,
      t.epic_id,
      t.priority,
      t.parent_task_id,
      parent.title AS parent_title,
      t.is_milestone,
      COALESCE(p.subtask_total, 0) AS subtask_total,
      COALESCE(p.subtask_done, 0) AS subtask_done,
      COALESCE(p.progress_rate, 0) AS progress_rate
    FROM ${DB_SCHEMA}.tasks t
    LEFT JOIN ${DB_SCHEMA}.task_progress p ON p.task_id = t.task_id
    LEFT JOIN ${DB_SCHEMA}.tasks parent ON parent.task_id = t.parent_task_id
    WHERE t.deleted_at IS NULL
    ORDER BY t.sort_order ASC, t.task_id ASC
  `, CR)
}

export async function getTaskDetail(taskId: number) {
  const parentRows = await querySnowflake(`
    SELECT
      t.task_id,
      t.title,
      t.assignee,
      t.status,
      t.start_date,
      t.end_date,
      t.owner_email,
      t.epic_id,
      t.priority,
      t.description,
      t.parent_task_id,
      t.is_milestone,
      t.depends_on_task_id,
      dep.title AS depends_on_title,
      COALESCE(p.subtask_total, 0) AS subtask_total,
      COALESCE(p.subtask_done, 0) AS subtask_done,
      COALESCE(p.progress_rate, 0) AS progress_rate
    FROM ${DB_SCHEMA}.tasks t
    LEFT JOIN ${DB_SCHEMA}.task_progress p ON p.task_id = t.task_id
    LEFT JOIN ${DB_SCHEMA}.tasks dep ON dep.task_id = t.depends_on_task_id
    WHERE t.task_id = ? AND t.deleted_at IS NULL
  `, { ...CR, binds: [taskId] })

  const subtaskRows = await querySnowflake(`
    SELECT task_id, title, assignee, status, epic_id, priority, end_date
    FROM ${DB_SCHEMA}.tasks
    WHERE parent_task_id = ? AND deleted_at IS NULL
    ORDER BY sort_order ASC, task_id ASC
  `, { ...CR, binds: [taskId] })

  const subtaskIds = subtaskRows.map((r) => Number(r.TASK_ID))
  const tagRows = subtaskIds.length > 0
    ? await querySnowflake(
        `SELECT tt.task_id, tt.tag_id
         FROM ${DB_SCHEMA}.task_tags tt
         JOIN ${DB_SCHEMA}.tags tg ON tg.tag_id = tt.tag_id
         WHERE tt.task_id IN (${subtaskIds.map(() => "?").join(", ")}) AND tg.deleted_at IS NULL`,
        { ...CR, binds: subtaskIds }
      )
    : []
  const tagIdsByTaskId = new Map<number, string[]>()
  for (const row of tagRows) {
    const id = Number(row.TASK_ID)
    const list = tagIdsByTaskId.get(id) ?? []
    list.push(row.TAG_ID as string)
    tagIdsByTaskId.set(id, list)
  }
  const subtasks = subtaskRows.map((r) => ({ ...r, TAG_IDS: tagIdsByTaskId.get(Number(r.TASK_ID)) ?? [] }))

  return { parent: parentRows[0] ?? null, subtasks }
}

/** 依存関係の直接的な循環（A→B→A）を検知するためのガード用ヘルパー */
export async function getDependsOnTaskId(taskId: number): Promise<number | null> {
  const rows = await querySnowflake(
    `SELECT depends_on_task_id FROM ${DB_SCHEMA}.tasks WHERE task_id = ?`,
    { ...CR, binds: [taskId] }
  )
  const value = rows[0]?.DEPENDS_ON_TASK_ID
  return value === null || value === undefined ? null : Number(value)
}

function toDateStr(val: unknown): string | null {
  if (!val) return null
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  return String(val).slice(0, 10)
}

/** end_date < start_date のバリデーション用ガード。PATCHでは片方のフィールドだけが
 *  送られてくることがあるため、指定されなかった側は現在の保存値で補って比較する */
export async function getTaskDateRange(taskId: number): Promise<{ start_date: string | null; end_date: string | null }> {
  const rows = await querySnowflake(
    `SELECT start_date, end_date FROM ${DB_SCHEMA}.tasks WHERE task_id = ?`,
    { ...CR, binds: [taskId] }
  )
  return { start_date: toDateStr(rows[0]?.START_DATE), end_date: toDateStr(rows[0]?.END_DATE) }
}

export async function updateTaskStatus(taskId: number, status: string) {
  await querySnowflake(`
    UPDATE ${DB_SCHEMA}.tasks
    SET status = ?
    WHERE task_id = ?
  `, { ...CR, binds: [status, taskId] })
}

export interface UpdatableTaskFields {
  status?: string
  title?: string
  assignee?: string | null
  start_date?: string | null
  end_date?: string | null
  epic_id?: string | null
  priority?: "high" | "medium" | "low" | null
  description?: string | null
  depends_on_task_id?: number | null
  is_milestone?: boolean
}

/** タイトル・担当者・ステータス・期間・エピックのうち渡されたフィールドだけを更新する（TaskDialog用の汎用PATCH） */
export async function updateTaskFields(taskId: number, fields: UpdatableTaskFields) {
  const sets: string[] = []
  const binds: (string | number)[] = []
  function set(column: string, value: string | number) {
    sets.push(`${column} = ?`)
    binds.push(value)
  }
  function setNullable(column: string, value: string | number | null) {
    if (value === null) sets.push(`${column} = NULL`)
    else set(column, value)
  }

  if (fields.status !== undefined) set("status", fields.status)
  if (fields.title !== undefined) set("title", fields.title)
  if (fields.assignee !== undefined) setNullable("assignee", fields.assignee)
  if (fields.start_date !== undefined) setNullable("start_date", fields.start_date)
  if (fields.end_date !== undefined) setNullable("end_date", fields.end_date)
  if (fields.epic_id !== undefined) setNullable("epic_id", fields.epic_id)
  if (fields.priority !== undefined) setNullable("priority", fields.priority)
  if (fields.description !== undefined) setNullable("description", fields.description)
  if (fields.depends_on_task_id !== undefined) setNullable("depends_on_task_id", fields.depends_on_task_id)
  // is_milestone は boolean（ユーザー文字列ではなくAPI層でBoolean()検証済み）なのでbindせずリテラル埋め込みで安全
  if (fields.is_milestone !== undefined) sets.push(`is_milestone = ${fields.is_milestone}`)
  if (sets.length === 0) return

  binds.push(taskId)
  await querySnowflake(`
    UPDATE ${DB_SCHEMA}.tasks
    SET ${sets.join(", ")}
    WHERE task_id = ?
  `, { ...CR, binds })
}

/**
 * 新規タスクをその列（status）の末尾に追加する。owner_emailは作成者本人にする。
 * task_idはtasks.task_idのIDENTITY採番に任せず明示的にMAX+1を採番する。既存のサンプルデータが
 * task_idを明示指定してINSERTされておりIDENTITYの内部カウンタが1のまま進んでいないため、
 * IDENTITY任せだと既存行とtask_idが衝突する（実際に発生し、修正した）。
 */
export async function createTask(input: { title: string; status: string }) {
  const title = input.title.trim().slice(0, 200)
  const [maxSortRow, maxIdRow] = await Promise.all([
    querySnowflake(
      `SELECT COALESCE(MAX(sort_order), 0) AS MAX_SORT
       FROM ${DB_SCHEMA}.tasks
       WHERE status = ? AND deleted_at IS NULL`,
      { ...CR, binds: [input.status] }
    ),
    querySnowflake(`SELECT COALESCE(MAX(task_id), 0) AS MAX_ID FROM ${DB_SCHEMA}.tasks`, CR),
  ])
  const nextSort = Number(maxSortRow[0]?.MAX_SORT ?? 0) + 10
  const taskId = Number(maxIdRow[0]?.MAX_ID ?? 0) + 1
  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.tasks (task_id, title, status, sort_order, owner_email, owner_user_id)
     SELECT ?, ?, ?, ?, CURRENT_USER(), (SELECT user_id FROM ${DB_SCHEMA}.task_users WHERE login_name = CURRENT_USER())`,
    { ...CR, binds: [taskId, title, input.status, nextSort] }
  )
  return { task_id: taskId, title: input.title, status: input.status, sort_order: nextSort }
}

/**
 * 親タスクの直下にサブタスクを作成する。列内の位置（sort_order）は親タスクと同じ採番スコープ
 * （status単位）を共有する — カンバンボードでは親・子タスクが同じ列に混在して並ぶため。
 * 依存先（depends_on_task_id）も親タスクに自動設定する（親が終わるまでサブタスクは開始できない、
 * という関係をガントチャートの矢印で表現するため）
 */
export async function createSubtask(parentTaskId: number, title: string, status: string) {
  const trimmedTitle = title.trim().slice(0, 200)
  const [maxSortRow, maxIdRow] = await Promise.all([
    querySnowflake(
      `SELECT COALESCE(MAX(sort_order), 0) AS MAX_SORT
       FROM ${DB_SCHEMA}.tasks
       WHERE status = ? AND deleted_at IS NULL`,
      { ...CR, binds: [status] }
    ),
    querySnowflake(`SELECT COALESCE(MAX(task_id), 0) AS MAX_ID FROM ${DB_SCHEMA}.tasks`, CR),
  ])
  const nextSort = Number(maxSortRow[0]?.MAX_SORT ?? 0) + 10
  const taskId = Number(maxIdRow[0]?.MAX_ID ?? 0) + 1
  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.tasks (task_id, title, status, sort_order, owner_email, owner_user_id, parent_task_id, depends_on_task_id)
     SELECT ?, ?, ?, ?, CURRENT_USER(), (SELECT user_id FROM ${DB_SCHEMA}.task_users WHERE login_name = CURRENT_USER()), ?, ?`,
    { ...CR, binds: [taskId, trimmedTitle, status, nextSort, parentTaskId, parentTaskId] }
  )
  return { task_id: taskId, title: trimmedTitle, status, sort_order: nextSort, parent_task_id: parentTaskId, depends_on_task_id: parentTaskId }
}

/**
 * タスクを複製する（「テンプレート」の最小実装 — 既存タスクのコピーとして新規作成する）。
 * コピーするのはタイトル・ステータス・担当者・エピック・優先度・タグ・parent_task_idのみ。
 * サブタスクを複製した場合は同じ親の下にきょうだいサブタスクとして作成する（独立タスクには
 * 昇格させない）。日付・コメント・チェックリスト・工数記録は意図的に引き継がない
 * （複製直後にゴミが増えるのを避けるための最小スコープ）。
 */
export async function duplicateTask(taskId: number) {
  const rows = await querySnowflake(
    `SELECT title, status, assignee, epic_id, priority, parent_task_id
     FROM ${DB_SCHEMA}.tasks WHERE task_id = ? AND deleted_at IS NULL`,
    { ...CR, binds: [taskId] }
  )
  const source = rows[0]
  if (!source) return null

  const tagRows = await querySnowflake(
    `SELECT tag_id FROM ${DB_SCHEMA}.task_tags WHERE task_id = ?`,
    { ...CR, binds: [taskId] }
  )

  const [maxSortRow, maxIdRow] = await Promise.all([
    querySnowflake(
      `SELECT COALESCE(MAX(sort_order), 0) AS MAX_SORT FROM ${DB_SCHEMA}.tasks WHERE status = ? AND deleted_at IS NULL`,
      { ...CR, binds: [source.STATUS] }
    ),
    querySnowflake(`SELECT COALESCE(MAX(task_id), 0) AS MAX_ID FROM ${DB_SCHEMA}.tasks`, CR),
  ])
  const nextSort = Number(maxSortRow[0]?.MAX_SORT ?? 0) + 10
  const newTaskId = Number(maxIdRow[0]?.MAX_ID ?? 0) + 1
  const newTitle = `（コピー）${source.TITLE}`.slice(0, 200)

  const columns = ["task_id", "title", "status", "sort_order", "owner_email", "owner_user_id"]
  const placeholders = ["?", "?", "?", "?", "CURRENT_USER()", `(SELECT user_id FROM ${DB_SCHEMA}.task_users WHERE login_name = CURRENT_USER())`]
  const binds: (string | number)[] = [newTaskId, newTitle, source.STATUS, nextSort]
  function addIfPresent(column: string, value: string | number | null) {
    if (value === null) return
    columns.push(column)
    placeholders.push("?")
    binds.push(value)
  }
  addIfPresent("assignee", source.ASSIGNEE)
  addIfPresent("epic_id", source.EPIC_ID)
  addIfPresent("priority", source.PRIORITY)
  addIfPresent("parent_task_id", source.PARENT_TASK_ID !== null ? Number(source.PARENT_TASK_ID) : null)

  await querySnowflake(
    `INSERT INTO ${DB_SCHEMA}.tasks (${columns.join(", ")}) SELECT ${placeholders.join(", ")}`,
    { ...CR, binds }
  )

  for (const tagRow of tagRows) {
    await querySnowflake(
      `INSERT INTO ${DB_SCHEMA}.task_tags (task_id, tag_id) VALUES (?, ?)`,
      { ...CR, binds: [newTaskId, tagRow.TAG_ID as string] }
    )
  }

  return { task_id: newTaskId, title: newTitle, status: source.STATUS as string }
}

/**
 * サブタスクは1階層のみという既存設計に合わせ、対象タスクの直下のサブタスクも道連れに削除する。
 * 各タスクに紐づくコメントも先に削除しておく（外部キー制約はSnowflake上は情報用で強制されないが、
 * 孤立レコードを残さないため明示的に削除する）。ゴミ箱からの完全削除でのみ使う（元に戻せない）。
 */
/** タスクと直下のサブタスクを、紐づくコメント・チェックリスト・工数記録・タグ付けごと即時に完全削除する */
export async function permanentlyDeleteTask(taskId: number) {
  const subtaskRows = await querySnowflake(
    `SELECT task_id FROM ${DB_SCHEMA}.tasks WHERE parent_task_id = ?`,
    { ...CR, binds: [taskId] }
  )
  const subtaskIds = subtaskRows.map((r) => Number(r.TASK_ID))

  for (const id of [...subtaskIds, taskId]) {
    await querySnowflake(`DELETE FROM ${DB_SCHEMA}.task_comments WHERE task_id = ?`, { ...CR, binds: [id] })
    await querySnowflake(`DELETE FROM ${DB_SCHEMA}.task_tags WHERE task_id = ?`, { ...CR, binds: [id] })
    await deleteChecklistItemsForTask(id)
    await deleteTimeEntriesForTask(id)
  }
  if (subtaskIds.length > 0) {
    await querySnowflake(`DELETE FROM ${DB_SCHEMA}.tasks WHERE parent_task_id = ?`, { ...CR, binds: [taskId] })
  }
  await querySnowflake(`DELETE FROM ${DB_SCHEMA}.tasks WHERE task_id = ?`, { ...CR, binds: [taskId] })
}

/**
 * 兄弟サブタスク（同じparent_task_id かつ同じstatus）内で隣接する1件とsort_orderをスワップする。
 * moveStatus（lib/task-statuses.ts）と同じく1本のUPDATEで原子的にスワップする。
 * sort_orderはカンバン列内の位置をstatus単位で共有する値になったため、ステータスが異なる
 * 兄弟とスワップすると互いの列内の位置が意図せず変わってしまう。同じstatusの兄弟間のみを対象にする
 */
export async function moveSubtask(taskId: number, direction: "up" | "down") {
  const selfRows = await querySnowflake(
    `SELECT parent_task_id, status FROM ${DB_SCHEMA}.tasks WHERE task_id = ?`,
    { ...CR, binds: [taskId] }
  )
  const parentId = selfRows[0]?.PARENT_TASK_ID
  const status = selfRows[0]?.STATUS
  if (!parentId) return

  const siblings = await querySnowflake(
    `SELECT task_id, sort_order FROM ${DB_SCHEMA}.tasks
     WHERE parent_task_id = ? AND status = ? AND deleted_at IS NULL
     ORDER BY sort_order ASC, task_id ASC`,
    { ...CR, binds: [parentId, status] }
  )
  const idx = siblings.findIndex((s) => Number(s.TASK_ID) === taskId)
  if (idx === -1) return
  const swapIdx = direction === "up" ? idx - 1 : idx + 1
  if (swapIdx < 0 || swapIdx >= siblings.length) return

  const a = siblings[idx]
  const b = siblings[swapIdx]
  await querySnowflake(
    `UPDATE ${DB_SCHEMA}.tasks
     SET sort_order = CASE task_id
       WHEN ? THEN ?
       WHEN ? THEN ?
     END
     WHERE task_id IN (?, ?)`,
    { ...CR, binds: [Number(a.TASK_ID), Number(b.SORT_ORDER), Number(b.TASK_ID), Number(a.SORT_ORDER), Number(a.TASK_ID), Number(b.TASK_ID)] }
  )
}

/** サブタスクを独立タスク化する。所属していたステータス列の末尾に配置する */
export async function promoteSubtask(taskId: number) {
  const rows = await querySnowflake(
    `SELECT status FROM ${DB_SCHEMA}.tasks WHERE task_id = ? AND parent_task_id IS NOT NULL`,
    { ...CR, binds: [taskId] }
  )
  const status = rows[0]?.STATUS
  if (!status) return

  const maxSortRow = await querySnowflake(
    `SELECT COALESCE(MAX(sort_order), 0) AS MAX_SORT
     FROM ${DB_SCHEMA}.tasks
     WHERE status = ? AND deleted_at IS NULL`,
    { ...CR, binds: [status] }
  )
  const nextSort = Number(maxSortRow[0]?.MAX_SORT ?? 0) + 10
  await querySnowflake(
    `UPDATE ${DB_SCHEMA}.tasks SET parent_task_id = NULL, sort_order = ? WHERE task_id = ?`,
    { ...CR, binds: [nextSort, taskId] }
  )
}

export async function reorderTasks(updates: { task_id: number; sort_order: number; status: string }[]) {
  for (const u of updates) {
    await querySnowflake(`
      UPDATE ${DB_SCHEMA}.tasks
      SET sort_order = ?, status = ?
      WHERE task_id = ?
    `, { ...CR, binds: [u.sort_order, u.status, u.task_id] })
  }
}

/** progress_rateは通常サブタスクの完了率ロールアップだが、タスク自身が完了ステータスの場合は
 *  サブタスクの有無に関わらず100%として扱う（完了した単体タスクが常に0%表示になっていたのを修正） */
export async function getGanttTasks() {
  return querySnowflake(`
    SELECT
      t.task_id,
      t.title,
      t.assignee,
      t.start_date,
      t.end_date,
      t.epic_id,
      CASE WHEN cs.is_done THEN 1 ELSE COALESCE(p.progress_rate, 0) END AS progress_rate,
      COALESCE(cs.is_done, FALSE) AS is_done,
      t.is_milestone,
      t.depends_on_task_id,
      t.parent_task_id,
      parent.title AS parent_title
    FROM ${DB_SCHEMA}.tasks t
    LEFT JOIN ${DB_SCHEMA}.task_progress p ON p.task_id = t.task_id
    LEFT JOIN ${DB_SCHEMA}.tasks parent ON parent.task_id = t.parent_task_id
    LEFT JOIN ${DB_SCHEMA}.task_statuses cs ON cs.status_id = t.status
    WHERE t.deleted_at IS NULL
    ORDER BY t.start_date ASC, t.task_id ASC
  `, CR)
}

export async function getCurrentUser() {
  const rows = await querySnowflake("SELECT CURRENT_USER() AS login_name", CR)
  const loginName = rows[0]?.LOGIN_NAME ?? null
  if (!loginName) return { email: null, user_id: null }

  // アプリを開いたユーザーをtask_usersに蓄積する（担当者ドロップダウンの選択肢用）。
  // ソフトデリートされていた本人が再ログインした場合はdeleted_atを解除して自動復元する。
  // login_nameは行作成時のCURRENT_USER()を固定で保持する内部専用キーで、以後絶対に更新しない
  // （emailは後からユーザーが自由に編集できる属性のため、CURRENT_USER()との相関には使えない）
  await querySnowflake(`
    MERGE INTO ${DB_SCHEMA}.task_users u
    USING (SELECT CURRENT_USER() AS login_name) c
    ON u.login_name = c.login_name
    WHEN MATCHED THEN UPDATE SET last_seen_at = CURRENT_TIMESTAMP(), deleted_at = NULL
    WHEN NOT MATCHED THEN INSERT (email, display_name, last_seen_at, user_id, login_name)
      VALUES (c.login_name, c.login_name, CURRENT_TIMESTAMP(),
        'user_' || SUBSTR(REPLACE(UUID_STRING(), '-', ''), 1, 12), c.login_name)
  `, CR)

  const userRows = await querySnowflake(
    `SELECT email, user_id FROM ${DB_SCHEMA}.task_users WHERE login_name = ?`,
    { ...CR, binds: [loginName] }
  )
  return {
    email: (userRows[0]?.EMAIL as string) ?? null,
    user_id: (userRows[0]?.USER_ID as string) ?? null,
  }
}
