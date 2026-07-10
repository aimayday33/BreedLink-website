# PawList — Dog Breeder Listings

A mobile-first dog breeder marketplace with a TikTok-style vertical scrolling feed where breeders list dogs and buyers discover them.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Frontend: `artifacts/dog-breeder/src/` — React + Vite, wouter routing, TanStack Query
- API routes: `artifacts/api-server/src/routes/auth.ts`, `listings.ts`
- DB schema: `lib/db/src/schema/` — users, listings, favorites, reports, sessions
- OpenAPI spec: `lib/api-spec/openapi.yaml`
- Generated hooks: `lib/api-client-react/src/generated/`
- Theme/CSS: `artifacts/dog-breeder/src/index.css` (Fraunces + Outfit fonts, earthy palette)

## Architecture decisions

- Session auth via express-session + connect-pg-simple (sessions stored in PostgreSQL)
- Session is regenerated on login/signup to prevent session fixation
- Listing price stored as numeric in DB, returned as number via formatListing helper
- isFavorited computed per-request by querying favorites table against session userId
- Bottom nav with raised center Add (+) button; auth-gated routes redirect to /login

## Product

- Home: TikTok-style vertical snap-scroll feed of dog listing cards with photo, breed, type badge, location, price, heart/share/info buttons
- Search: Filter by breed, location, age, listing type, sex, size, weight, color, price range, registration, pup-back-accepted
- Add Listing: Full form for all listing fields (requires auth)
- Listing Detail: Full card with contact info and Report button
- Favorites: Grid of saved listings
- Profile: User info + their listings + logout

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
