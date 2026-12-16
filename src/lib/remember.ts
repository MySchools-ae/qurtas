const KEY = "qurtas-remember";
const COOKIE = "qurtas_session_alive";

/** Without "remember me" the sign-in ends once the browser was closed and its session cookie is gone. */
export function endsWithBrowser(remember: string | null, alive: boolean) {
  return remember === "0" && !alive;
}

const alive = () => document.cookie.split("; ").some((c) => c.startsWith(`${COOKIE}=`));

export function setRemember(remember: boolean) {
  try {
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
