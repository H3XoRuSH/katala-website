// Illustrative web-only formats. Keep the app's NLP implementation out of the website.
export function previewDemoReminder(phrase, now = new Date()) {
  const text = phrase.trim().replace(/[.!?]+$/, '')
  const relative = text.match(/^(.+?)\s+in\s+(\d{1,4})\s+minutes?$/i)
  const clock = text.match(/^(.+?)\s+(bukas ng|tomorrow at|every day at)\s+(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)$/i)

  let task
  let scheduledTime
  let recurrence = 'Does not repeat'

  if (relative) {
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
    if (format.toLowerCase() === 'every day at') {
      recurrence = 'Daily'
      if (scheduledTime <= now) scheduledTime.setDate(scheduledTime.getDate() + 1)
    } else {
      scheduledTime.setDate(scheduledTime.getDate() + 1)
    }
  } else {
    return null
  }

  task = task.replace(/^remind (?:me to|to me to)\s+/i, '').trim()
  if (!task) return null

  return {
    title: task[0].toUpperCase() + task.slice(1),
    scheduledTime: scheduledTime.getTime(),
    recurrence,
  }
}
