import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { Platform } from 'react-native';

const ITERATIONS = 210_000;
const credentialKey = (userId: string): string => `fitness.credential.${userId}`;

type Credential = {
  email: string;
  salt: string;
  verifier: string;
};

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const fromHex = (value: string): Uint8Array =>
  new Uint8Array(value.match(/.{2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? []);

const readCredential = async (userId: string): Promise<Credential | null> => {
  const key = credentialKey(userId);
  const raw =
    Platform.OS === 'web'
      ? await AsyncStorage.getItem(key)
      : await SecureStore.getItemAsync(key);
  if (!raw) return null;
  const parsed: unknown = JSON.parse(raw);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('email' in parsed) ||
    !('salt' in parsed) ||
    !('verifier' in parsed) ||
    typeof parsed.email !== 'string' ||
    typeof parsed.salt !== 'string' ||
    typeof parsed.verifier !== 'string'
  ) {
    throw new Error('The saved sign-in credential is invalid. Please reset the account.');
  }
  return parsed as Credential;
};

const saveCredential = async (userId: string, credential: Credential): Promise<void> => {
  const key = credentialKey(userId);
  const value = JSON.stringify(credential);
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
};

const deriveVerifier = async (password: string, salt: Uint8Array): Promise<string> =>
  toHex(
    await pbkdf2Async(sha256, password, salt, {
      c: ITERATIONS,
      dkLen: 32,
    }),
  );

export const createLocalCredential = async (
  userId: string,
  email: string,
  password: string,
): Promise<void> => {
  const salt = await Crypto.getRandomBytesAsync(16);
  const verifier = await deriveVerifier(password, salt);
  await saveCredential(userId, { email, salt: toHex(salt), verifier });
};

export const verifyLocalCredential = async (
  userId: string,
  password: string,
): Promise<boolean> => {
  const credential = await readCredential(userId);
  if (!credential) return false;
  const computed = await deriveVerifier(password, fromHex(credential.salt));
  if (computed.length !== credential.verifier.length) return false;
  let difference = 0;
  for (let index = 0; index < computed.length; index += 1) {
    difference |= computed.charCodeAt(index) ^ credential.verifier.charCodeAt(index);
  }
  return difference === 0;
};

export const clearLocalCredential = async (userId: string): Promise<void> => {
  const key = credentialKey(userId);
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
};
