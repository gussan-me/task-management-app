export interface KanbanTask {
  task_id: number
  title: string
  assignee: string | null
  status: string
  start_date: string | null
  end_date: string | null
  sort_order: number
  owner_email?: string | null
  epic_id: string | null
  priority: string | null
  parent_task_id: number | null
  parent_title: string | null
  is_milestone: boolean
  tag_ids: string[]
  subtask_total: number
  subtask_done: number
  progress_rate: number
}

export interface SubTask {
  task_id: number
  title: string
  assignee: string | null
  status: string
  epic_id: string | null
  priority: string | null
  end_date: string | null
  tag_ids: string[]
}

export interface TaskDetail {
  task_id: number
  title: string
  assignee: string | null
  status: string
  start_date: string | null
  end_date: string | null
  epic_id: string | null
  priority: string | null
  description: string | null
  tag_ids: string[]
  parent_task_id: number | null
  is_milestone: boolean
  depends_on_task_id: number | null
  depends_on_title: string | null
  subtask_total: number
  subtask_done: number
  progress_rate: number
  subtasks: SubTask[]
}

export interface ChecklistItem {
  item_id: string
  text: string
  is_checked: boolean
}

export interface TimeEntry {
  entry_id: string
  user_email: string
  entry_date: string | null
  hours: number
  note: string | null
}

export interface Epic {
  epic_id: string
  label: string
  color: string
}

export interface Tag {
  tag_id: string
  label: string
  color: string
}

export interface TaskComment {
  comment_id: string
  task_id: number
  author_email: string
  author_user_id: string | null
  display_name: string | null
  body: string
  created_at: string
}

export interface GanttTask {
  task_id: number
  title: string
  assignee: string | null
  start_date: string
  end_date: string
  epic_id: string | null
  tag_ids: string[]
  progress_rate: number
  is_done: boolean
  is_milestone: boolean
  depends_on_task_id: number | null
  parent_task_id: number | null
  parent_title: string | null
}

export interface TaskStatusOption {
  status_id: string
  label: string
  color: string
  is_done: boolean
  sort_order: number
  wip_limit: number | null
}

export interface TaskStatusesResponse {
  statuses: TaskStatusOption[]
  defaultNotDoneStatusId: string | null
  defaultDoneStatusId: string | null
}

export interface AppUser {
  user_id: string
  email: string
  display_name: string | null
}
