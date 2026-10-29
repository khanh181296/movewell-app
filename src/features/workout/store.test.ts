import { findRoutine, useWorkoutStore } from './store'

const now = new Date(2026, 9, 29, 10, 0)

beforeEach(() => useWorkoutStore.setState({ sessions: [], custom: [], weeklyGoal: 3 }))

describe('workout store', () => {
  it('logs and removes sessions', () => {
    const store = useWorkoutStore.getState()
    const done = store.logSession(
      { routine: 'core', name: 'Core', emoji: '🔥', seconds: 600, moves: 12 },
      now,
    )
    expect(done.at).toBe(now.getTime())
    expect(useWorkoutStore.getState().sessions).toHaveLength(1)
    store.removeSession(done.id)
    expect(useWorkoutStore.getState().sessions).toEqual([])
  })

  it('saves, edits and deletes own routines next to the built-in ones', () => {
    const store = useWorkoutStore.getState()
    const mine = {
      id: 'own-1',
      name: 'Lunch',
      emoji: '🎯',
      exercises: ['squats' as const],
      work: 30,
      rest: 10,
      rounds: 1,
      level: 'easy' as const,
    }
    store.saveRoutine(mine)
    store.saveRoutine({ ...mine, rounds: 2 })
    const custom = useWorkoutStore.getState().custom
    expect(custom).toHaveLength(1)
    expect(findRoutine('own-1', custom)?.rounds).toBe(2)
    expect(findRoutine('core', custom)?.id).toBe('core')
    expect(findRoutine('missing', custom)).toBeUndefined()
    store.deleteRoutine('own-1')
    expect(useWorkoutStore.getState().custom).toEqual([])
  })

  it('keeps the weekly goal between one and seven days', () => {
    useWorkoutStore.getState().setWeeklyGoal(9)
    expect(useWorkoutStore.getState().weeklyGoal).toBe(7)
    useWorkoutStore.getState().setWeeklyGoal(0)
    expect(useWorkoutStore.getState().weeklyGoal).toBe(1)
  })
})
