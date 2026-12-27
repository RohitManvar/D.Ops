// The board and the product plan share the `tasks` table but use different words
// for status. These map either vocabulary onto the other so a task shows up in both.
export const BOARD_COLUMNS = ['To Do', 'In Progress', 'Testing', 'Done']
export const PLAN_STATUSES = ['Pending', 'Ongoing', 'Progress', 'Paused', 'Completed']

const TO_BOARD = {
  Pending: 'To Do',
  Paused: 'To Do',
  Ongoing: 'In Progress',
  Progress: 'In Progress',
  Completed: 'Done',
}

const TO_PLAN = {
  'To Do': 'Pending',
  'In Progress': 'Ongoing',
  Testing: 'Progress',
  Done: 'Completed',
}

export const toBoardColumn = (status) =>
  BOARD_COLUMNS.includes(status) ? status : TO_BOARD[status] || 'To Do'

export const toPlanStatus = (status) =>
  PLAN_STATUSES.includes(status) ? status : TO_PLAN[status] || 'Pending'
