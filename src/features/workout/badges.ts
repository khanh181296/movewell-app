import { activeDays, type Session } from './calc'
import { DAILY_ROTATION, ROUTINES } from './routines'

export type BadgeId =
  | 'first'
  | 'streak3'
  | 'streak7'
  | 'streak30'
  | 'workouts10'
  | 'workouts50'
  | 'workouts100'
  | 'minutes100'
  | 'minutes500'
  | 'minutes1000'
  | 'explorer'
  | 'allRounder'
  | 'earlyBird'
  | 'nightOwl'
  | 'builder'

type Context = { sessions: readonly Session[]; ownRoutines: number }

const minutes = (sessions: readonly Session[]) =>
  sessions.reduce((sum, session) => sum + session.seconds, 0) / 60

/** Longest run of workout days in a row, at any time */
export function bestStreak(sessions: readonly Session[]) {
  const days = [...activeDays(sessions)].sort()
  let best = 0
  let run = 0
  let previous: Date | null = null
  for (const key of days) {
    const [year, month, day] = key.split('-').map(Number)
    const date = new Date(year!, month! - 1, day!)
    const next = previous
      ? new Date(previous.getFullYear(), previous.getMonth(), previous.getDate() + 1)
      : null
    run = next && next.getTime() === date.getTime() ? run + 1 : 1
    best = Math.max(best, run)
    previous = date
  }
  return best
}

const tried = (sessions: readonly Session[]) => new Set(sessions.map((session) => session.routine))

/** Every badge in display order, with its emoji and how it is earned */
export const BADGES: readonly {
  id: BadgeId
  emoji: string
  earned: (context: Context) => boolean
}[] = [
  { id: 'first', emoji: '🌱', earned: ({ sessions }) => sessions.length >= 1 },
  { id: 'streak3', emoji: '🔥', earned: ({ sessions }) => bestStreak(sessions) >= 3 },
  { id: 'streak7', emoji: '⚡', earned: ({ sessions }) => bestStreak(sessions) >= 7 },
  { id: 'streak30', emoji: '👑', earned: ({ sessions }) => bestStreak(sessions) >= 30 },
  { id: 'workouts10', emoji: '🥉', earned: ({ sessions }) => sessions.length >= 10 },
  { id: 'workouts50', emoji: '🥈', earned: ({ sessions }) => sessions.length >= 50 },
  { id: 'workouts100', emoji: '🥇', earned: ({ sessions }) => sessions.length >= 100 },
  { id: 'minutes100', emoji: '⏱️', earned: ({ sessions }) => minutes(sessions) >= 100 },
  { id: 'minutes500', emoji: '🚀', earned: ({ sessions }) => minutes(sessions) >= 500 },
  { id: 'minutes1000', emoji: '🏔️', earned: ({ sessions }) => minutes(sessions) >= 1000 },
  {
    id: 'explorer',
    emoji: '🧭',
    earned: ({ sessions }) => {
      const done = tried(sessions)
      return ROUTINES.every((routine) => done.has(routine.id))
    },
  },
  {
    id: 'allRounder',
    emoji: '🎯',
    earned: ({ sessions }) => {
      const done = tried(sessions)
      return DAILY_ROTATION.every((id) => done.has(id))
    },
  },
  {
    id: 'earlyBird',
    emoji: '🐦',
    earned: ({ sessions }) => sessions.some((session) => new Date(session.at).getHours() < 7),
  },
  {
    id: 'nightOwl',
    emoji: '🦉',
    earned: ({ sessions }) => sessions.some((session) => new Date(session.at).getHours() >= 22),
  },
  { id: 'builder', emoji: '🛠️', earned: ({ ownRoutines }) => ownRoutines >= 1 },
]

export const earnedBadges = (context: Context) =>
  new Set(BADGES.filter((badge) => badge.earned(context)).map((badge) => badge.id))

/** Badges the latest workout unlocked */
export function newBadges(context: Context, latest: Session) {
  const before = earnedBadges({
    ...context,
    sessions: context.sessions.filter((session) => session.id !== latest.id),
  })
  return BADGES.filter((badge) => !before.has(badge.id) && badge.earned(context))
}
