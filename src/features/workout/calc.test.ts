import {
  buildPlan,
  dailyMinutes,
  favourites,
  planSeconds,
  routineMinutes,
  type Session,
  streak,
  suggestion,
  thisWeek,
  totals,
} from './calc'
import { EXERCISE_KEYS, hasSides, QUIET_SWAP, quietMove } from './exercises'
import { GET_READY, ROUTINES } from './routines'

const now = new Date(2026, 9, 29, 14, 0) // Thursday afternoon

const session = (daysAgo: number, routine = 'full7', minutes = 8): Session => {
  const at = new Date(now)
  at.setDate(now.getDate() - daysAgo)
  return {
    id: `${daysAgo}-${routine}`,
    routine,
    name: routine,
    emoji: '⚡',
    at: at.getTime(),
    seconds: minutes * 60,
    moves: 12,
  }
}

describe('buildPlan', () => {
  it('starts with a get-ready and rests only between moves', () => {
    const steps = buildPlan({ exercises: ['squats', 'plank'], work: 30, rest: 10, rounds: 2 })
    expect(steps.map((step) => step.type)).toEqual([
      'ready',
      'work',
      'rest',
      'work',
      'rest',
      'work',
      'rest',
      'work',
    ])
    expect(planSeconds(steps)).toBe(GET_READY + 4 * 30 + 3 * 10)
    expect(steps[2]).toMatchObject({ type: 'rest', next: 'plank' })
    expect(steps.at(-1)).toMatchObject({ type: 'work', round: 1, index: 1 })
  })

  it('skips rests when there are none and handles empty routines', () => {
    expect(
      buildPlan({ exercises: ['squats', 'plank'], work: 20, rest: 0, rounds: 1 }),
    ).toHaveLength(3)
    expect(buildPlan({ exercises: [], work: 20, rest: 10, rounds: 1 })).toEqual([])
  })

  it('swaps jumping moves in quiet mode', () => {
    const steps = buildPlan(
      { exercises: ['jumpingJacks', 'burpees'], work: 30, rest: 0, rounds: 1 },
      true,
    )
    expect(steps.filter((step) => step.type === 'work').map((step) => step.exercise)).toEqual([
      'stepJacks',
      'shadowBoxing',
    ])
    for (const swap of Object.values(QUIET_SWAP)) expect(quietMove(swap!)).toBe(swap)
  })

  it('keeps every ready-made routine short and made of known moves', () => {
    for (const routine of ROUTINES) {
      expect(routine.exercises.every((key) => EXERCISE_KEYS.includes(key))).toBe(true)
      expect(routineMinutes(routine)).toBeGreaterThanOrEqual(4)
      expect(routineMinutes(routine)).toBeLessThanOrEqual(15)
    }
    expect(routineMinutes(ROUTINES[0]!)).toBe(8)
    expect(hasSides('lunges')).toBe(true)
    expect(hasSides('squats')).toBe(false)
  })
})

describe('streak', () => {
  it('counts days in a row ending today or yesterday', () => {
    expect(streak([], now)).toBe(0)
    expect(streak([session(0), session(1), session(2), session(4)], now)).toBe(3)
    expect(streak([session(1), session(2)], now)).toBe(2)
    expect(streak([session(2)], now)).toBe(0)
    expect(streak([session(0), session(0, 'core')], now)).toBe(1)
  })
})

describe('week and totals', () => {
  it('lists Monday to Sunday with the days moved', () => {
    const week = thisWeek([session(0), session(3)], now)
    expect(week).toHaveLength(7)
    expect(week[0]!.date.getDay()).toBe(1)
    expect(week.filter((day) => day.done).map((day) => day.date.getDay())).toEqual([1, 4])
    expect(week.find((day) => day.today)?.date.getDay()).toBe(4)
  })

  it('adds up minutes, workouts and active days in a range', () => {
    const sessions = [session(0, 'full7', 8), session(0, 'core', 11), session(6), session(7)]
    expect(totals(sessions, 7, now)).toEqual({ workouts: 3, minutes: 27, moves: 36, days: 2 })
    const chart = dailyMinutes(sessions, 3, now)
    expect(chart.map((day) => day.minutes)).toEqual([0, 0, 19])
  })

  it('ranks favourite routines', () => {
    const top = favourites([session(0, 'core'), session(1, 'core'), session(2, 'legs')])
    expect(top.map((entry) => [entry.session.routine, entry.count])).toEqual([
      ['core', 2],
      ['legs', 1],
    ])
  })
})

describe('suggestion', () => {
  it('fits the time of day and rotates the training routines', () => {
    expect(suggestion([], new Date(2026, 9, 29, 7)).id).toBe('wakeUp')
    expect(suggestion([], new Date(2026, 9, 29, 22)).id).toBe('bedtime')
    expect(suggestion([], now).id).toBe('full7')
    expect(suggestion([session(1, 'full7')], now).id).toBe('core')
  })
})
