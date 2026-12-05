import { registerRootComponent } from 'expo';

import App from './App';
import { debugApiUrl } from './src/utils/debugApi';

// Log da URL da API em development
if (__DEV__) {
  debugApiUrl();
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
