import React, { ReactNode } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export function TopSafeArea({ children, modal = false }: { children: ReactNode; modal?: boolean }) {
  if (Platform.OS === 'ios') {
    return <>{children}</>;
  }

  const content = (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#fff' }}>
      {children}
    </SafeAreaView>
  );

  return modal ? <SafeAreaProvider>{content}</SafeAreaProvider> : content;
}
