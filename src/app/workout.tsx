import * as Haptics from 'expo-haptics'
import { useKeepAwake } from 'expo-keep-awake'
import { router, useLocalSearchParams } from 'expo-router'
import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react-native'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppState, BackHandler, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { dialog, toast } from '@/components/feedback'
import { Confetti, CountUp } from '@/components/motion'
import { Button, Icon, Text } from '@/components/ui'
import {
  buildPlan,
  exerciseKind,
  findRoutine,
  hasSides,
  hush,
  MoveBuddy,
  newBadges,
  type Pose,
  ProgressRing,
  say,
  type Session,
  type Step,
  streak,
  useNames,
  useWorkoutStore,
} from '@/features/workout'
import { maybeShowInterstitial } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { playEffect } from '@/lib/sound'
import { useThemeColors } from '@/lib/theme'

/** Moving time below which a stopped workout is not worth saving */
const MIN_SAVE_SECONDS = 60

export default function WorkoutScreen() {
  useKeepAwake()
  const { t } = useTranslation()
  const names = useNames()
  const insets = useSafeAreaInsets()
  const { colors } = useThemeColors()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const custom = useWorkoutStore((state) => state.custom)
  const quiet = useWorkoutStore((state) => state.quiet)
  const voice = useWorkoutStore((state) => state.voice)
  const routine = findRoutine(id, custom)
  // The plan is fixed when the workout opens, so changing settings mid-way cannot reshuffle it
  const [steps] = useState(() => (routine ? buildPlan(routine, quiet) : []))
  const [index, setIndex] = useState(0)
  const [left, setLeft] = useState(steps[0]?.seconds ?? 0)
  const [paused, setPaused] = useState(false)
  const [done, setDone] = useState<Session | null>(null)
  const endsAt = useRef(0)
  const pausedLeft = useRef(0)
  const lastWhole = useRef(-1)
  const indexRef = useRef(0)
  const pausedRef = useRef(false)
  /** Seconds really spent on moves and rests, so skipped steps do not count */
  const moved = useRef(0)
  /** Moves held for at least half their time */
  const movesDone = useRef(0)

  const step = steps[index]
  const moves = useMemo(() => steps.filter((item) => item.type === 'work'), [steps])
  const moveNumber = steps.slice(0, index + 1).filter((item) => item.type === 'work').length

  const speak = useCallback((text: string) => {
    if (useWorkoutStore.getState().voice) void say(text)
  }, [])

  const announce = useCallback(
    (next: Step) => {
      if (next.type === 'ready')
        speak(t('player.sayReady', { name: names.exercise(next.exercise) }))
      else if (next.type === 'rest') speak(t('player.sayRest', { name: names.exercise(next.next) }))
      else {
        playEffect('timer')
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        speak(names.exercise(next.exercise))
      }
    },
    [names, speak, t],
  )

  const finish = useCallback(
    (seconds: number, movesDone: number) => {
      if (!routine) return
      hush()
      const session = useWorkoutStore.getState().logSession({
        routine: routine.id,
        name: names.routine(routine),
        emoji: routine.emoji,
        seconds: Math.round(seconds),
        moves: movesDone,
      })
      analytics.track({
        name: 'workout_done',
        routine: routine.name ? 'custom' : routine.id,
        minutes: Math.round(seconds / 60),
      })
      playEffect('win')
      speak(t('player.sayDone'))
      setDone(session)
    },
    [names, routine, speak, t],
  )

  /** Time spent on the current step so far, and whether it counts as a move done */
  const partial = useCallback(() => {
    const current = steps[indexRef.current]
    if (!current || current.type === 'ready') return { seconds: 0, move: false }
    const remaining = pausedRef.current ? pausedLeft.current : endsAt.current - Date.now()
    const seconds = Math.min(current.seconds, Math.max(0, current.seconds - remaining / 1000))
    return { seconds, move: current.type === 'work' && seconds >= current.seconds / 2 }
  }, [steps])

  const go = useCallback(
    (next: number) => {
      const current = partial()
      moved.current += current.seconds
      if (current.move) movesDone.current += 1
      const target = steps[next]
      if (!target) {
        if (moved.current < MIN_SAVE_SECONDS) {
          hush()
          toast.info(t('player.tooShort'))
          router.back()
          return
        }
        finish(moved.current, movesDone.current)
        return
      }
      indexRef.current = next
      setIndex(next)
      setLeft(target.seconds)
      lastWhole.current = target.seconds
      endsAt.current = Date.now() + target.seconds * 1000
      pausedLeft.current = target.seconds * 1000
      announce(target)
    },
    [announce, finish, partial, steps, t],
  )

  useEffect(() => {
    const first = steps[0]
    if (first) {
      endsAt.current = Date.now() + first.seconds * 1000
      lastWhole.current = first.seconds
      announce(first)
    }
    return hush
    // Start once, when the screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (paused || done || !step) return
    const timer = setInterval(() => {
      const remaining = endsAt.current - Date.now()
      if (remaining <= 0) {
        go(index + 1)
        return
      }
      const whole = Math.ceil(remaining / 1000)
      setLeft(remaining / 1000)
      if (whole === lastWhole.current) return
      lastWhole.current = whole
      if (whole <= 3) {
        playEffect('tap')
        void Haptics.selectionAsync()
      }
      if (step.type === 'work' && hasSides(step.exercise) && whole === Math.floor(step.seconds / 2))
        speak(t('player.saySwitch'))
    }, 100)
    return () => clearInterval(timer)
  }, [done, go, index, paused, speak, step, t])

  const togglePause = () => {
    void Haptics.selectionAsync()
    if (paused) {
      endsAt.current = Date.now() + pausedLeft.current
      pausedRef.current = false
      setPaused(false)
      return
    }
    pausedLeft.current = Math.max(0, endsAt.current - Date.now())
    pausedRef.current = true
    hush()
    setPaused(true)
  }

  /** Resumes after a dialog that paused the timer */
  const togglePauseBack = () => {
    endsAt.current = Date.now() + pausedLeft.current
    pausedRef.current = false
    setPaused(false)
  }

  const jump = (next: number) => {
    void Haptics.selectionAsync()
    if (next < 0) return
    pausedRef.current = false
    setPaused(false)
    go(next)
  }

  const close = async () => {
    if (done || !routine) {
      router.back()
      if (done) maybeShowInterstitial()
      return
    }
    const wasPaused = paused
    if (!wasPaused) togglePause()
    const current = partial()
    const total = moved.current + current.seconds
    if (total < MIN_SAVE_SECONDS) {
      const leave = await dialog.confirm({
        title: t('player.quitTitle'),
        message: t('player.quitHint'),
        confirmLabel: t('player.quit'),
        destructive: true,
      })
      if (leave) router.back()
      else if (!wasPaused) togglePauseBack()
      return
    }
    const save = await dialog.confirm({
      title: t('player.saveTitle'),
      message: t('player.saveHint', { minutes: Math.max(1, Math.round(total / 60)) }),
      confirmLabel: t('player.save'),
      cancelLabel: t('player.discard'),
    })
    if (save) finish(total, movesDone.current + (current.move ? 1 : 0))
    else router.back()
  }

  // Android's back button goes through the same stop-and-save question as the close button
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      void closeRef.current()
      return true
    })
    return () => subscription.remove()
  }, [])

  // A call or a switch to another app pauses the workout instead of letting it run on unseen
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' || pausedRef.current) return
      pausedLeft.current = Math.max(0, endsAt.current - Date.now())
      pausedRef.current = true
      hush()
      setPaused(true)
    })
    return () => subscription.remove()
  }, [])

  if (!routine || !step) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-background p-6">
        <Text variant="h3">{t('player.missing')}</Text>
        <Button label={t('common.back')} onPress={() => router.back()} />
      </View>
    )
  }

  if (done) return <DoneView session={done} onClose={() => void close()} />

  const pose: Pose = paused
    ? 'paused'
    : step.type === 'work'
      ? exerciseKind(step.exercise)
      : step.type === 'rest'
        ? 'rest'
        : 'idle'
  const shown = step.type === 'rest' ? step.next : step.exercise
  const upcoming = steps.slice(index + 1).find((item) => item.type === 'work')
  const heading =
    step.type === 'ready'
      ? t('player.getReady')
      : step.type === 'rest'
        ? t('player.rest')
        : routine.rounds > 1
          ? t('player.round', { round: step.round + 1, rounds: routine.rounds })
          : t('player.move', { number: moveNumber, count: moves.length })

  return (
    <View
      className={step.type === 'work' ? 'flex-1 bg-background' : 'flex-1 bg-secondary'}
      style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}
    >
      <View className="flex-row items-center gap-3 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('player.quit')}
          onPress={() => void close()}
          hitSlop={8}
          className="size-11 items-center justify-center rounded-full bg-muted active:scale-90"
        >
          <Icon as={X} size={22} color="foreground" />
        </Pressable>
        <View className="h-2 flex-1 flex-row gap-1">
          {moves.map((item, position) => (
            <View
              key={position}
              className={
                position < moveNumber
                  ? 'flex-1 rounded-full bg-primary'
                  : 'flex-1 rounded-full bg-muted'
              }
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: voice }}
          accessibilityLabel={t('player.voice')}
          onPress={() => useWorkoutStore.getState().setVoice(!voice)}
          hitSlop={8}
          className="size-11 items-center justify-center rounded-full bg-muted active:scale-90"
        >
          <Icon as={voice ? Volume2 : VolumeX} size={22} color="foreground" />
        </Pressable>
      </View>

      <View className="flex-1 items-center justify-center gap-3 px-6">
        <Text variant="label" tone="primary" className="uppercase tracking-widest">
          {heading}
        </Text>
        <Text variant="h1" className="text-center" numberOfLines={2}>
          {step.type === 'rest'
            ? t('player.next', { name: names.exercise(shown) })
            : names.exercise(shown)}
        </Text>
        <ProgressRing
          progress={1 - left / step.seconds}
          size={250}
          color={colors.primary}
          track={step.type === 'work' ? colors.muted : colors.background}
        >
          <MoveBuddy pose={pose} size={120} />
          <Text variant="h1" className="text-5xl" testID="seconds-left">
            {Math.ceil(left)}
          </Text>
        </ProgressRing>
        <Text tone="muted" className="text-center">
          {names.how(shown)}
        </Text>
        {step.type === 'work' && hasSides(step.exercise) && (
          <Text variant="caption" tone="primary">
            {t('player.sides')}
          </Text>
        )}
        {step.type === 'work' && upcoming && (
          <Text variant="caption" tone="muted">
            {t('player.next', { name: names.exercise(upcoming.exercise) })}
          </Text>
        )}
      </View>

      <View className="flex-row items-center justify-center gap-8">
        <RoundButton label={t('player.previous')} icon={SkipBack} onPress={() => jump(index - 1)} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={paused ? t('player.resume') : t('player.pause')}
          onPress={togglePause}
          testID="pause"
          className="size-20 items-center justify-center rounded-full bg-primary shadow-lg active:scale-95"
        >
          <Icon as={paused ? Play : Pause} size={34} color="primary-foreground" />
        </Pressable>
        <RoundButton
          label={t('player.skip')}
          icon={SkipForward}
          onPress={() => jump(index + 1)}
          testID="skip"
        />
      </View>
    </View>
  )
}

function RoundButton({
  label,
  icon,
  onPress,
  testID,
}: {
  label: string
  icon: typeof Play
  onPress: () => void
  testID?: string
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      hitSlop={8}
      className="size-14 items-center justify-center rounded-full bg-muted active:scale-90"
    >
      <Icon as={icon} size={24} color="foreground" />
    </Pressable>
  )
}

function DoneView({ session, onClose }: { session: Session; onClose: () => void }) {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const sessions = useWorkoutStore((state) => state.sessions)
  const days = streak(sessions)
  const [unlocked] = useState(() =>
    newBadges({ sessions, ownRoutines: useWorkoutStore.getState().custom.length }, session),
  )
  useEffect(() => {
    if (!unlocked.length) return
    const timer = setTimeout(() => {
      playEffect('badge')
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    }, 1200)
    return () => clearTimeout(timer)
  }, [unlocked])
  return (
    <View
      className="flex-1 items-center justify-center gap-5 bg-background px-6"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}
    >
      <Confetti burstKey={session.id} emojis={['💪', '✨', '🎉', '💚', '⭐']} />
      <MoveBuddy pose="cheer" size={160} />
      <Text variant="h1" className="text-center">
        {t('player.doneTitle')}
      </Text>
      <Text tone="muted" className="text-center">
        {session.emoji} {session.name}
      </Text>
      <View className="w-full flex-row gap-3">
        <Tile value={Math.max(1, Math.round(session.seconds / 60))} label={t('player.minutes')} />
        <Tile value={session.moves} label={t('player.moves')} />
        <Tile value={days} label={t('player.streak')} />
      </View>
      {unlocked.map((badge) => (
        <View
          key={badge.id}
          className="w-full flex-row items-center gap-3 rounded-2xl border-2 border-primary bg-card p-3"
          testID={`badge-${badge.id}`}
        >
          <Text className="text-3xl">{badge.emoji}</Text>
          <View className="flex-1">
            <Text variant="caption" tone="primary" className="uppercase">
              {t('badges.unlocked')}
            </Text>
            <Text variant="label">{t(`badges.${badge.id}.name`)}</Text>
          </View>
        </View>
      ))}
      <Text variant="caption" tone="muted" className="text-center">
        {t('player.doneHint')}
      </Text>
      <Button label={t('player.finish')} onPress={onClose} className="w-full" testID="finish" />
    </View>
  )
}

function Tile({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1 items-center gap-1 rounded-2xl bg-secondary p-4">
      <CountUp value={value} className="font-nunito-black text-3xl text-secondary-foreground" />
      <Text variant="caption" tone="muted" className="text-center">
        {label}
      </Text>
    </View>
  )
}
