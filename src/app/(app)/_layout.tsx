import { Redirect, Tabs } from 'expo-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { BRAND } from '@/brand'
import { FunTabBar } from '@/components/navigation/fun-tab-bar'
import { appReminders, useAppStore } from '@/features/app'
import { useWorkoutStore } from '@/features/workout'
import { scheduleReminders } from '@/lib/reminders'

/** Drops today's nudge once a workout is logged */
function useReminderSync() {
  useEffect(
    () =>
      useWorkoutStore.subscribe((state, previous) => {
        if (state.sessions === previous.sessions || !useAppStore.getState().remindersEnabled) return
        void scheduleReminders(appReminders())
      }),
    [],
  )
}

export default function AppLayout() {
  const { t } = useTranslation()
  const onboarded = useAppStore((state) => state.onboarded)
  useReminderSync()

  if (!onboarded) return <Redirect href="/welcome" />

  return (
    <Tabs
      tabBar={(props) => <FunTabBar {...props} emoji={BRAND.tabEmoji} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.home'), tabBarButtonTestID: 'tab-home' }}
      />
      <Tabs.Screen name="progress" options={{ title: t('tabs.progress') }} />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
    </Tabs>
  )
}
