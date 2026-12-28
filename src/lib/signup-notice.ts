/** The account state that decides whether a repeated sign-up earns its owner a notice. */
export type ExistingAccountState = { confirmed: boolean; disabled: boolean };

/**
 * Only the owner of a working, confirmed account is told that someone tried to register with
 * their address. An unconfirmed account already receives a confirmation link, and a disabled
 * one cannot act on the advice to reset its password.
 */
export function shouldNotifyExistingAccount(account: ExistingAccountState | null): boolean {
  return Boolean(account && account.confirmed && !account.disabled);
}

/**
 * One notice per account per UTC day: repeated attempts share the key, so nobody can flood a
 * member's inbox by submitting the sign-up form again and again.
 */
export function signupNoticeKey(userId: string, now: Date): string {
  return `existing-account-notice-${userId}-${now.toISOString().slice(0, 10)}`;
}

export const SIGN_IN_URL = "https://qurtas.lovable.app/auth";
