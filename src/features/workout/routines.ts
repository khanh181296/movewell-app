import type { ExerciseKey } from './exercises'

export type Level = 'easy' | 'medium' | 'hard'

export type BuiltInId =
  'full7' | 'wakeUp' | 'deskBreak' | 'core' | 'legs' | 'upper' | 'cardio' | 'bedtime'

export type Routine = {
  id: string
  /** Shown as typed for the user's own routines; built-in ones are translated by id */
  name?: string
  emoji: string
  exercises: ExerciseKey[]
  /** Seconds of each move */
  work: number
  /** Seconds of rest between moves */
  rest: number
  rounds: number
  level: Level
}

/** Ready-made routines, translated with `routines.<id>` */
export const ROUTINES: readonly Routine[] = [
  {
    id: 'full7',
    emoji: '⚡',
    exercises: [
      'jumpingJacks',
      'wallSit',
      'pushups',
      'crunches',
      'stepUps',
      'squats',
      'chairDips',
      'plank',
      'highKnees',
      'lunges',
      'kneePushups',
      'sidePlank',
    ],
    work: 30,
    rest: 10,
    rounds: 1,
    level: 'medium',
  },
  {
    id: 'wakeUp',
    emoji: '🌅',
    exercises: [
      'armCircles',
      'neckRolls',
      'marchInPlace',
      'torsoTwist',
      'sideBend',
      'squats',
      'catCow',
      'chestOpener',
    ],
    work: 30,
    rest: 5,
    rounds: 1,
    level: 'easy',
  },
  {
    id: 'deskBreak',
    emoji: '💻',
    exercises: [
      'neckRolls',
      'shoulderStretch',
      'chestOpener',
      'torsoTwist',
      'sideBend',
      'quadStretch',
      'calfRaises',
      'marchInPlace',
    ],
    work: 30,
    rest: 5,
    rounds: 1,
    level: 'easy',
  },
  {
    id: 'core',
    emoji: '🔥',
    exercises: ['crunches', 'bicycleCrunches', 'legRaises', 'plank', 'deadBug', 'superman'],
    work: 40,
    rest: 15,
    rounds: 2,
    level: 'medium',
  },
  {
    id: 'legs',
    emoji: '🍑',
    exercises: ['squats', 'lunges', 'gluteBridge', 'wallSit', 'calfRaises', 'jumpSquats'],
    work: 40,
    rest: 15,
    rounds: 2,
    level: 'medium',
  },
  {
    id: 'upper',
    emoji: '💪',
    exercises: ['kneePushups', 'chairDips', 'pushups', 'superman', 'armCircles', 'plank'],
    work: 40,
    rest: 20,
    rounds: 2,
    level: 'medium',
  },
  {
    id: 'cardio',
    emoji: '❤️',
    exercises: ['jumpingJacks', 'highKnees', 'mountainClimbers', 'skaters', 'buttKicks', 'burpees'],
    work: 30,
    rest: 15,
    rounds: 3,
    level: 'hard',
  },
  {
    id: 'bedtime',
    emoji: '🌙',
    exercises: [
      'childPose',
      'catCow',
      'hamstringStretch',
      'quadStretch',
      'torsoTwist',
      'chestOpener',
      'sideBend',
      'neckRolls',
    ],
    work: 40,
    rest: 5,
    rounds: 1,
    level: 'easy',
  },
]

/** Routines worth rotating through on an ordinary day */
export const DAILY_ROTATION = ['full7', 'core', 'legs', 'upper', 'cardio'] as const

export const WORK_CHOICES = [20, 30, 40, 45, 60] as const
export const REST_CHOICES = [0, 5, 10, 15, 20, 30] as const
export const ROUND_CHOICES = [1, 2, 3, 4] as const

/** Seconds to get in position before the first move */
export const GET_READY = 10
