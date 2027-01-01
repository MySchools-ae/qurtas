<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Geography architecture

- Use TanStack protected routes for administration, public SSR queries for the encyclopedia, and RLS-enforced admin roles for writes; this keeps hidden records and edits private.
- Save countries and continent links through the transactional save_country RPC; partial saves must not lose relationships.
- Keep geography forms, media controls, and tables in reusable components; country and continent routes share the same shell.
- Retain country and continent records with deleted_at instead of destructive deletion; references survive archival.

## Encyclopedia architecture

- Update automatic Arabic and English banknote names in the shared form-field helper, preserving custom names; denomination/unit edits must not overwrite administrator wording.
- Source the issue-type selector from the shared managed Souq headlines query, preserving existing text values; one lookup list avoids independent options drifting apart.
- Use the shared country select for every country dropdown: it shows the country flag beside the search-and-sort name, lists countries alphabetically by that name, and filters with shared bilingual prefix matching, so the displayed language and country-code derivation never change.
- Validate banknotes through the shared Zod schema and authenticated server functions with RLS; public reads project only encyclopedia fields so admin identity stays private.
- Store additional banknote images as ordered JSON with bilingual captions and derived thumbnails; variable image counts need no new columns.
- Keep originals in the browser and upload only explicitly approved full-resolution PNGs and WebP thumbnails; serial numbers must not leak through a retained original upload.
- Process rectangular masks using surrounding pixels, not pixels inside the mask; residual serial digits must not survive soft masking.
- Run AI translation only in admin-authorized server functions through the Gateway SDK; consume typed response streams to completion.
- Use Tiptap for bilingual article editing and sanitize allowed markup on display; formatting must not enable script injection.

## Storefront architecture

- Store the serial prefix separately; render prefix and serial as isolated bidi segments in a fixed LTR row, using serialNumberLine for plain text, so Arabic prefixes stay left in both languages. Optional fields must preserve older clients' stored prefixes.
- Render sold and display-only statuses and suppress both prices in the shared MarketCard, reserving the same price-slot height; reuse MarketImage's non-interactive overlay, with display-only taking precedence, so all card surfaces stay consistent.
- Use the reusable banknote selector with normalized Q-ID prefix matching in market forms; progressive country/year/denomination/Pick search must preserve the selected record and image assignment.
- Sort the grades administration list with the shared numeric Qurtas percentage helper; numeric ordering avoids lexicographic ranking errors without mutating cached records.
- Store display prices in AED and format them through the shared currency provider; selectable currencies convert presentation only so future managed exchange rates have one integration point.
- Keep market inventory linked to encyclopedia records; save items and private purchase costs through the transactional save_souq_item RPC so edits remain atomic.
- Keep market lookup editors, forms, protected image previews and cards reusable; public SSR reads exclude purchase costs and visit counters, which have separate admin-only storage.
- Keep buyer and purchase details in admin-only private storage via the same save RPC; sale records must never reach public reads.
- Treat the market item's Arabic description and encyclopedia tags as search keywords, never shown as a description; site search filters loaded public data through the shared helper with the query in the URL.
- Count one inspection per visitor per UTC day in the visit server function; it derives the visitor and skips admins.
- Cart entries are local purchase requests, not inventory reservations or paid orders; revalidate availability against current published inventory before displaying quantities.
- Keep condition names as bilingual short descriptions and the detail fields as the full guide text; share the vector symbols and example gallery between the market cards, quick guide, and full reference page.
- Resolve condition colors through the shared icon-based tone helper and semantic CSS tokens across all surfaces; color must distinguish benefits from physical observations without changing stored categories.

## Navigation and theme

- The shell reads separate visitor and admin tab lists; visitors get an off-canvas drawer, admins a gold sidebar. /admin redirects to the first admin tab, so audiences never share navigation.
- The root cart provider owns the cart and its drawer and sets the storage helper's owner from the auth session; every read and write goes through that helper's per-account key, and its writes reach the provider by the change event, so one account never reads another's cart.
- Day/night is the `dark` class on `<html>` set by the head boot script; section backgrounds use `paper-surface` because `paper`/`ink` stay fixed.
- Use the shared primary-continent and country search-name helpers on every filter; continent-before-group must not vary.

## Site media and identity

- Keep general site files in the site media library table with a stable storage path per record and build links through the shared versioned-URL helper; replacing a file must keep its name and place yet bypass cached copies.
- Read the site logo from the root loader's identity context through the shared SiteLogo, bundled logo as fallback; headers share one replaceable logo without a flash.
- Country and continent media join the library by trigger, named Name-Field in English; a replaced file's versioned link goes to its owner row.
- Resolve the tab icon from identity context in the root head; bundled icon is the fallback.
- Banknote and market images are view-only library rows added by trigger; replace them in their forms so images pass the masking studio.
- Library filters, view and page live in the URL; only admins read the full list.

- Auth emails: managed SDK.
- Send app emails only from server functions through the scaffolded template helper with an event-derived idempotency key; public triggers must answer identically whatever the account state, so nothing reveals membership.

## QurtaLots architecture
- Keep lots in normalized lot/link tables; the security-invoker catalog derives prices and stock from public market inventory, so prices are never copied into a bundle.
- Apply a lot discount once to the combined current market sale prices and round the lot total; natural sort keys keep textual codes consistent across public and admin pagination.
- Confirm and cancel lot sales through admin-checked transactional RPCs that lock stock and update member purchases; private buyer/sale data never enters public lot reads.
- Negative cart ids represent whole lots while positive ids remain individual items; checkout expands both and aggregates shared stock before any balance deductions.

## Guides architecture
- Membership and rewards guide pages read tier tables live from membership tiers and keep only editable bilingual text in guide storage; one source prevents the pages drifting from the Tiers tab.

## Album architecture
- A member album stores only member–banknote links with quantity and personal remarks; details and images are joined live from published encyclopedia records, so nothing is duplicated and hidden records drop out.
- Album writes run as the member under row-level rules; another member's album and the all-members summary are administrator-only reads checked in the server function and the database function.
- The album PDF is a print-preview route of fixed A4 sheets, never a stored file; its images are medium copies re-encoded in the browser, so a large album stays a small file and Arabic text stays real text.
