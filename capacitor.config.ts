import type { CapacitorConfig } from '@capacitor/cli';

// iOS app wrapper. The app ships the built web files (works offline); progress
// syncs through the family link like the website.
const config: CapacitorConfig = {
  appId: 'com.bumblebeespaces.mathquest',
  appName: 'MathQuest',
  webDir: 'dist',
  backgroundColor: '#0b1026',
  ios: { contentInset: 'never', backgroundColor: '#0b1026' },
};

export default config;
