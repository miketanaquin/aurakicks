# Project status

## Netlify deployment

- December 9, 2026 Git deploy investigation: Netlify's offline config resolver validated the repository root, `npm run build`, `.next`, and Node 24. The hosted build stopped during configuration parsing. The project's Base directory and Package directory settings and the retry on `main` are pending authenticated dashboard access.
- AuraKicks is configured for a Netlify CLI deploy on Node 24. The bundled storefront is available without Supabase. Hosted mock checkout uses Supabase for orders, receipts, stock, and rate limits. Local mock checkout uses SQLite.
- Netlify CLI 27.23.1 and OpenNext 5.16.11 packaged the Next.js server and Edge session middleware in a clean source copy. The Netlify build produced the expected checkout setup message without opening SQLite. The Edge middleware preserves the existing Supabase cookie refresh and route matcher and avoids the [Node.js proxy packaging failure](https://github.com/opennextjs/opennextjs-netlify/issues/3575). Next.js 16 emits a deprecation warning for the Edge middleware file convention.
- On Node 24.14.0, lint, type checking, all 15 Vitest tests, the Next.js production build, and all six Playwright tests against that build passed. The new regression tests verified the catalog and checkout response without Supabase and exercised hosted checkout configuration and IP header handling.
- The launch requires a Netlify site origin, the Supabase URL and publishable key, a Functions-scoped Supabase secret, applied migrations and seed data, and the Auth callback configuration documented in the [README](README.md#deploy-to-netlify). Use mock mode for launch. Live Netlify routing, Supabase Auth, and hosted order persistence await deployment and configuration.

## Storefront catalog

- Home, Shop, and search use the AuraKicks catalog. The local storefront serves the seeded demo sneakers with original images, filters, and mock checkout. Configured Supabase projects use their stored catalog.
- Existing `/shop?catalog=demo` links still open the catalog. Customer accounts and order history use Supabase when configured. Guest checkout defaults to mock mode, with optional Stripe test checkout.
- The shared storefront footer displays “Developed by Mike Louie Tanaquin” below the copyright. Edge verified the credit and disclaimer on Home and Shop at 1440 px and 390 px using the production build with the demo catalog and mock checkout. The footer fit both widths without horizontal overflow. The credit requires no configuration.

## Administration removal

- The dashboard, product upload, and Packet integration were removed. The storefront can still read existing catalog images through the application’s image endpoint.
- Existing Supabase projects need `202612080007_remove_admin.sql` to retire the previous admin permissions. The migration preserves catalog and order data. Hosted migration and live Supabase Auth, Storage, and Stripe test webhook behavior remain unverified for this change.

## Local verification

- December 9, 2026 clean rebuild on Node 24.14.0 passed lint, type checking, all 15 Vitest tests, the production build, and all six Playwright tests in Edge against the production server. The checks used the demo catalog and local mock checkout with a disposable SQLite database. Replaced the previous build and test output and removed the disposable database. Next.js reported the existing middleware deprecation warning.
- December 9, 2026 recheck on Node 24.14.0 passed lint, type checking, all 15 Vitest tests, the production build, and all six Playwright tests in Edge. The production checks used the bundled catalog and local mock checkout with disposable SQLite, without hosted configuration. Next.js reported the existing middleware deprecation warning.
- On December 9, 2026, removed 3.02 GiB of preexisting generated files from the workspace and AuraKicks verification artifacts and npm cache in Windows Temp. Available space on `C:` increased by 2.99 GiB between measurements. The workspace dependencies, environment files, and local checkout database were retained.
- After cleanup, lint, type checking, all 13 Vitest tests, and the production build passed on Node 24.14.0. All 6 Playwright tests passed in Edge against the production build with the demo catalog, mock checkout, and a disposable SQLite database. The generated output was removed again after verification. No configuration changes were required. Use `npm.cmd run dev` for local development or `npm.cmd run build` before `npm.cmd start`.
- For the developer credit, lint, type checking, all 13 Vitest tests, and the production build passed on Node 24.14.0.
- Node 24.14.0. ESLint and type checking passed.
- Vitest passed all 13 tests across 5 files. Embedded PostgreSQL verified the migration against a database with a former admin, an existing order, and a previously published product. It also verified owner-only reads, stock-safe checkout, and Stripe reservation expiry and recovery.
- The production build and all 6 Playwright tests passed in a temporary project copy with a fresh SQLite database. The copy avoided a Windows permission error on the existing OneDrive build cache. Edge verified HTTP 404 responses from the retired routes, access to all four information pages, catalog browsing, search, wishlist, and guest checkout.

## Previous storefront verification

- Search drawer border verified in Edge at 1440 px and 390 px against the production build with the demo catalog and mock checkout. The active input outlines the full form without shifting it, Tab moves focus to a distinct inset outline on the search button, and both Enter and clicking the icon submit the query. No configuration changes are required.
- Replacement editorial images verified on the empty wishlist, empty shopping bag page and drawer, and Wrong turn page in Edge at 1440 px and 390 px. The existing actions navigated correctly, and populated wishlist and bag views showed product photos. The images require no additional configuration.
