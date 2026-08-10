/**
 * taskパラメータだけを付け外しし、他の既存クエリパラメータ（q/assignee/epic/tag等）は
 * そのまま保持する。カンバン・ガント・タスク詳細内のサブタスク行クリックで共通して使う
 */
export function withTaskParam(searchParams: URLSearchParams, taskId: number | null): string {
  const params = new URLSearchParams(searchParams)
  if (taskId === null) params.delete("task")
  else params.set("task", String(taskId))
  return params.toString()
}

/** 担当者フィルタ（複数選択）をURLの1パラメータに詰めるためのカンマ結合/分割 */
export function encodeAssigneeFilters(list: string[]): string {
  return list.join(",")
}

export function decodeAssigneeFilters(value: string | null): string[] {
  return value ? value.split(",").filter(Boolean) : []
}
