import { router, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Card, Switch, Text } from '@/components/ui'
import {
  EXERCISES,
  findRoutine,
  hasJumps,
  hasSides,
  quietMove,
  routineMinutes,
  useNames,
  useWorkoutStore,
} from '@/features/workout'

/** A routine before it starts: its moves, timing and coaching options */
export default function PlanScreen() {
  const { t } = useTranslation()
  const names = useNames()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const custom = useWorkoutStore((state) => state.custom)
  const voice = useWorkoutStore((state) => state.voice)
  const quiet = useWorkoutStore((state) => state.quiet)
  const routine = findRoutine(id, custom)

  if (!routine) {
    return (
      <SubScreen title={t('player.missing')}>
        <Button label={t('common.back')} onPress={() => router.back()} />
      </SubScreen>
    )
  }

  const own = Boolean(routine.name)
  const jumpy = routine.exercises.some(hasJumps)
  const moves = quiet ? routine.exercises.map(quietMove) : routine.exercises

  return (
    <SubScreen
      title={`${routine.emoji} ${names.routine(routine)}`}
      subtitle={own ? undefined : names.desc(routine)}
      footer={
        <View className="gap-2 px-5 pt-2" style={{ paddingBottom: insets.bottom + 12 }}>
          <Button
            label={t('plan.start')}
            size="lg"
            onPress={() => router.replace({ pathname: '/workout', params: { id: routine.id } })}
            testID="start"
          />
          <Button
            label={own ? t('plan.edit') : t('plan.copy')}
            variant="ghost"
            onPress={() =>
              router.push({
                pathname: '/routine',
                params: own ? { id: routine.id } : { from: routine.id },
              })
            }
          />
        </View>
      }
    >
      <View className="flex-row flex-wrap gap-2">
        <Fact label={t('common.minutes', { count: routineMinutes(routine) })} />
        <Fact label={t('plan.moves', { count: routine.exercises.length })} />
        <Fact label={t('plan.timing', { work: routine.work, rest: routine.rest })} />
        {routine.rounds > 1 && <Fact label={t('plan.rounds', { count: routine.rounds })} />}
        <Fact label={t(`levels.${routine.level}`)} />
      </View>

      <Card>
        <ToggleRow
          label={`🗣️ ${t('plan.voice')}`}
          hint={t('plan.voiceHint')}
          value={voice}
          onChange={(on) => useWorkoutStore.getState().setVoice(on)}
        />
        {jumpy && (
          <ToggleRow
            label={`🤫 ${t('plan.quiet')}`}
            hint={t('plan.quietHint')}
            value={quiet}
            onChange={(on) => useWorkoutStore.getState().setQuiet(on)}
          />
        )}
      </Card>

      <View className="gap-2">
        {moves.map((key, position) => (
          <View
            key={`${key}-${position}`}
            className="flex-row items-start gap-3 rounded-2xl border border-border bg-card p-3"
          >
            <View className="size-11 items-center justify-center rounded-xl bg-secondary">
              <Text className="text-xl">{EXERCISES[key].emoji}</Text>
            </View>
            <View className="flex-1 gap-0.5">
              <Text variant="label">
                {position + 1}. {names.exercise(key)}
              </Text>
              <Text variant="caption" tone="muted">
                {names.how(key)}
                {hasSides(key) ? ` ${t('plan.sides')}` : ''}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <Text variant="caption" tone="muted">
        {t('today.safety')}
      </Text>
    </SubScreen>
  )
}

function Fact({ label }: { label: string }) {
  return (
    <View className="rounded-full bg-secondary px-3 py-1.5">
      <Text variant="label" className="text-secondary-foreground">
        {label}
      </Text>
    </View>
  )
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <View className="flex-row items-center gap-3 px-4 py-3">
      <View className="flex-1">
        <Text>{label}</Text>
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
  )
}
