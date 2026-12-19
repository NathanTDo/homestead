import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/navigation';
import { usePalette } from '@/theme';
import { MAX_ACTIVE_CROPS } from '@/features/crops';
import { useFarm } from '@/features/farm';

export default function TabsNavigator() {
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
        name="(home)"
        options={{
          title: 'Home',
          headerShown: false, // the nested stack in (home)/ draws its own header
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
          popToTopOnBlur: true, // leaving the tab from the catalog must not reopen it on the catalog
          tabBarBadge: crops.length > 0 ? `${crops.length}/${MAX_ACTIVE_CROPS}` : undefined,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'leaf' : 'leaf-outline'} size={26} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="catalog"
        options={{
          title: 'Catalog',
          headerShown: false, // the catalog screen draws its own search row
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'search' : 'search-outline'}
              size={26}
              color={color as string}
            />
          ),
        }}
      />
      {/* Settings opens from the cog on the home screen. The tab bar has no button for it or for the profile. */}
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          headerShown: false, // the settings screen draws its own title, like the calendar
        }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Profile', headerShown: false }} />
    </Tabs>
  );
}
