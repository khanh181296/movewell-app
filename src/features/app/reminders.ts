import { BRAND } from '@/brand'
import { dayKey, useWorkoutStore } from '@/features/workout'
import { i18n } from '@/lib/i18n'
import type { Reminder } from '@/lib/reminders'

/** Different nudges through the week, so the reminder does not read the same every day */
const BODIES = 5

/** One nudge a day for the next week, skipping today once a workout is done */
export const appReminders = (now = new Date()): Reminder[] => {
  const sessions = useWorkoutStore.getState().sessions
  const movedToday = sessions.some((session) => dayKey(session.at) === dayKey(now))
  const [hours = 18, minutes = 30] = (BRAND.reminderTimes[0] ?? '18:30').split(':').map(Number)
  const reminders: Reminder[] = []
  for (let day = 0; day < 7; day++) {
    const date = new Date(now)
    date.setDate(now.getDate() + day)
    date.setHours(hours, minutes, 0, 0)
    if (date <= now || (day === 0 && movedToday)) continue
    reminders.push({
      id: date.toISOString(),
      date,
      title: i18n.t('reminders.title'),
      body: i18n.t(`reminders.body${((date.getDay() % BODIES) + 1) as 1 | 2 | 3 | 4 | 5}`),
      url: '/',
    })
  }
  return reminders
}
