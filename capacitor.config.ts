import type { CapacitorConfig } from '@capacitor/cli';

const serverUrl = process.env.CAPACITOR_SERVER_URL || 'http://localhost:3000';

const config: CapacitorConfig = {
  appId: 'com.chessverse.app',
  appName: 'ChessVerse',
  webDir: 'public',
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith('http://'),
  },
  android: {
    backgroundColor: '#070B0A',
  },
  ios: {
    backgroundColor: '#070B0A',
    contentInset: 'automatic',
  },
};

export default config;
