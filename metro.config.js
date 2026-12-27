// The phone builds use Expo's defaults. The web build is only ever the playable
// demo, so there every module that needs a phone or the backend is swapped for
// its stand-in from demo/.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const demo = (file) => path.join(__dirname, 'demo', file);

const MODULES = {
  'expo-router/entry': demo('entry.tsx'),
  'expo-file-system': demo('files.ts'),
  'expo-location': demo('phone.ts'),
  'expo-task-manager': demo('phone.ts'),
  'expo-notifications': demo('phone.ts'),
  '@react-native-async-storage/async-storage': demo('storage.ts'),
  '@shopify/react-native-skia': demo('skia.tsx'),
};
// Matched after resolving, because these are imported by relative path.
const FILES = [
  [/^.*\/src\/lib\/supabase\.ts$/, demo('supabase.ts')],
  [/^.*\/expo-linking\/build\/(ExpoLinking|RNLinking)\.web\.js$/, demo('linking.ts')],
  // React Native Web's Alert does nothing.
  [/^.*\/react-native-web\/dist\/(cjs\/)?exports\/Alert\/index\.js$/, demo('alert.tsx')],
  // The phone's router: the browser one rewrites the page's address, which breaks a
  // demo served from a folder or a sandboxed page.
  [/(expo-router\/build\/(fork\/useLinking|global-state\/browserHistory(Adapter)?))\.js$/, '$1.native.js'],
];

config.resolver.resolveRequest = (context, name, platform) => {
  if (platform !== 'web') return context.resolveRequest(context, name, platform);
  if (MODULES[name]) return { type: 'sourceFile', filePath: MODULES[name] };
  const found = context.resolveRequest(context, name, platform);
  const file = found.filePath?.replaceAll('\\', '/');
  const swap = file && FILES.find(([from]) => from.test(file));
  return swap ? { type: 'sourceFile', filePath: path.resolve(file.replace(...swap)) } : found;
};

module.exports = config;
