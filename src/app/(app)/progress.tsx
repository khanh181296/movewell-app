import { X } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'

import { dialog } from '@/components/feedback'
import { CountUp } from '@/components/motion'
import { Chip, Icon, Screen, SegmentedControl, Text } from '@/components/ui'
import {
  BADGES,
  dailyMinutes,
  earnedBadges,
  favourites,
  streak,
  totals,
  useWorkoutStore,
} from '@/features/workout'
import { useToday } from '@/lib/utils'

type Range = '7' | '30'

const GOALS = [1, 2, 3, 4, 5, 6, 7] as const

/** Bars shown in the minutes chart */
const CHART_DAYS = 14

export default function ProgressScreen() {
  const { t, i18n } = useTranslation()
  useToday()
  const sessions = useWorkoutStore((state) => state.sessions)
  const goal = useWorkoutStore((state) => state.weeklyGoal)
  const ownRoutines = useWorkoutStore((state) => state.custom.length)
  const [range, setRange] = useState<Range>('7')
  const now = new Date()
  const sum = totals(sessions, Number(range), now)
  const chart = dailyMinutes(sessions, CHART_DAYS, now)
  const peak = Math.max(10, ...chart.map((day) => day.minutes))
  const days = streak(sessions, now)
  const top = favourites(sessions)
  const earned = earnedBadges({ sessions, ownRoutines })
  const recent = [...sessions].reverse().slice(0, 20)
  const dayLabel = new Intl.DateTimeFormat(i18n.language, { day: 'numeric' })
  const when = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  const remove = async (id: string) => {
    const confirmed = await dialog.confirm({
      title: t('progress.removeConfirm'),
      confirmLabel: t('common.delete'),
      destructive: true,
    })
    if (confirmed) useWorkoutStore.getState().removeSession(id)
  }

  return (
    <Screen scroll contentClassName="gap-5 pb-8">
      <Text variant="h1">{t('progress.title')}</Text>

      <View className="flex-row items-center gap-4 rounded-3xl bg-primary p-5">
        <Text className="text-5xl">🔥</Text>
        <View className="flex-1">
          <CountUp value={days} className="font-nunito-black text-4xl text-primary-foreground" />
          <Text tone="inverse">{t('progress.streak', { count: days })}</Text>
        </View>
      </View>

      <View className="gap-2">
        <Text variant="h3">{t('progress.goal')}</Text>
        <Text variant="caption" tone="muted">
          {t('progress.goalHint')}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {GOALS.map((value) => (
            <Chip
              key={value}
              label={t('progress.goalDays', { count: value })}
              selected={value === goal}
              onPress={() => useWorkoutStore.getState().setWeeklyGoal(value)}
            />
          ))}
        </View>
      </View>

      <SegmentedControl<Range>
        options={[
          { value: '7', label: t('progress.last7') },
          { value: '30', label: t('progress.last30') },
        ]}
        value={range}
        onChange={setRange}
      />
      <View className="flex-row flex-wrap gap-3">
        <Tile emoji="🏅" value={sum.workouts} label={t('progress.workouts')} />
        <Tile emoji="⏱️" value={sum.minutes} label={t('progress.minutes')} />
        <Tile emoji="📅" value={sum.days} label={t('progress.days')} />
        <Tile emoji="🤸" value={sum.moves} label={t('progress.moves')} />
      </View>

      <View className="gap-3 rounded-3xl border border-border bg-card p-4">
        <Text variant="h3">{t('progress.chart')}</Text>
        <View className="h-32 flex-row items-end gap-1">
          {chart.map((day) => (
            <View key={day.key} className="flex-1 items-center justify-end gap-1">
              <View
                className={
                  day.minutes ? 'w-full rounded-t-md bg-primary' : 'w-full rounded-t-md bg-muted'
                }
                style={{ height: Math.max(4, (day.minutes / peak) * 104) }}
              />
              <Text variant="caption" tone="muted" className="text-[10px]">
                {dayLabel.format(day.date)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text variant="h3">{t('badges.title')}</Text>
          <Text variant="label" tone="primary">
            {t('badges.count', { count: earned.size, total: BADGES.length })}
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-2">
          {BADGES.map((badge) => {
            const has = earned.has(badge.id)
            return (
              <View
                key={badge.id}
                accessible
                accessibilityLabel={`${t(`badges.${badge.id}.name`)}. ${t(`badges.${badge.id}.hint`)}`}
                className={
                  has
                    ? 'w-[31%] items-center gap-1 rounded-2xl bg-secondary p-3'
                    : 'w-[31%] items-center gap-1 rounded-2xl border border-dashed border-border p-3'
                }
              >
                <Text className={has ? 'text-3xl' : 'text-3xl opacity-25'}>{badge.emoji}</Text>
                <Text variant="caption" className="text-center" numberOfLines={2}>
                  {t(`badges.${badge.id}.name`)}
                </Text>
                <Text
                  variant="caption"
                  tone="muted"
                  className="text-center text-[10px]"
                  numberOfLines={2}
                >
                  {t(`badges.${badge.id}.hint`)}
                </Text>
              </View>
            )
          })}
        </View>
      </View>

      {top.length > 0 && (
        <View className="gap-2">
          <Text variant="h3">{t('progress.favourites')}</Text>
          {top.map(({ session, count }) => (
            <View
              key={session.routine}
              className="flex-row items-center gap-3 rounded-2xl bg-secondary p-3"
            >
              <Text className="text-2xl">{session.emoji}</Text>
              <Text variant="label" className="flex-1 text-secondary-foreground" numberOfLines={1}>
                {session.name}
              </Text>
              <Text variant="label" tone="primary">
                {t('progress.times', { count })}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View className="gap-2">
        <Text variant="h3">{t('progress.history')}</Text>
        {recent.length ? (
          recent.map((session) => (
            <View
              key={session.id}
              className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3"
            >
              <Text className="text-2xl">{session.emoji}</Text>
              <View className="flex-1">
                <Text variant="label" numberOfLines={1}>
                  {session.name}
                </Text>
                <Text variant="caption" tone="muted">
                  {when.format(session.at)} ·{' '}
                  {t('common.minutes', { count: Math.max(1, Math.round(session.seconds / 60)) })}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('progress.remove')}
                onPress={() => void remove(session.id)}
                hitSlop={6}
                className="size-8 items-center justify-center rounded-full bg-muted active:scale-90"
              >
                <Icon as={X} size={16} color="muted-foreground" />
              </Pressable>
            </View>
          ))
        ) : (
          <View className="items-center gap-2 rounded-3xl border border-dashed border-border p-8">
            <Text className="text-5xl">🏁</Text>
            <Text tone="muted" className="text-center">
              {t('progress.empty')}
            </Text>
          </View>
        )}
      </View>
    </Screen>
  )
}

function Tile({ emoji, value, label }: { emoji: string; value: number; label: string }) {
  return (
    <View className="min-w-[45%] flex-1 gap-1 rounded-2xl bg-secondary p-4">
      <Text className="text-xl">{emoji}</Text>
      <CountUp value={value} className="font-nunito-black text-2xl text-secondary-foreground" />
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </View>
  )
}
