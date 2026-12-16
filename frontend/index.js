import { registerRootComponent } from 'expo';
import { NativeModules, Platform } from 'react-native';
import App from './src/App';

// Inject global web styles so html, body and #root immediately have full viewport height
// and zero-delay dark theme canvas for splash and seamless page transitions
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  try {
    const style = document.createElement('style');
    style.id = 'seedha-global-canvas';
    style.textContent = `
      html, body, #root {
        height: 100% !important;
        min-height: 100vh !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background-color: #0A0A14 !important;
        overflow-x: hidden;
      }
    `;
    document.head.appendChild(style);
  } catch {}
}

// Register background message handler for Firebase Cloud Messaging (only when native RNFBAppModule is present)
if (Platform.OS !== 'web' && NativeModules?.RNFBAppModule) {
  try {
    const messaging = require('@react-native-firebase/messaging').default;
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log(
        '[FCM Background Handler] Message handled in background/quit state:',
        remoteMessage?.notification?.title || remoteMessage?.data,
      );
    });
  } catch (err) {
    // Gracefully ignore when running in non-native or web context
  }
}

registerRootComponent(App);
