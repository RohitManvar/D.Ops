import { addDays, todayISO, parseISODate } from '@/lib/date'

export const DEMO_USER_ID = 'demo-user'

export const demoUser = {
  id: DEMO_USER_ID,
  email: 'alex@example.com',
  user_metadata: {
    full_name: 'Alex Morgan',
    role: 'executor',
    customProjects: ['Atlas Mobile', 'Billing Revamp', 'Support Portal'],
  },
}

const id = (prefix, n) => `${prefix}-${n}`

const DAILY = [
  ['Atlas Mobile', 'Onboarding is down to three screens. Sign-in still needs work on slow networks.', ['Cut onboarding from five screens to three', 'Add retry to the sign-in request'], ['Test sign-in on a throttled connection'], '', 'Finish sign-in testing and start push permissions', ['Feature']],
  ['Billing Revamp', 'Invoice totals now match the old system for every test account.', ['Compare invoice totals against the old system', 'Fix rounding on multi-currency invoices', 'Write a migration checklist'], [], '', 'Walk finance through the migration checklist', ['Bug', 'Review']],
  ['Atlas Mobile', 'Push notifications work on Android.', ['Send a test push on Android', 'Handle taps that open a project'], ['Set up the iOS certificate'], 'Waiting for access to the Apple developer account', 'Chase account access', ['Blocked']],
  ['Support Portal', 'Search is fast enough to ship.', ['Index help articles by title and body', 'Bring search under 200 ms', 'Add an empty state for no results'], [], '', 'Usability session with two support agents', ['Feature']],
  ['Atlas Mobile', '', ['Review the offline sync proposal', 'Fix a crash when a project has no tasks'], ['Reply to design feedback on the tab bar'], '', 'Start offline sync', ['Bug']],
  ['Billing Revamp', 'Finance signed off on the new invoice layout.', ['Update the invoice PDF layout', 'Get finance sign-off', 'Add tax ID to the footer'], [], '', 'Dry run of the migration', ['Meeting']],
  ['Support Portal', 'Agents found the reply box too small. Fixed the same day.', ['Run a usability session with two agents', 'Make the reply box grow with the text'], ['Add keyboard shortcuts for macros'], '', 'Keyboard shortcuts', ['Meeting']],
  ['Atlas Mobile', '', ['Queue edits made offline', 'Show a badge for unsynced changes', 'Write tests for the sync queue'], ['Handle conflicting edits'], '', 'Conflict handling', ['Feature']],
]

export function createSeed() {
  const today = todayISO()
  const stamp = (days) => `${addDays(today, days)}T09:00:00.000Z`
  const base = (n, days) => ({ user_id: DEMO_USER_ID, created_at: stamp(days), updated_at: stamp(days), order_index: n })

  const notes = []
  const note = (n, date, [project, summary, done, open, blockers, tomorrow, tags]) => ({
    id: id('note', n),
    user_id: DEMO_USER_ID,
    date,
    project,
    summary,
    updates: [
      ...done.map((text, i) => ({ id: id(`n${n}d`, i), text, done: true })),
      ...open.map((text, i) => ({ id: id(`n${n}o`, i), text, done: false })),
    ],
    blockers,
    tomorrow,
    tags,
    pinned: false,
    whatsapp_message: '',
    created_at: `${date}T09:00:00.000Z`,
  })

  notes.push(note(0, today, ['Atlas Mobile', 'Conflict handling is the last big piece before the beta.', ['Merge the sync queue', 'Agree conflict rules with design'], ['Show both versions when edits conflict', 'Send the beta invite list to Priya', 'Update the release notes'], '', 'Cut the first beta build', ['Feature']]))
  let n = 1
  for (let back = 1; back <= 34; back++) {
    const date = addDays(today, -back)
    const weekday = parseISODate(date).getDay()
    if (weekday === 0 || weekday === 6 || back === 17) continue
    notes.push(note(n, date, DAILY[(n * 3) % DAILY.length]))
    n++
  }
  notes[3].pinned = true

  const gantt_projects = [
    { id: 'p-atlas', name: 'Atlas Mobile', company: 'Northwind', start_date: addDays(today, -31), ...base(0, -31) },
    { id: 'p-billing', name: 'Billing Revamp', company: 'Internal', start_date: addDays(today, -45), ...base(1, -45) },
    { id: 'p-support', name: 'Support Portal', company: 'Fabrikam', start_date: addDays(today, -20), ...base(2, -60) },
  ]

  const sprints = [
    { id: 's-atlas-2', project_id: 'p-atlas', goal: 'Get the offline beta into ten hands', status: 'Active', start_date: addDays(today, -8), end_date: addDays(today, 5), deliverables: 'Offline editing\nConflict screen\nBeta build on both stores', ...base(0, -9) },
    { id: 's-atlas-1', project_id: 'p-atlas', goal: 'Rebuild onboarding', status: 'Completed', start_date: addDays(today, -23), end_date: addDays(today, -10), deliverables: 'Three-screen onboarding\nSign-in that survives bad networks', ...base(1, -24) },
    { id: 's-billing-1', project_id: 'p-billing', goal: 'Move every customer to the new invoices', status: 'Planning', start_date: addDays(today, 6), end_date: addDays(today, 19), deliverables: 'Dry run\nMigration\nOld system switched off', ...base(2, -5) },
    { id: 's-support-1', project_id: 'p-support', goal: 'Agents can answer without leaving the portal', status: 'Planning', start_date: addDays(today, 3), end_date: addDays(today, 16), deliverables: 'Macros\nKeyboard shortcuts', ...base(3, -4) },
  ]

  const task = (n, title, sprint_id, phase, status, execution_stage, from, to, progress) => ({
    id: id('task', n), title, sprint_id, phase, status, execution_stage,
    start_date: addDays(today, from), end_date: addDays(today, to), progress,
    is_starred: n === 4, note: '', ...base(n, -20 + n),
  })
  const tasks = [
    task(1, 'Three-screen onboarding', 's-atlas-1', 'Onboarding', 'Done', 'Development', -22, -15, '100%'),
    task(2, 'Retry sign-in on slow networks', 's-atlas-1', 'Onboarding', 'Done', 'Testing', -16, -11, '100%'),
    task(3, 'Queue edits made offline', 's-atlas-2', 'Offline sync', 'Testing', 'Testing', -8, -1, '80%'),
    task(4, 'Show both versions when edits conflict', 's-atlas-2', 'Offline sync', 'In Progress', 'Development', -3, 2, '45%'),
    task(5, 'Badge for unsynced changes', 's-atlas-2', 'Offline sync', 'In Progress', 'Development', -2, 1, '60%'),
    task(6, 'Beta build for Android', 's-atlas-2', 'Beta release', 'To Do', 'Deployment', 2, 4, '0%'),
    task(7, 'Beta build for iOS', 's-atlas-2', 'Beta release', 'To Do', 'Deployment', 2, 5, '0%'),
    task(8, 'Write release notes', 's-atlas-2', 'Beta release', 'To Do', 'Documentation', 3, 5, '0%'),
    task(9, 'Dry run of the invoice migration', 's-billing-1', 'Migration', 'To Do', 'Requirement', 6, 9, '0%'),
    task(10, 'Match invoice totals with the old system', 's-billing-1', 'Migration', 'Done', 'Testing', -12, -4, '100%'),
    task(11, 'Keyboard shortcuts for macros', 's-support-1', 'Agent tools', 'In Progress', 'Design', -1, 6, '20%'),
    task(12, 'Search under 200 ms', 's-support-1', 'Agent tools', 'Done', 'Development', -14, -9, '100%'),
  ]

  const feature = (n, project_id, title, description, priority, estimation) => ({ id: id('feature', n), project_id, title, description, priority, estimation, ...base(n, -30 + n) })
  const features = [
    feature(1, 'p-atlas', 'Offline editing', 'Keep working without a connection and sync when it returns.', 'High', '2 weeks'),
    feature(2, 'p-atlas', 'Home screen widget', 'Show today’s tasks without opening the app.', 'Medium', '4 days'),
    feature(3, 'p-atlas', 'Share a project by link', 'Read-only page for clients.', 'Low', '3 days'),
    feature(4, 'p-billing', 'Multi-currency invoices', 'Bill in the customer’s own currency, with the rate shown.', 'High', '1 week'),
    feature(5, 'p-billing', 'Scheduled reminders', 'Email the customer three days before an invoice is due.', 'Medium', '3 days'),
    feature(6, 'p-support', 'Reply macros', 'Insert a saved answer with a shortcut.', 'High', '5 days'),
  ]

  const documents = [
    { id: 'doc-1', project_id: 'p-atlas', title: 'How offline sync works', content: '<h1>How offline sync works</h1><p>Edits are saved on the device first, then sent when there is a connection. Nobody should have to think about whether they are online.</p><h2>Rules</h2><ul><li><p>The newest edit to a field wins.</p></li><li><p>If two people changed the same text, show both and let the user choose.</p></li><li><p>Never drop an edit silently.</p></li></ul><h2>Open questions</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked><span></span></label><div><p>How long do we keep unsent edits?</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>What happens when a project is deleted while offline?</p></div></li></ul>', ...base(0, -2) },
    { id: 'doc-2', project_id: 'p-billing', title: 'Invoice migration checklist', content: '<h1>Invoice migration checklist</h1><p>Run through this once for the dry run and again on the day.</p><ol><li><p>Freeze changes in the old system.</p></li><li><p>Export open invoices.</p></li><li><p>Import and compare totals.</p></li><li><p>Ask finance to confirm ten invoices by hand.</p></li></ol>', ...base(1, -6) },
    { id: 'doc-3', project_id: 'p-support', title: 'Usability notes: support agents', content: '<h1>Usability notes: support agents</h1><p>Two sessions, forty minutes each.</p><p>Both agents typed long replies and ran out of room. The reply box now grows with the text.</p>', ...base(2, -11) },
  ]

  const cat = (cid, category, tone, tasksList) => ({
    id: cid, category, color: `bg-${tone}-200`, barColor: `bg-${tone}-300`, textColor: `text-${tone}-900`,
    tasks: tasksList.map(([name, from, to, progress], i) => ({ id: `${cid}-${i}`, name, progress, start: addDays(today, from), end: addDays(today, to) })),
  })
  const gantt_data = [
    { id: 'g-1', project_id: 'p-atlas', ...base(0, -31), tasks_json: [
      cat('c1', 'Onboarding', 'purple', [['Cut to three screens', -29, -20, '100%'], ['Sign-in retries', -21, -13, '100%']]),
      cat('c2', 'Offline sync', 'blue', [['Sync queue', -12, -2, '80%'], ['Conflict screen', -4, 3, '45%'], ['Unsynced badge', -2, 2, '60%']]),
      cat('c3', 'Beta release', 'emerald', [['Store builds', 2, 6, '0%'], ['Release notes', 3, 6, '0%'], ['Invite testers', 6, 9, '0%']]),
    ] },
    { id: 'g-2', project_id: 'p-billing', ...base(1, -45), tasks_json: [
      cat('c4', 'Invoices', 'yellow', [['New layout', -40, -26, '100%'], ['Match old totals', -24, -4, '100%']]),
      cat('c5', 'Migration', 'pink', [['Dry run', 6, 9, '0%'], ['Move customers', 10, 19, '0%']]),
    ] },
    { id: 'g-3', project_id: 'p-support', ...base(2, -20), tasks_json: [
      cat('c6', 'Agent tools', 'blue', [['Search', -18, -9, '100%'], ['Macros', -1, 12, '20%']]),
    ] },
  ]

  return {
    notes, gantt_projects, gantt_data, sprints, tasks, features, documents,
    profiles: [
      { id: DEMO_USER_ID, email: demoUser.email, full_name: 'Alex Morgan', role: 'executor' },
      { id: 'demo-reviewer', email: 'priya@example.com', full_name: 'Priya Shah', role: 'reviewer' },
    ],
    approvals: [
      { id: 'a-1', requester_id: DEMO_USER_ID, reviewer_id: 'demo-reviewer', target_type: 'sprint_plan', target_id: 's-atlas-2', status: 'Read', created_at: stamp(-8) },
    ],
    shared_links: [], phase_metadata: [], pomodoro_sessions: [],
  }
}
