import { Stack } from 'expo-router/stack'

import { useTheme } from '@/features/shell/data-access/use-theme'

export default function DeskLayout() {
  const { navigationHeaderOptions } = useTheme()

  return (
    <Stack
      screenOptions={{
        gestureEnabled: true,
        ...navigationHeaderOptions,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false, title: 'Desk' }} />
      <Stack.Screen name="asset/[slug]" options={{ title: 'Asset' }} />
    </Stack>
  )
}
