import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import type { Preferences } from "./onboarding";
import { serviceRequest } from "./service-request";

const auth = process.env.EXPO_PUBLIC_AUTH_URL;
const api = process.env.EXPO_PUBLIC_API_URL;
const key = process.env.EXPO_PUBLIC_AUTH_PUBLISHABLE_KEY!;
const native = Platform.OS !== "web";
const sessionKey = "aurel.session";
export type Settings = {
  location: string;
  notifications: boolean;
  autoSave: boolean;
  showPhoto: boolean;
};
export type Profile = {
  settings?: Settings;
  name: string;
  email: string;
  preferences: Preferences | null;
};
export class Expired extends Error {}
export class AuthError extends Error {}

async function send(url: string, init: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    return await serviceRequest(url, { ...init, signal: controller.signal });
  } catch {
    throw new AuthError("Can’t connect. Check your connection and try again.");
  } finally {
    clearTimeout(timeout);
  }
}
export async function emailAuth(
  path:
    "sign-up/email" | "sign-in/email" | "request-password-reset" | "sign-out",
  data: object,
  token?: string,
) {
  const r = await send(auth + "/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(data),
  });
  if (!r.ok) {
    if (r.status === 429)
      throw new AuthError("Too many attempts. Try again later.");
    if (r.status === 403)
      throw new AuthError(
        "Check your inbox to verify your email before logging in.",
      );
    if (path === "sign-in/email" && r.status < 500)
      throw new AuthError("Check your email and password and try again.");
    if (path === "sign-up/email" && r.status < 500)
      throw new AuthError(
        "Couldn’t create this account. Check your details or try logging in.",
      );
    throw new AuthError("We couldn’t complete that request. Please try again.");
  }
  if (path === "sign-out" || path === "request-password-reset") return;
  const result = await r.json();
  if (!result.token)
    throw new AuthError(
      "Check your inbox to verify your account, then log in.",
    );
  return result.token as string;
}
export const requestReset = (email: string) =>
  emailAuth("request-password-reset", { email, redirectTo: api + "/reset" });
export async function profile(
  token: string,
  values?: Preferences,
  changes?: { name?: string; settings?: Settings },
): Promise<Profile> {
  const r = await send(api + "/me", {
    method: values ? "PUT" : "GET",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: values ? JSON.stringify({ ...values, ...changes }) : undefined,
  });
  if (r.status === 401)
    throw new Expired("Your session expired. Log in again.");
  if (!r.ok)
    throw new AuthError("Your wardrobe is unavailable. Please try again.");
  const result: Profile = await r.json();
  if (result.preferences) {
    // Older responses may contain additional fields alongside the three lists.
    const list = (value: unknown) =>
      Array.isArray(value)
        ? [...new Set(value.filter((v): v is string => typeof v === "string"))]
        : [];
    const { styles, palette, occasions } = result.preferences;
    result.preferences = {
      styles: list(styles),
      palette: list(palette),
      occasions: list(occasions),
    };
  }
  return result;
}
export async function keep(token: string | null) {
  if (!native) return;
  if (token)
    await SecureStore.setItemAsync(sessionKey, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  else await SecureStore.deleteItemAsync(sessionKey);
}

export async function restoreToken() {
  if (native) return SecureStore.getItemAsync(sessionKey);
  // On web keep the bearer in memory only. Persist just a nonce during Google navigation.
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has("token") && !params.has("error")) return null;
  const state = new URLSearchParams(location.search).get("state");
  history.replaceState(history.state, "", location.pathname);
  const expected = sessionStorage.getItem("aurel.state");
  sessionStorage.removeItem("aurel.state");
  if (!state || state !== expected || !params.get("token"))
    throw new AuthError("Google sign-in failed. Please try again.");
  return params.get("token");
}
export async function google() {
  const start = (to: string) =>
    auth + "/social/google?to=" + encodeURIComponent(to);
  if (!native) {
    const state = Crypto.randomUUID();
    sessionStorage.setItem("aurel.state", state);
    location.assign(start(location.origin + "/login?state=" + state));
    return;
  }
  const verifier = (Crypto.randomUUID() + Crypto.randomUUID()).replaceAll(
    "-",
    "",
  );
  const challenge = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    verifier,
  );
  const redirect = "aurel://login";
  const result = await WebBrowser.openAuthSessionAsync(
    start(api + "/google?app=aurel&challenge=" + challenge),
    redirect,
  );
  if (result.type !== "success") return;
  const callback = new URL(result.url);
  if (callback.protocol !== "aurel:" || callback.hostname !== "login")
    throw new AuthError("Unexpected login callback.");
  const code = callback.searchParams.get("code");
  if (!code) throw new AuthError("Google sign-in failed. Please try again.");
  const r = await send(api + "/exchange", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, verifier }),
  });
  if (!r.ok) throw new AuthError("Google sign-in expired. Please try again.");
  return (await r.json()).token as string;
}
