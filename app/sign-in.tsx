// Age gate, then passwordless login (ADR-0001).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import logo from '../brand/logo';
import { enabledProviders, sendCode, signInWith, verifyCode, type Provider } from '../src/lib/auth';
import { isThirteen } from '../src/lib/geo';
import { message } from '../src/lib/useLoad';
import { PixelArt } from '../src/pixel/PixelArt';
import { Button, ErrorNote, Input, Loading, Screen, Txt } from '../src/ui';
import { space } from '../src/ui/theme';

const AGE_KEY = 'age-gate'; // 'ok' or 'under' — the birth date itself is never kept

export default function SignIn() {
  const [age, setAge] = useState<string | null>();
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(AGE_KEY).then(setAge, () => setAge(null));
    enabledProviders().then(setProviders);
  }, []);

  const run = async (name: string, job: () => Promise<void>) => {
    setBusy(name);
    setError(null);
    try {
      await job();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(null);
    }
  };

  const checkAge = () => {
    const m = Number(month);
    const y = Number(year);
    const now = new Date().getFullYear();
    if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y) || y < now - 120 || y > now) {
      return setError('Enter your birth month (1-12) and four-digit year.');
    }
    setError(null);
    const answer = isThirteen(y, m) ? 'ok' : 'under';
    AsyncStorage.setItem(AGE_KEY, answer);
    setAge(answer);
  };

  if (age === undefined) return <Loading />;

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.hero}>
        <PixelArt layers={[{ rows: logo.ROWS }]} palette={logo.PALETTE} width={logo.SIZE} height={logo.SIZE} size={160} label="Jerry Après logo" />
        <Txt kind="title">Jerry Après</Txt>
        <Txt kind="muted">Earn your après.</Txt>
      </View>

      {age === 'under' ? (
        <Txt style={styles.centered}>Sorry, Jerry Après is for riders 13 and up.</Txt>
      ) : age === null ? (
        <>
          <Txt kind="heading">When were you born?</Txt>
          <Input label="Month (1-12)" value={month} onChangeText={setMonth} keyboardType="number-pad" maxLength={2} />
          <Input label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} />
          <ErrorNote error={error} />
          <Button label="Continue" onPress={checkAge} disabled={!month || !year} />
        </>
      ) : (
        <>
          <Input label="Email" value={email} onChangeText={(t) => { setEmail(t); setSent(false); }} keyboardType="email-address"
            autoCapitalize="none" autoComplete="email" textContentType="emailAddress" autoCorrect={false} />
          {sent ? (
            <>
              <Txt kind="muted">We emailed you a 6-digit code. Enter it here, or tap the link in the email.</Txt>
              <Input label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code"
                textContentType="oneTimeCode" maxLength={6} />
              <Button label="Log in" busy={busy === 'verify'} disabled={code.length < 6}
                onPress={() => run('verify', () => verifyCode(email.trim(), code))} />
            </>
          ) : null}
          <Button label={sent ? 'Send again' : 'Email me a code'} kind={sent ? 'quiet' : 'primary'} busy={busy === 'send'}
            disabled={!/^\S+@\S+\.\S+$/.test(email.trim())}
            onPress={() => run('send', async () => { await sendCode(email.trim()); setSent(true); })} />
          {providers.map((p) => (
            <Button key={p} label={p === 'google' ? 'Sign in with Google' : 'Sign in with Apple'} kind="secondary"
              busy={busy === p} onPress={() => run(p, () => signInWith(p))} />
          ))}
          <ErrorNote error={error} />
        </>
      )}
      <Link href="/privacy" style={styles.link}>Privacy policy</Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space(2), marginTop: space(6) },
  centered: { textAlign: 'center' },
  link: { color: '#c9c3d9', textAlign: 'center', padding: space(3), textDecorationLine: 'underline' },
});
