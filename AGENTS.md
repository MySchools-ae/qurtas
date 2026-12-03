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

- Use the country picker with shared bilingual prefix matching for banknote country selection; filtering must search both names without changing the displayed language or country-code derivation.
- Validate banknotes through the shared Zod schema and authenticated server functions with RLS; public reads project only encyclopedia fields so admin identity stays private.
- Store additional banknote images as ordered JSON with bilingual captions and derived thumbnails; variable image counts need no new columns.
- Keep originals in the browser and upload only explicitly approved full-resolution PNGs and WebP thumbnails; serial numbers must not leak through a retained original upload.
- Process rectangular masks using surrounding pixels, not pixels inside the mask; residual serial digits must not survive soft masking.
- Run AI translation only in admin-authorized server functions through the Gateway SDK; consume typed response streams to completion.
- Use Tiptap for bilingual article editing and sanitize allowed markup on display; formatting must not enable script injection.

## Storefront architecture

- Store display prices in AED and format them through the shared currency provider; selectable currencies convert presentation only so future managed exchange rates have one integration point.
