import '../global.css'

import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { useTheme } from '@/features/shell/data-access/use-theme'

const BONE = '#f4f1ea'
const INK = '#111111'
const RED = '#d62828'
const FAINT = '#6b675e'

export default function Layout() {
  return (
    <AppProviders>
      <AppTabs />
    </AppProviders>
  )
}

function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: BONE },
        tabBarActiveTintColor: RED,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: FAINT,
        tabBarStyle: {
          backgroundColor: BONE,
          borderTopColor: '#d8d2c2',
        },
      }}
    >
      <Tabs.Screen
        name="(desk)"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'newspaper' : 'newspaper-outline'} size={size} />
          ),
          title: 'Desk',
        }}
      />
      <Tabs.Screen
        name="(wallet)"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'wallet' : 'wallet-outline'} size={size} />
          ),
          title: 'Wallet',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'information-circle' : 'information-circle-outline'} size={size} />
          ),
          title: 'About',
        }}
      />
    </Tabs>
  )
}
