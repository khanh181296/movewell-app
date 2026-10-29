import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage'

import { builtIn, type Session } from './calc'
import type { Routine } from './routines'

/** Workouts kept for the stats; older ones are dropped */
const MAX_SESSIONS = 1000

type WorkoutState = {
  sessions: Session[]
  /** The user's own routines */
  custom: Routine[]
  /** Workout days aimed for each week */
  weeklyGoal: number
  /** Spoken coaching during a workout */
  voice: boolean
  /** Quieter moves instead of jumping ones */
  quiet: boolean
  logSession: (session: Omit<Session, 'id' | 'at'>, now?: Date) => Session
  removeSession: (id: string) => void
  saveRoutine: (routine: Routine) => void
  deleteRoutine: (id: string) => void
  setWeeklyGoal: (days: number) => void
  setVoice: (on: boolean) => void
  setQuiet: (on: boolean) => void
}

export const newId = (now = Date.now()) => `${now}-${Math.random().toString(36).slice(2, 8)}`

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set, get) => ({
      sessions: [],
      custom: [],
      weeklyGoal: 3,
      voice: true,
      quiet: false,
      logSession: (session, now = new Date()) => {
        const created: Session = { ...session, id: newId(now.getTime()), at: now.getTime() }
        set({ sessions: [...get().sessions, created].slice(-MAX_SESSIONS) })
        return created
      },
      removeSession: (id) =>
        set({ sessions: get().sessions.filter((session) => session.id !== id) }),
      saveRoutine: (routine) => {
        const exists = get().custom.some((other) => other.id === routine.id)
        set({
          custom: exists
            ? get().custom.map((other) => (other.id === routine.id ? routine : other))
            : [...get().custom, routine],
        })
      },
      deleteRoutine: (id) => set({ custom: get().custom.filter((routine) => routine.id !== id) }),
      setWeeklyGoal: (weeklyGoal) => set({ weeklyGoal: Math.min(7, Math.max(1, weeklyGoal)) }),
      setVoice: (voice) => set({ voice }),
      setQuiet: (quiet) => set({ quiet }),
    }),
    { name: 'workout', storage: createJSONStorage(() => zustandStorage) },
  ),
)

/** A routine by id, built-in or the user's own */
export const findRoutine = (id: string | undefined, custom: readonly Routine[]) =>
  id ? (builtIn(id) ?? custom.find((routine) => routine.id === id)) : undefined
