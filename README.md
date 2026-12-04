# NSS Unit 635 – Executive Digital Portfolio Platform

Official mobile-first Digital Portfolio Platform for **NSS Unit 635 – Al Azhar College of Engineering and Technology**.

Each Executive Committee Member receives a unique, stable portfolio URL (for example `/executive/mashood`) designed to be linked from external QR codes printed on official ID cards.

## Key Capabilities

- **Public Executive Portfolios (`/executive/[slug]`)**:
  - Three-logo institutional branding header (College logo left, NSS logo centre, Executive Flagship/UC logo right)
  - Editorial portrait hero with custom framing, zoom, crop, and ivory-blended presentation
  - Executive metadata (Name, Designation, College, Department, Semester, Flagship / UC)
  - Optional biography and conditional Achievements & Service Highlights section (hidden if empty)
  - Icon-only social & contact links (Instagram, LinkedIn, WhatsApp chat, Phone dialer) — no plain-text URLs or phone numbers leaked publicly
  - Strict isolation: visitors only see the requested executive's portfolio, with a dedicated 404 screen for invalid or draft slugs
- **Protected Admin Console (`/admin`)**:
  - JWT-signed HTTP-only cookie authentication (`/admin/login`) enforced in Next.js Proxy (`src/proxy.ts`) and server-side route guards
  - Full CRUD for executive members (supports adding/removing members beyond the initial 15)
  - Interactive Editorial Portrait Studio (upload, replace, remove, pointer/touch drag positioning, directional nudge controls, zoom/scale, live & permanent canvas crop, and optional remove.bg API integration)
  - Global Logo Management for College & NSS logos and individual Flagship / UC logos
  - Live portfolio preview, one-click URL copy, and deletion confirmation

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 (`Cormorant Garamond` + `Plus Jakarta Sans`)
- **Database**: SQLite via Node.js built-in `node:sqlite` (`data/nss-portfolio.db`)
- **Authentication**: `jose` HS256 JWT HTTP-only session cookies + `crypto.timingSafeEqual`
- **File Storage**: Local filesystem (`data/uploads/`) served securely via `/api/uploads/[...path]`

## Environment Setup

1. Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

2. Configure environment variables in `.env.local`:

- `ADMIN_USERNAME` — Administrator login username (defaults to `admin` in development)
- `ADMIN_PASSWORD` — Administrator login password (defaults to `nss635@alazhar` in development; **required in production**)
- `ADMIN_SESSION_SECRET` — Long random secret (32+ chars) for signing session cookies (**required in production**)
- `REMOVE_BG_API_KEY` — Optional [remove.bg](https://www.remove.bg/api) API key to enable automated background removal in the portrait studio
- `DATABASE_PATH` — Optional SQLite path (defaults to `./data/nss-portfolio.db`)
- `UPLOADS_DIR` — Optional upload storage directory (defaults to `./data/uploads`)

3. Run locally:

```bash
npm install
npm run dev
```

On first launch, 15 initial NSS Unit 635 Executive Committee sample profiles are seeded automatically if the database is empty.
