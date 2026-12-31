# Membership architecture

- Tier values (thresholds, years, fees, point rates) live in the membership_tiers table and are edited by admins; code reads them and never hard-codes them, so the owner can retune tiers without a release.
- Member purchases are written only by sync_member_sale, called from save_souq_item; a sold item whose buyer number matches a member becomes one purchase row, and undoing the sale removes the row and its points.
- Balances are sums, never stored counters: cumulative spend over member_purchases, Q-Points over purchase points plus member_ledger, Q-Account over member_ledger; read them through member_balance so refunds cannot leave stale totals.
- Tier changes go through database functions (spend upgrade, daily job, admin RPC) and each writes a member_events row; members can update only name, phone and interests through column grants.
- The daily job runs run_membership_daily through the managed schedule route; inactivity archives accounts and never deletes them.
- src/lib/membership.ts mirrors the database rate and upgrade rules for display only; change both together and keep the tests on the owner's table.
- Membership numbers come from member_no_from_phone() in the new-user trigger, falling back to next_member_no() without a phone; src/lib/dial-codes.ts mirrors the rule for tests only, so the database stays the single allocator and collisions are resolved atomically.
- Session-driven controls read the shared session query; the root auth listener clears it on sign-out.
- Admin-created and invited accounts go through server functions that verify the admin role before using the privileged client; the profile and number still come from the new-user trigger, so every path numbers members the same way.
- Admin profile edits synchronize the Auth email and metadata before admin_update_member writes the profile; a failed profile write rolls the Auth edit back.
- Manual disabling uses disabled_at plus an Auth ban, while inactivity keeps using archived_at; reactivation clears both, and admins cannot disable or delete their own current account.
- Explicit admin deletion permanently removes the Auth user and cascades to the profile, purchases, points and events; the daily inactivity job still archives and never deletes.
- Self-registered members stay pending (approved_at null) until admin_approve_member; trigger-created profiles are never auto-approved because sign-up metadata is user-controlled, so admin-created and invited accounts are approved in their server functions.
- Sign-in by membership number resolves the email in a server function and returns only session tokens; never expose a number-to-email lookup to the browser.
- Registration fields live in the shared JoinForm used by the home dialog and /join; both paths must send dial_code and phone_national metadata.
- member_ledger, member_orders and coupons are written only by database functions; cart deductions go through the checkoutCart server function, which prices the cart from inventory and calls the service-role-only member_checkout, so the browser never supplies a subtotal.
- src/lib/checkout.ts mirrors member_checkout and member_coupon for display only; change both together and keep the tests.
- Undo a deduction by cancelling its order through cancel_member_order (reached by the admin, member and expiry functions), which writes refund ledger rows; never delete ledger rows.
- An order stays status 'requested' while pending and after confirmation; confirmed_at marks the completed sale, so every coupon-in-use check keeps reading status = 'requested'.
- Unconfirmed orders expire lazily: expireStaleOrders runs before reads that show coupons, balances or orders and in the daily job, so the hold ends on time without a frequent schedule; src/lib/checkout.ts mirrors the hold period for display.

## Membership administration
- Directory groups are filtered and paginated in the admin-only database RPC before totals and sorting; unconfirmed and pending accounts never enter the approved member list.
- Administrator previews share the member dashboard in read-only mode and use authorized non-mutating reads; never switch sessions or call activity-recording member functions for previews.
- Failed sign-ins are logged only through the service-role record_login_failure function with the reason decided on the server from the account's real state; never store or log the typed password, and never return the detailed reason to the browser.
- The sign-in page shows only the three public outcomes (invalid, unconfirmed, disabled); resending a confirmation link requires the correct password so nobody can trigger mail for another account.
