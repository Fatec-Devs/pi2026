import { Stack } from 'expo-router';
import { TopSafeArea } from '../../src/components/common/TopSafeArea';

export default function AuthLayout() {
  return (
    <TopSafeArea>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
      </Stack>
    </TopSafeArea>
  );
}
