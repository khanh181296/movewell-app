import type { TFunction } from 'i18next'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import type { ExerciseKey } from './exercises'
import type { BuiltInId, Routine } from './routines'

export const exerciseName = (t: TFunction, key: ExerciseKey) => t(`moves.${key}.name`)

export const routineName = (t: TFunction, routine: Pick<Routine, 'id' | 'name'>) =>
  routine.name ?? t(`routines.${routine.id as BuiltInId}.name`)

/** Translated names for moves and routines, stable until the language changes */
export function useNames() {
  const { t } = useTranslation()
  return useMemo(
    () => ({
      exercise: (key: ExerciseKey) => exerciseName(t, key),
      how: (key: ExerciseKey) => t(`moves.${key}.how`),
      routine: (routine: Pick<Routine, 'id' | 'name'>) => routineName(t, routine),
      desc: (routine: Pick<Routine, 'id'>) => t(`routines.${routine.id as BuiltInId}.desc`),
    }),
    [t],
  )
}
