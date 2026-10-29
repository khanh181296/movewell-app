import { router } from 'expo-router'
import { Plus } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'

import { Icon, Screen, Text } from '@/components/ui'
import {
  MoveBuddy,
  type Routine,
  routineMinutes,
  ROUTINES,
  streak,
  suggestion,
  thisWeek,
  useNames,
  useWorkoutStore,
} from '@/features/workout'
import { useToday } from '@/lib/utils'

const greetingKey = (hour: number) =>
  hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'

export default function TodayScreen() {
  const { t, i18n } = useTranslation()
  const names = useNames()
  useToday()
  const sessions = useWorkoutStore((state) => state.sessions)
  const custom = useWorkoutStore((state) => state.custom)
  const goal = useWorkoutStore((state) => state.weeklyGoal)
  const now = new Date()
  const pick = suggestion(sessions, now)
  const week = thisWeek(sessions, now)
  const doneDays = week.filter((day) => day.done).length
  const days = streak(sessions, now)
  const movedToday = week.find((day) => day.today)?.done ?? false
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' })

  return (
    <Screen scroll contentClassName="gap-5 pb-8">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text variant="label" tone="muted">
            {t(`today.greeting.${greetingKey(now.getHours())}`)}
          </Text>
          <Text variant="h1">{movedToday ? t('today.titleDone') : t('today.title')}</Text>
        </View>
        <View className="flex-row items-center gap-1 rounded-full bg-secondary px-3 py-1.5">
          <Text>🔥</Text>
          <Text variant="label" className="text-secondary-foreground" testID="streak">
            {t('today.streak', { count: days })}
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/plan', params: { id: pick.id } })}
        testID="suggested"
        className="flex-row items-center gap-3 overflow-hidden rounded-3xl bg-primary p-4 active:opacity-90"
      >
        <MoveBuddy pose="idle" size={104} />
        <View className="flex-1 gap-1">
          <Text variant="caption" tone="inverse" className="uppercase opacity-90">
            {t('today.suggested')}
          </Text>
          <Text variant="h2" tone="inverse">
            {pick.emoji} {names.routine(pick)}
          </Text>
          <Text variant="caption" tone="inverse" className="opacity-90">
            {t('today.meta', { minutes: routineMinutes(pick), count: pick.exercises.length })}
          </Text>
          <View className="mt-1 self-start rounded-full bg-white px-4 py-1.5">
            <Text variant="label" className="text-primary">
              {t('today.start')} ▶
            </Text>
          </View>
        </View>
      </Pressable>

      <View className="gap-3 rounded-3xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <Text variant="h3">{t('today.week')}</Text>
          <Text variant="label" tone={doneDays >= goal ? 'primary' : 'muted'}>
            {doneDays >= goal ? t('today.goalMet') : t('today.goal', { done: doneDays, goal })}
          </Text>
        </View>
        <View className="flex-row justify-between">
          {week.map((day) => (
            <View key={day.key} className="items-center gap-1">
              <View
                className={
                  day.done
                    ? 'size-10 items-center justify-center rounded-full bg-primary'
                    : day.today
                      ? 'size-10 items-center justify-center rounded-full border-2 border-primary'
                      : 'size-10 items-center justify-center rounded-full bg-muted'
                }
              >
                <Text variant="label" tone={day.done ? 'inverse' : 'muted'}>
                  {day.done ? '✓' : ''}
                </Text>
              </View>
              <Text variant="caption" tone={day.today ? 'primary' : 'muted'}>
                {weekday.format(day.date)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <Text variant="h3">{t('today.routines')}</Text>
      <View className="gap-2">
        {ROUTINES.map((routine) => (
          <RoutineRow key={routine.id} routine={routine} />
        ))}
      </View>

      <View className="flex-row items-center justify-between">
        <Text variant="h3">{t('today.mine')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/routine')}
          testID="new-routine"
          className="flex-row items-center gap-1 rounded-full bg-secondary px-3 py-1.5 active:opacity-70"
        >
          <Icon as={Plus} size={16} color="secondary-foreground" />
          <Text variant="label" className="text-secondary-foreground">
            {t('today.create')}
          </Text>
        </Pressable>
      </View>
      {custom.length ? (
        <View className="gap-2">
          {custom.map((routine) => (
            <RoutineRow key={routine.id} routine={routine} />
          ))}
        </View>
      ) : (
        <View className="items-center gap-1 rounded-3xl border border-dashed border-border p-6">
          <Text className="text-4xl">🛠️</Text>
          <Text tone="muted" className="text-center">
            {t('today.mineEmpty')}
          </Text>
        </View>
      )}

      <Text variant="caption" tone="muted" className="text-center">
        {t('today.safety')}
      </Text>
    </Screen>
  )
}

function RoutineRow({ routine }: { routine: Routine }) {
  const { t } = useTranslation()
  const names = useNames()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/plan', params: { id: routine.id } })}
      testID={`routine-${routine.id}`}
      className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3 active:opacity-70"
    >
      <View className="size-12 items-center justify-center rounded-2xl bg-secondary">
        <Text className="text-2xl">{routine.emoji}</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text variant="label" numberOfLines={1}>
          {names.routine(routine)}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {routine.name
            ? t('today.meta', { minutes: routineMinutes(routine), count: routine.exercises.length })
            : names.desc(routine)}
        </Text>
      </View>
      <View className="items-end gap-1">
        <Text variant="label" tone="primary">
          {t('common.minutes', { count: routineMinutes(routine) })}
        </Text>
        <Text variant="caption" tone="muted">
          {t(`levels.${routine.level}`)}
        </Text>
      </View>
    </Pressable>
  )
}
