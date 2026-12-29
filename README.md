# WebsiteRental — by SystemsHire

**Pillar 1 & 2 of the SystemsHire platform.** High-converting website rental built for owner-led **Field Trades, Workshops, and Equipment Hire** businesses across New Zealand, Australia, the UK, and North America — with a privacy-first **Client & Admin Dashboard** that naturally feeds growing operators into **[SystemsHire](https://systemshire.com)**.

## Monorepo Structure

- [`site/`](site/) — **`websiterental-site`** Cloudflare Worker (`websiterental.co.nz` & `www.websiterental.co.nz`) serving the marketing platform, interactive vertical previews, interactive live dashboard demo, and D1-backed `/api/enquiry` lead capture.
- [`portal/`](portal/) — **`websiterental-portal`** Cloudflare Worker (`portal.websiterental.co.nz`) serving the privacy-first analytics beacon (`/b.js`, `/hit`), authenticated Client Portals (`/p/<token>`) with real analytics + Lead Inbox + Change Request queue + SystemsHire upgrade triggers, and the Admin Command Centre (`/a/<ADMIN_TOKEN>`).
- [`migrations/`](migrations/) — Non-destructive Cloudflare D1 schema migrations for the shared `websiterental-portal` database.

## Deployment

```bash
# Apply D1 migration (idempotent)
cd portal && npx wrangler d1 migrations apply websiterental-portal --remote

# Deploy marketing site + API worker
cd ../site && npx wrangler deploy

# Deploy client & admin portal worker
cd ../portal && npx wrangler deploy
```
