import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/navigation';
import { usePalette } from '@/theme';
import { MAX_ACTIVE_CROPS } from '@/features/crops';
import { FarmProvider, useFarm } from '@/features/farm';

export default function TabLayout() {
  return (
    <FarmProvider>
      <TabsNavigator />
    </FarmProvider>
  );
}

function TabsNavigator() {
  const palette = usePalette();
  const { crops } = useFarm();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: palette.panel },
        headerTintColor: palette.text,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerShown: false, // the home screen draws its own title, like the calendar
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={26} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          headerShown: false, // the nested stack in calendar/ draws its own header
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'calendar' : 'calendar-outline'}
              size={26}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="plants"
        options={{
          title: 'Plants',
          headerShown: false, // the nested stack in plants/ draws its own header
          tabBarBadge: crops.length > 0 ? `${crops.length}/${MAX_ACTIVE_CROPS}` : undefined,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'leaf' : 'leaf-outline'} size={26} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerShown: false, // the profile screen draws its own title, like the calendar
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={28}
              color={color as string}
            />
          ),
        }}
      />
      {/* Opened from the cog on the home screen. The tab bar has no button for it. */}
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          headerShown: false, // the settings screen draws its own title, like the calendar
        }}
      />
    </Tabs>
  );
}
