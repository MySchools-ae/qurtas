# Home components

## Homepage motion

- Build moving strips with the shared home marquee and its visible pause button; direction follows the language and reduced-motion visitors get a still, scrollable row.
- Pick the hero banknote from a seed returned by the route loader, never at render; server and browser must agree on the first banknote.
- Advance the hero specimen randomly without immediate repeats every ten seconds; pause on hover/focus, provide a visible play/pause control and respect reduced motion so browsing remains controllable.
- Pass the origin page to encyclopedia records through the `from` search field and market deep links through `note`; back buttons and listings stay shareable by URL.
- Read and write the local cart through the shared cart storage helper; every page that adds to the cart must stay compatible with the market page.
