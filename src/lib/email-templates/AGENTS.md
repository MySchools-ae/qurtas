# Authentication emails
- Keep all six authentication templates wired through createAuthEmailHandler; the SDK owns signature verification and delivery.
- Emails are bilingual: Arabic in a rounded gold section followed by English; keep the body white and authentication URLs supplied by the SDK unchanged.
- Sender-domain configuration is separate from the app URL; Qurtas links must point to the project's published site, not the sender's root domain.
