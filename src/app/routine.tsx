import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowDown, ArrowUp, X } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { dialog, toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Chip, Icon, Input, SegmentedControl, Text } from '@/components/ui'
import {
  EXERCISE_KEYS,
  type ExerciseKey,
  exerciseKind,
  EXERCISES,
  findRoutine,
  type Kind,
  KIND_EMOJI,
  KINDS,
  type Level,
  newId,
  REST_CHOICES,
  ROUND_CHOICES,
  routineMinutes,
  useNames,
  useWorkoutStore,
  WORK_CHOICES,
} from '@/features/workout'
import { analytics } from '@/lib/analytics'
import { playEffect } from '@/lib/sound'

const EMOJIS = ['💪', '🔥', '⚡', '🏃', '🧘', '🌅', '🌙', '❤️', '🦵', '🍑', '🎯', '🌟'] as const

/** Moves allowed in one routine */
const MAX_MOVES = 20

const levelFor = (moves: readonly ExerciseKey[], work: number): Level => {
  const share = moves.filter((key) => exerciseKind(key) !== 'stretch').length / (moves.length || 1)
  if (share < 0.5) return 'easy'
  return work >= 40 && share > 0.8 ? 'hard' : 'medium'
}

/** Build a routine from scratch (`/routine`), from a ready-made one (`?from=`) or edit one (`?id=`) */
export default function RoutineScreen() {
  const { t } = useTranslation()
  const names = useNames()
  const insets = useSafeAreaInsets()
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>()
  const custom = useWorkoutStore((state) => state.custom)
  const existing = id ? custom.find((routine) => routine.id === id) : undefined
  const source = existing ?? findRoutine(from, custom)
  const [name, setName] = useState(
    existing?.name ?? (source ? t('routine.copyName', { name: names.routine(source) }) : ''),
  )
  const [emoji, setEmoji] = useState(source?.emoji ?? EMOJIS[0])
  const [moves, setMoves] = useState<ExerciseKey[]>(source ? [...source.exercises] : [])
  const [work, setWork] = useState(source?.work ?? 30)
  const [rest, setRest] = useState(source?.rest ?? 10)
  const [rounds, setRounds] = useState(source?.rounds ?? 1)
  const [kind, setKind] = useState<Kind>('cardio')

  const add = (key: ExerciseKey) => {
    if (moves.length >= MAX_MOVES) {
      toast.info(t('routine.tooMany', { count: MAX_MOVES }))
      return
    }
    void Haptics.selectionAsync()
    setMoves([...moves, key])
  }

  const shift = (from: number, by: number) => {
    const to = from + by
    if (to < 0 || to >= moves.length) return
    const next = [...moves]
    ;[next[from], next[to]] = [next[to]!, next[from]!]
    setMoves(next)
  }

  const save = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error(t('routine.nameRequired'))
      return
    }
    if (!moves.length) {
      toast.error(t('routine.movesRequired'))
      return
    }
    const routine = {
      id: existing?.id ?? `own-${newId()}`,
      name: trimmed,
      emoji,
      exercises: moves,
      work,
      rest,
      rounds,
      level: levelFor(moves, work),
    }
    useWorkoutStore.getState().saveRoutine(routine)
    if (!existing) {
      analytics.track({ name: 'routine_created', moves: moves.length })
      playEffect('add')
    }
    toast.success(t('routine.saved', { name: trimmed }))
    router.dismissTo({ pathname: '/plan', params: { id: routine.id } })
  }

  const remove = async () => {
    if (!existing) return
    const confirmed = await dialog.confirm({
      title: t('routine.deleteConfirm', { name: existing.name }),
      confirmLabel: t('common.delete'),
      destructive: true,
    })
    if (!confirmed) return
    useWorkoutStore.getState().deleteRoutine(existing.id)
    router.dismissTo('/')
  }

  const preview = { exercises: moves, work, rest, rounds }

  return (
    <SubScreen
      title={existing ? t('routine.titleEdit') : t('routine.titleNew')}
      footer={
        <View className="gap-2 px-5 pt-2" style={{ paddingBottom: insets.bottom + 12 }}>
          <Button
            label={
              moves.length
                ? t('routine.save', { minutes: routineMinutes(preview) })
                : t('routine.saveEmpty')
            }
            onPress={save}
            testID="save-routine"
          />
          {existing && (
            <Button label={t('common.delete')} variant="ghost" onPress={() => void remove()} />
          )}
        </View>
      }
    >
      <Input
        label={t('routine.name')}
        placeholder={t('routine.namePlaceholder')}
        value={name}
        onChangeText={setName}
        maxLength={30}
        testID="routine-name"
      />
      <View className="flex-row flex-wrap gap-2">
        {EMOJIS.map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: emoji === value }}
            onPress={() => setEmoji(value)}
            className={
              emoji === value
                ? 'size-11 items-center justify-center rounded-xl bg-primary/20'
                : 'size-11 items-center justify-center rounded-xl bg-muted'
            }
          >
            <Text className="text-xl">{value}</Text>
          </Pressable>
        ))}
      </View>

      <View className="gap-2">
        <Text variant="label">{t('routine.moves', { count: moves.length })}</Text>
        {moves.length ? (
          moves.map((key, position) => (
            <View
              key={`${key}-${position}`}
              className="flex-row items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2"
            >
              <Text className="text-xl">{EXERCISES[key].emoji}</Text>
              <Text variant="label" className="flex-1" numberOfLines={1}>
                {position + 1}. {names.exercise(key)}
              </Text>
              <SmallButton
                icon={ArrowUp}
                label={t('routine.up')}
                onPress={() => shift(position, -1)}
              />
              <SmallButton
                icon={ArrowDown}
                label={t('routine.down')}
                onPress={() => shift(position, 1)}
              />
              <SmallButton
                icon={X}
                label={t('routine.remove')}
                onPress={() => setMoves(moves.filter((_, other) => other !== position))}
              />
            </View>
          ))
        ) : (
          <Text variant="caption" tone="muted">
            {t('routine.movesEmpty')}
          </Text>
        )}
      </View>

      <View className="gap-2">
        <Text variant="label">{t('routine.add')}</Text>
        <SegmentedControl<Kind>
          options={KINDS.map((value) => ({
            value,
            label: `${KIND_EMOJI[value]} ${t(`kinds.${value}`)}`,
          }))}
          value={kind}
          onChange={setKind}
        />
        <View className="flex-row flex-wrap gap-2">
          {EXERCISE_KEYS.filter((key) => exerciseKind(key) === kind).map((key) => (
            <Chip
              key={key}
              emoji={EXERCISES[key].emoji}
              label={names.exercise(key)}
              onPress={() => add(key)}
            />
          ))}
        </View>
      </View>

      <Choices
        title={t('routine.work')}
        values={WORK_CHOICES}
        value={work}
        format={(value) => t('routine.seconds', { count: value })}
        onChange={setWork}
      />
      <Choices
        title={t('routine.rest')}
        values={REST_CHOICES}
        value={rest}
        format={(value) => (value ? t('routine.seconds', { count: value }) : t('routine.noRest'))}
        onChange={setRest}
      />
      <Choices
        title={t('routine.rounds')}
        values={ROUND_CHOICES}
        value={rounds}
        format={(value) => `×${value}`}
        onChange={setRounds}
      />
    </SubScreen>
  )
}

function Choices({
  title,
  values,
  value,
  format,
  onChange,
}: {
  title: string
  values: readonly number[]
  value: number
  format: (value: number) => string
  onChange: (value: number) => void
}) {
  return (
    <View className="gap-2">
      <Text variant="label">{title}</Text>
      <View className="flex-row flex-wrap gap-2">
        {values.map((option) => (
          <Chip
            key={option}
            label={format(option)}
            selected={option === value}
            onPress={() => onChange(option)}
          />
        ))}
      </View>
    </View>
  )
}

function SmallButton({
  icon,
  label,
  onPress,
}: {
  icon: typeof X
  label: string
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      className="size-8 items-center justify-center rounded-full bg-muted active:scale-90"
    >
      <Icon as={icon} size={16} color="foreground" />
    </Pressable>
  )
}
