import { Stack } from 'expo-router';

export default function HomeLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="plant/[slug]/index" options={{ headerShown: false }} />
      <Stack.Screen name="plant/[slug]/select-template" options={{ title: 'Choose a Season' }} />
    </Stack>
  );
}
