import { Stack } from 'expo-router';
import { FarmProvider } from '@/features/farm';

// The tabs are one screen of this stack. Profile, plant details and the season picker are pushed over
// the whole tab layout, so the floating tab bar slides away with the screen below on swipe-back.
export default function TabLayout() {
  return (
    <FarmProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(main)" />
        <Stack.Screen name="profile" />
        <Stack.Screen
          name="plant/[slug]/select-template"
          options={{
            headerShown: true,
            title: 'Choose a Season',
            // Plant details has no title, so the default back label would be its route name.
            headerBackButtonDisplayMode: 'minimal',
          }}
        />
      </Stack>
    </FarmProvider>
  );
}
