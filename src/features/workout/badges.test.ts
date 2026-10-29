import { BADGES, bestStreak, earnedBadges, newBadges } from './badges'
import type { Session } from './calc'
import { ROUTINES } from './routines'

const day = (offset: number, hour = 12) => new Date(2026, 9, 1 + offset, hour).getTime()

const session = (id: string, at: number, routine = 'full7', seconds = 480): Session => ({
  id,
  routine,
  name: routine,
  emoji: '⚡',
  at,
  seconds,
  moves: 12,
})

describe('badges', () => {
  it('finds the longest run of days', () => {
    expect(bestStreak([])).toBe(0)
    const sessions = [0, 1, 2, 5, 6, 6, 7, 8, 9].map((offset, i) => session(`s${i}`, day(offset)))
    expect(bestStreak(sessions)).toBe(5)
  })

  it('reports only the badges the latest workout unlocked', () => {
    const first = session('a', day(0, 6))
    expect(
      newBadges({ sessions: [first], ownRoutines: 0 }, first).map((badge) => badge.id),
    ).toEqual(['first', 'earlyBird'])
    const sessions = [first, session('b', day(1)), session('c', day(2))]
    expect(newBadges({ sessions, ownRoutines: 1 }, sessions[2]!).map((badge) => badge.id)).toEqual([
      'streak3',
    ])
  })

  it('counts minutes, routines tried and own routines', () => {
    const sessions = ROUTINES.map((routine, i) => session(`r${i}`, day(i * 2, 23), routine.id, 900))
    const earned = earnedBadges({ sessions, ownRoutines: 1 })
    expect(earned).toEqual(
      new Set(['first', 'minutes100', 'explorer', 'allRounder', 'nightOwl', 'builder']),
    )
    expect(BADGES.length).toBe(15)
  })
})
