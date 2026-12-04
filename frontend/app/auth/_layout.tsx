import { Stack } from 'expo-router';
import { TopSafeArea } from '../../src/components/common/TopSafeArea';

export default function AuthLayout() {
  return (
    <TopSafeArea>
    <Stack>
      <Stack.Screen
        name="login"
        options={{
          title: 'Login',
          headerShown: false,
        }}
      />
    </Stack>
    </TopSafeArea>
  );
}
