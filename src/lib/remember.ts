const KEY = "qurtas-remember";
const COOKIE = "qurtas_session_alive";
const IDENTIFIER = "qurtas-remembered-identifier";

/** Browser preference only; never store a password here. */
export function rememberedLogin() {
  try {
    const remember = window.localStorage.getItem(KEY) !== "0";
    return { remember, identifier: remember ? window.localStorage.getItem(IDENTIFIER) ?? "" : "" };
  } catch {
    return { remember: true, identifier: "" };
  }
}

export function clearRememberedIdentifier() {
  try {
    window.localStorage.removeItem(IDENTIFIER);
  } catch {
    /* browser storage unavailable */
  }
}

/** Without "remember me" the sign-in ends once the browser was closed and its session cookie is gone. */
export function endsWithBrowser(remember: string | null, alive: boolean) {
  return remember === "0" && !alive;
}

const alive = () => document.cookie.split("; ").some((c) => c.startsWith(`${COOKIE}=`));

export function setRemember(remember: boolean, identifier = "") {
  try {
    if (remember && identifier.trim()) {
      window.localStorage.setItem(IDENTIFIER, identifier.trim());
    } else {
      window.localStorage.removeItem(IDENTIFIER);
    }
    document.cookie = `${COOKIE}=1; path=/; SameSite=Lax`;
    // A browser that refuses the cookie could never keep a short session, so it is remembered.
    window.localStorage.setItem(KEY, remember || !alive() ? "1" : "0");
  } catch {
    /* storage unavailable: the session simply stays */
  }
}

export function shouldEndSession() {
  try {
    return endsWithBrowser(window.localStorage.getItem(KEY), alive());
  } catch {
    return false;
  }
}

export function forgetRemember() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}
