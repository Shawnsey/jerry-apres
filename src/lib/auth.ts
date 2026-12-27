// Passwordless sign-in (ADR-0001): email code, Google, Apple.
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import * as WebBrowser from 'expo-web-browser';
import { Alert } from 'react-native';

import { clearPending } from './badges';
import { setDeviceSettings } from './deviceSettings';
import { stopAllLocation } from './location';
import { supabase, SUPABASE_KEY, SUPABASE_URL } from './supabase';

export type Provider = 'google' | 'apple';
const redirectTo = () => Linking.createURL('auth-callback');

export async function sendCode(email: string) {
  const { error } = await supabase.auth.signInWithOtp({ email });
  if (error) throw error;
}

export async function verifyCode(email: string, token: string) {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
}

/** Finishes a provider redirect (PKCE). */
export async function finishFromUrl(url: string) {
  const { queryParams } = Linking.parse(url);
  if (queryParams?.error_description) throw new Error(String(queryParams.error_description));
  const code = queryParams?.code;
  if (typeof code !== 'string') return;
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  // The redirect can arrive twice (browser result and deep link); the second is spent.
  if (error && !(await supabase.auth.getSession()).data.session) throw error;
}

export async function signInWith(provider: Provider) {
  const to = redirectTo();
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: to, skipBrowserRedirect: true } });
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, to);
  if (result.type === 'success') await finishFromUrl(result.url);
}

/** Only offer the providers that are switched on in the Supabase dashboard. */
export async function enabledProviders(): Promise<Provider[]> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
    const { external } = await res.json();
    return (['google', 'apple'] as const).filter((p) => external?.[p]);
  } catch {
    return [];
  }
}

async function forgetDevice() {
  await clearPending();
  await setDeviceSettings({ autoCheckIn: false });
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

export const confirmSignOut = (go: () => void) =>
  Alert.alert('Log out?', "This logs out all your phones. To get back in you'll need signal and a new code by email.", [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: go },
  ]);

/** Gives up waiting, with null, so a weak signal can't hold up logging out. */
const briefly = <T,>(job: PromiseLike<T>) => Promise.race([job, new Promise<null>((r) => setTimeout(r, 5000, null))]);

export async function signOut(pushToken: string | null) {
  await briefly(stopAllLocation());
  if (pushToken) await briefly(supabase.from('push_tokens').delete().eq('token', pushToken));
  await forgetDevice();
  const done = await briefly(supabase.auth.signOut());
  // Offline: still forget the session on this phone.
  if (!done || done.error) await supabase.auth.signOut({ scope: 'local' });
}

export async function deleteAccount() {
  await stopAllLocation();
  const { error } = await supabase.rpc('delete_account');
  if (error) throw error;
  await forgetDevice();
  await supabase.auth.signOut({ scope: 'local' });
}
