// Illustrative web-only formats. Keep the app's NLP implementation out of the website.
const appRules = [
  { pattern: /\b(?:sa\s+)?gcash\b/i, label: 'Open GCash' },
  { pattern: /\b(?:sa\s+)?maya\b/i, label: 'Open Maya' },
  { pattern: /\b(?:sa\s+)?messenger\b/i, label: 'Open Messenger' },
  { pattern: /\b(?:sa\s+)?viber\b/i, label: 'Open Viber' },
  { pattern: /\b(?:sa\s+)?shopee\b/i, label: 'Open Shopee' },
  { pattern: /\b(?:sa\s+)?grab\b/i, label: 'Open Grab' },
]

function detectDemoAction(text) {
  for (const rule of appRules) {
    if (rule.pattern.test(text)) {
      return {
        label: rule.label,
        cleaned: text.replace(rule.pattern, ' ').replace(/\s{2,}/g, ' ').trim(),
      }
    }
  }
  if (/^(?:tawagan|call|text|message|i-message)\b/i.test(text)) {
    return { label: 'Open Messenger', cleaned: text }
  }
  if (/\b(?:bayad|magbayad|pay|bills?|kuryente|tubig)\b/i.test(text)) {
    return { label: 'Open GCash', cleaned: text }
  }
  return { label: null, cleaned: text }
}

function nextPayday1530(now) {
  const candidates = [
    new Date(now.getFullYear(), now.getMonth(), 15, 9, 0, 0, 0),
    new Date(now.getFullYear(), now.getMonth(), Math.min(30, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()), 9, 0, 0, 0),
    new Date(now.getFullYear(), now.getMonth() + 1, 15, 9, 0, 0, 0),
  ]
  return candidates.find(date => date > now) ?? candidates[candidates.length - 1]
}

export function previewDemoReminder(phrase, now = new Date()) {
  const text = phrase.trim().replace(/[.!?]+$/, '')
  const payday = text.match(/^(.+?)\s+tuwing\s+15\s+at\s+30$/i)
  const relative = text.match(/^(.+?)\s+in\s+(\d{1,4})\s+minutes?$/i)
  const clock = text.match(/^(.+?)\s+(bukas ng|sa makalawa ng|tomorrow at|every day at)\s+(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)$/i)

  let task
  let scheduledTime
  let recurrence = 'Does not repeat'

  if (payday) {
    task = payday[1]
    scheduledTime = nextPayday1530(now)
    recurrence = 'Payday · 15th & 30th'
  } else if (relative) {
    const minutes = Number(relative[2])
    if (minutes < 1 || minutes > 1440) return null
    task = relative[1]
    scheduledTime = new Date(now.getTime() + minutes * 60_000)
  } else if (clock) {
    const [, title, format, hour, minute, period] = clock
    task = title
    scheduledTime = new Date(now)
    const hours = Number(hour) % 12 + (period.toLowerCase() === 'pm' ? 12 : 0)
    scheduledTime.setHours(hours, Number(minute ?? 0), 0, 0)
    const lowerFormat = format.toLowerCase()
    if (lowerFormat === 'every day at') {
      recurrence = 'Daily'
      if (scheduledTime <= now) scheduledTime.setDate(scheduledTime.getDate() + 1)
    } else if (lowerFormat === 'sa makalawa ng') {
      scheduledTime.setDate(scheduledTime.getDate() + 2)
    } else {
      scheduledTime.setDate(scheduledTime.getDate() + 1)
    }
  } else {
    return null
  }

  task = task.replace(/^remind (?:me to|to me to)\s+/i, '').trim()
  const action = detectDemoAction(task)
  task = action.cleaned
  if (!task) return null

  return {
    title: task[0].toUpperCase() + task.slice(1),
    scheduledTime: scheduledTime.getTime(),
    recurrence,
    actionLabel: action.label,
  }
}
