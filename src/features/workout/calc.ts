import { localDateKey } from '@/lib/utils'

import { type ExerciseKey, quietMove } from './exercises'
import { DAILY_ROTATION, GET_READY, type Routine, ROUTINES } from './routines'

export type Step =
  | { type: 'ready'; exercise: ExerciseKey; seconds: number }
  | { type: 'work'; exercise: ExerciseKey; seconds: number; round: number; index: number }
  | { type: 'rest'; next: ExerciseKey; seconds: number }

export type Session = {
  id: string
  routine: string
  name: string
  emoji: string
  at: number
  /** Seconds actually spent moving or resting, without pauses */
  seconds: number
  moves: number
}

/** Every timed step of a routine: get ready, then each move with rests between */
export function buildPlan(
  routine: Pick<Routine, 'exercises' | 'work' | 'rest' | 'rounds'>,
  quiet = false,
) {
  const moves = quiet ? routine.exercises.map(quietMove) : routine.exercises
  const [first] = moves
  if (!first) return []
  const steps: Step[] = [{ type: 'ready', exercise: first, seconds: GET_READY }]
  for (let round = 0; round < routine.rounds; round++) {
    moves.forEach((exercise, index) => {
      if (steps.length > 1 && routine.rest > 0)
        steps.push({ type: 'rest', next: exercise, seconds: routine.rest })
      steps.push({ type: 'work', exercise, seconds: routine.work, round, index })
    })
  }
  return steps
}

export const planSeconds = (steps: readonly Step[]) =>
  steps.reduce((sum, step) => sum + step.seconds, 0)

/** Length of a routine in whole minutes, at least one */
export const routineMinutes = (routine: Pick<Routine, 'exercises' | 'work' | 'rest' | 'rounds'>) =>
  Math.max(1, Math.round(planSeconds(buildPlan(routine)) / 60))

export const builtIn = (id: string) => ROUTINES.find((routine) => routine.id === id)

export const dayKey = (date: Date | number) => localDateKey(new Date(date))

const shift = (date: Date, days: number) => {
  const next = new Date(date)
  next.setDate(date.getDate() + days)
  return next
}

/** Days with at least one workout */
export const activeDays = (sessions: readonly Session[]) =>
  new Set(sessions.map((session) => dayKey(session.at)))

/** Workout days in a row, ending today, or yesterday while today is still open */
export function streak(sessions: readonly Session[], now = new Date()) {
  const days = activeDays(sessions)
  let day = days.has(dayKey(now)) ? now : shift(now, -1)
  let count = 0
  while (days.has(dayKey(day))) {
    count++
    day = shift(day, -1)
  }
  return count
}

/** Monday of the week holding `now` */
export function weekStart(now = new Date()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

/** The seven days of this week, Monday first, with whether each one had a workout */
export function thisWeek(sessions: readonly Session[], now = new Date()) {
  const days = activeDays(sessions)
  const start = weekStart(now)
  return Array.from({ length: 7 }, (_, offset) => {
    const date = shift(start, offset)
    const key = dayKey(date)
    return { key, date, done: days.has(key), today: key === dayKey(now) }
  })
}

/** Minutes moved on each of the last `count` days, oldest first */
export function dailyMinutes(sessions: readonly Session[], count: number, now = new Date()) {
  const totals = new Map<string, number>()
  for (const session of sessions) {
    const key = dayKey(session.at)
    totals.set(key, (totals.get(key) ?? 0) + session.seconds)
  }
  return Array.from({ length: count }, (_, offset) => {
    const date = shift(now, offset - count + 1)
    const key = dayKey(date)
    return { key, date, minutes: Math.round((totals.get(key) ?? 0) / 60) }
  })
}

/** Totals over the last `days` days, today included */
export function totals(sessions: readonly Session[], days: number, now = new Date()) {
  const from = shift(now, -(days - 1))
  from.setHours(0, 0, 0, 0)
  const recent = sessions.filter((session) => session.at >= from.getTime())
  return {
    workouts: recent.length,
    minutes: Math.round(recent.reduce((sum, session) => sum + session.seconds, 0) / 60),
    moves: recent.reduce((sum, session) => sum + session.moves, 0),
    days: activeDays(recent).size,
  }
}

/** Routines done most often, with how many times */
export function favourites(sessions: readonly Session[], limit = 3) {
  const counts = new Map<string, { session: Session; count: number }>()
  for (const session of sessions) {
    const entry = counts.get(session.routine)
    counts.set(session.routine, { session, count: (entry?.count ?? 0) + 1 })
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, limit)
}

/**
 * Today's pick: a gentle start in the morning, a stretch late at night, otherwise
 * the training routine left longest without a turn.
 */
export function suggestion(sessions: readonly Session[], now = new Date()): Routine {
  const hour = now.getHours()
  if (hour >= 5 && hour < 10) return builtIn('wakeUp')!
  if (hour >= 21 || hour < 5) return builtIn('bedtime')!
  const lastDone = (id: string) =>
    sessions.reduce(
      (last, session) => (session.routine === id ? Math.max(last, session.at) : last),
      0,
    )
  const id = [...DAILY_ROTATION].sort((a, b) => lastDone(a) - lastDone(b))[0]!
  return builtIn(id)!
}
