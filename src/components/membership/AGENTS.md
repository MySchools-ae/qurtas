# Membership architecture

- Tier values (thresholds, years, fees, point rates) live in the membership_tiers table and are edited by admins; code reads them and never hard-codes them, so the owner can retune tiers without a release.
- Member purchases are written only by sync_member_sale, called from save_souq_item; a sold item whose buyer number matches a member becomes one purchase row, and undoing the sale removes the row and its points.
- Balances and cumulative spend are sums over member_purchases, never stored counters, so refunds cannot leave stale totals.
- Tier changes go through database functions (spend upgrade, daily job, admin RPC) and each writes a member_events row; members can update only name, phone and interests through column grants.
- The daily job runs run_membership_daily through the managed schedule route; inactivity archives accounts and never deletes them.
- src/lib/membership.ts mirrors the database rate and upgrade rules for display only; change both together and keep the tests on the owner's table.
- Membership numbers come from next_member_no(); admins may reassign a number through the admin RPC, which enforces uniqueness.
- Session-driven controls read the shared session query; the root auth listener clears it on sign-out.
- Admin-created and invited accounts go through server functions that verify the admin role before using the privileged client; the profile and number still come from the new-user trigger, so every path numbers members the same way.
- Admin profile edits synchronize the Auth email and metadata before admin_update_member writes the profile; a failed profile write rolls the Auth edit back.
- Manual disabling uses disabled_at plus an Auth ban, while inactivity keeps using archived_at; reactivation clears both, and admins cannot disable or delete their own current account.
- Explicit admin deletion permanently removes the Auth user and cascades to the profile, purchases, points and events; the daily inactivity job still archives and never deletes.
