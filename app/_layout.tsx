import { createAudioPlayer } from 'expo-audio';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { confirmSignOut, signOut } from '../src/lib/auth';
import { refreshCatalog, useCatalogState } from '../src/lib/catalog';
import { useDeviceSettings } from '../src/lib/deviceSettings';
import { getSharing, refreshGeofences } from '../src/lib/location';
import { SessionProvider, useSession } from '../src/lib/session';
import { configured } from '../src/lib/supabase';
import { Button, ErrorNote, Loading, Screen, Txt } from '../src/ui';
import { BadgePopup } from '../src/ui/BadgePopup';
import { color, font } from '../src/ui/theme';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.ink, card: color.ink, text: color.offWhite, primary: color.yellow } };

function Music() {
  const { musicVolume } = useDeviceSettings();
  const player = useRef<ReturnType<typeof createAudioPlayer> | null>(null);
  const on = musicVolume > 0;

  useEffect(() => {
    if (!on) return;
    const loop = createAudioPlayer(require('../assets/sounds/loop.wav'));
    loop.loop = true;
    loop.play();
    player.current = loop;
    const sub = AppState.addEventListener('change', (s) => (s === 'active' ? loop.play() : loop.pause()));
    return () => {
      sub.remove();
      player.current = null;
      // remove() alone leaves the native player running.
      loop.pause();
      loop.remove();
      loop.release();
    };
  }, [on]);

  useEffect(() => {
    if (player.current) player.current.volume = musicVolume;
  }, [musicVolume]);
  return null;
}

function Navigator() {
  const { signedIn, profile, pushToken, error, reload } = useSession();
  const catalog = useCatalogState();
  const [leaving, setLeaving] = useState(false);
  const onboarded = Boolean(signedIn) && Boolean(profile?.onboarded_at);

  useEffect(() => {
    if (!signedIn) return;
    refreshCatalog();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshCatalog());
    return () => sub.remove();
  }, [signedIn]);

  useEffect(() => {
    if (!onboarded) return;
    const wake = () => {
      refreshGeofences().catch((e) => console.warn('geofences not refreshed', e));
      getSharing().catch(() => {}); // stops an expired share
    };
    wake();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && wake());
    return () => sub.remove();
  }, [onboarded]);

  if (signedIn !== false && (!profile || !catalog.data)) {
    const problem = error ?? (signedIn && catalog.error);
    if (!problem) return <Loading />;
    return (
      <Screen title="No signal?">
        <ErrorNote error={problem} retry={() => { reload(); refreshCatalog(); }} />
        <Button label="Log out" kind="quiet" busy={leaving}
          onPress={() => confirmSignOut(() => { setLeaving(true); signOut(pushToken).finally(() => setLeaving(false)); })} />
      </Screen>
    );
  }

  return (
    <Stack screenOptions={{ headerTitleStyle: { fontFamily: font.pixel }, headerStyle: { backgroundColor: color.ink }, headerTintColor: color.offWhite }}>
      {/* redirectTo matters: without it a signed-out launch lands on privacy. */}
      <Stack.Protected guard={!signedIn} redirectTo="/">
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(signedIn) && !onboarded} redirectTo={signedIn ? '/' : '/sign-in'}>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={onboarded} redirectTo={signedIn ? '/onboarding' : '/sign-in'}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="friend/[id]" options={{ title: 'Rider' }} />
        <Stack.Screen name="packs" options={{ title: 'Gear packs' }} />
        <Stack.Screen name="trade/[id]" options={{ title: 'Trade gear' }} />
      </Stack.Protected>
      <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
      <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ [font.pixel]: require('../brand/fonts/Silkscreen-Bold.ttf') });

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.ink }}>
      <SafeAreaProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="light" />
          {!fontsLoaded && !fontError ? (
            <Loading />
          ) : !configured ? (
            <Screen title="Not set up">
              <Txt>Copy .env.example to .env.local, fill in the Supabase URL and anon key, and restart.</Txt>
            </Screen>
          ) : (
            <SessionProvider>
              <Navigator />
              <BadgePopup />
              <Music />
            </SessionProvider>
          )}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
