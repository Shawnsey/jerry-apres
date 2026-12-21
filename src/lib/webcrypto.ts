// React Native has no WebCrypto, and without it Supabase sends the PKCE challenge
// in plain text. These are the two calls auth-js makes.
import * as Crypto from 'expo-crypto';

const target = globalThis as { crypto?: unknown };
target.crypto ??= {
  getRandomValues: Crypto.getRandomValues,
  subtle: {
    digest: (_algorithm: 'SHA-256', data: Uint8Array<ArrayBuffer>) =>
      Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data),
  },
};
