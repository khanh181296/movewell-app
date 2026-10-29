export type Kind = 'cardio' | 'strength' | 'core' | 'stretch'

export const KINDS: readonly Kind[] = ['cardio', 'strength', 'core', 'stretch']

export const KIND_EMOJI: Record<Kind, string> = {
  cardio: '❤️',
  strength: '💪',
  core: '🔥',
  stretch: '🧘',
}

type Exercise = { emoji: string; kind: Kind; sides?: boolean; jumps?: boolean }

/** Bodyweight moves that need no equipment beyond a chair, a wall or a step */
export const EXERCISES = {
  jumpingJacks: { emoji: '🤸', kind: 'cardio', jumps: true },
  highKnees: { emoji: '🏃', kind: 'cardio', jumps: true },
  marchInPlace: { emoji: '🚶', kind: 'cardio' },
  stepJacks: { emoji: '🙋', kind: 'cardio' },
  kneeDrives: { emoji: '🕺', kind: 'cardio' },
  shadowBoxing: { emoji: '🥊', kind: 'cardio' },
  mountainClimbers: { emoji: '🧗', kind: 'cardio' },
  burpees: { emoji: '💥', kind: 'cardio', jumps: true },
  skaters: { emoji: '⛸️', kind: 'cardio', jumps: true },
  buttKicks: { emoji: '🦶', kind: 'cardio', jumps: true },
  jumpSquats: { emoji: '🦘', kind: 'cardio', jumps: true },
  squats: { emoji: '🏋️', kind: 'strength' },
  pushups: { emoji: '💪', kind: 'strength' },
  kneePushups: { emoji: '🙌', kind: 'strength' },
  lunges: { emoji: '🦵', kind: 'strength', sides: true },
  wallSit: { emoji: '🧱', kind: 'strength' },
  gluteBridge: { emoji: '🌉', kind: 'strength' },
  chairDips: { emoji: '🪑', kind: 'strength' },
  calfRaises: { emoji: '👟', kind: 'strength' },
  stepUps: { emoji: '🪜', kind: 'strength', sides: true },
  plank: { emoji: '📏', kind: 'core' },
  sidePlank: { emoji: '📐', kind: 'core', sides: true },
  crunches: { emoji: '🔥', kind: 'core' },
  bicycleCrunches: { emoji: '🚲', kind: 'core' },
  legRaises: { emoji: '🦿', kind: 'core' },
  superman: { emoji: '🦸', kind: 'core' },
  deadBug: { emoji: '🪲', kind: 'core' },
  armCircles: { emoji: '🔄', kind: 'stretch' },
  neckRolls: { emoji: '🙆', kind: 'stretch' },
  shoulderStretch: { emoji: '🤲', kind: 'stretch', sides: true },
  chestOpener: { emoji: '💗', kind: 'stretch' },
  sideBend: { emoji: '🌿', kind: 'stretch', sides: true },
  torsoTwist: { emoji: '🌀', kind: 'stretch' },
  catCow: { emoji: '🐈', kind: 'stretch' },
  childPose: { emoji: '🧎', kind: 'stretch' },
  hamstringStretch: { emoji: '🙇', kind: 'stretch', sides: true },
  quadStretch: { emoji: '🦩', kind: 'stretch', sides: true },
} as const satisfies Record<string, Exercise>

export type ExerciseKey = keyof typeof EXERCISES

export const EXERCISE_KEYS = Object.keys(EXERCISES) as ExerciseKey[]

export const exerciseKind = (key: ExerciseKey): Kind => EXERCISES[key].kind

/** Moves done one side then the other: the coach calls the switch half way */
export const hasSides = (key: ExerciseKey) => 'sides' in EXERCISES[key]

/** Moves with jumping, offered a quieter swap for neighbours downstairs */
export const hasJumps = (key: ExerciseKey) => 'jumps' in EXERCISES[key]

/** Low-impact swaps for jumping moves, for quiet homes and tender knees */
export const QUIET_SWAP: Partial<Record<ExerciseKey, ExerciseKey>> = {
  jumpingJacks: 'stepJacks',
  highKnees: 'kneeDrives',
  buttKicks: 'marchInPlace',
  burpees: 'shadowBoxing',
  skaters: 'lunges',
  jumpSquats: 'squats',
}

export const quietMove = (key: ExerciseKey) => QUIET_SWAP[key] ?? key
