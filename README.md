# AuraKicks

AuraKicks is a portfolio sneaker storefront with original campaign art, 120 fictional catalog records, PHP storefront pricing, a persistent shopping bag and wishlist, and simulated orders. Configure Supabase to enable customer accounts, shared inventory, and order history. Stripe is optional and uses test mode.

## Run locally

Use Node 24 and npm. From the project root run:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. Add an in-stock size to your bag. At checkout, choose **Fill with sample details**, then **Place simulated order**. SQLite persists orders and stock under `.data/` on a single local Node host. Each browser’s guest receipt access relies on its session cookie. Set `AURAKICKS_DB_PATH` to use a separate database for testing. Node 24 may emit an experimental SQLite warning.

## Environment variables

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Canonical base URL and allowlisted callback origin |
| `ALLOW_INDEXING` | Set to `true` when public indexing is intended |
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Enable the hosted database and SSR authentication |
| `SUPABASE_SECRET_KEY` | Server credential for transactional checkout, private storage, and webhook processing |
| `CHECKOUT_MODE` | `mock` by default, or `stripe` for explicitly configured Stripe test checkout |
| `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` | Stripe test secret beginning with `sk_test_` and endpoint secret beginning with `whsec_` |
| `AURAKICKS_DB_PATH` | Optional SQLite path for a local server |

Keep `.env.local` private. Use sample addresses, never real card data. The public catalog, bag, and guest wishlist work without credentials.

## Supabase

1. Create or select an authorized Supabase project. Set the URL, publishable key, and server secret locally.
2. Apply the SQL in `supabase/migrations/` in filename order, then run `supabase/seed.sql` once. For a local Supabase CLI setup with Docker, run `supabase init`, then `supabase start` from this project so the CLI sees the migrations and seed. For a preconfigured linked CLI project, apply migrations with `supabase db push --include-seed`, or run the SQL in the dashboard. The seed can be rerun without resetting existing stock.
3. In Authentication, set **Site URL** to the app origin and allow `<app-origin>/auth/confirm` and `<app-origin>/auth/confirm?next=reset`. Enable email/password sign-in and confirmation. The callback supports both the Supabase PKCE code flow and token-hash links. For SSR token-hash templates, use `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` for confirmation and `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery` for recovery. Configure SMTP if needed for demonstration email delivery.
4. Register and verify a test customer to try saved addresses, wishlist sync, and order history.

For existing databases, apply `202612080007_remove_admin.sql` to retire the old admin permissions and functions. The migration preserves products, images, customers, and order records. Existing catalog images stored in the private `product-images` bucket continue to use the app’s image endpoint.

To regenerate `supabase/seed.sql` after catalog changes, run `npm run seed:generate`. The source catalog lives in `src/lib/catalog.ts`.

## Checkout and Stripe

Mock mode creates an order and updates stock atomically. Standard simulated delivery is ₱150 and free from ₱6,000. Express is ₱300.

Set `CHECKOUT_MODE=stripe` and supply both test-mode Stripe credentials after configuring Supabase. Forward events to `/api/stripe/webhook`. Subscribe to `checkout.session.completed` and `checkout.session.expired`. During local testing, use `stripe listen --events checkout.session.completed,checkout.session.expired --forward-to localhost:3000/api/stripe/webhook`. Use a Stripe test card and verify that the receipt becomes confirmed after the signed completion event. Checkout Sessions expire after 45 minutes. If a delivery is missed, replay the verified event from the Stripe dashboard.

For a pending test order with no attached Checkout Session, wait at least 70 minutes after order creation and check the Stripe test account for a session with the order UUID in its client reference or order metadata. If you find a matching session, use its signed completion or expiry event. If the lookup confirms that no session was created, an authorized operator can call `select public.release_uncreated_stripe_order('<order-uuid>'::uuid);` with privileged database access. A `true` result means the reservation was released.

## Validation

```powershell
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Set `AURAKICKS_BROWSER=edge` to use an installed Edge browser. Playwright uses an isolated local database and captures desktop and mobile views. Unit and integration tests cover a real SQLite engine and an embedded PostgreSQL engine with test Auth roles. Use a dedicated Supabase project to verify hosted Auth, Storage, database policies, and the complete Stripe test event flow.

## Deploy to Netlify

Netlify uses `netlify.toml` to run `npm run build` on Node 24 and package the `.next` build with its OpenNext adapter. The CLI deploys the storefront together with its Next.js server functions. A Git remote is optional.

1. Work from a clean source copy that includes `public/`, `netlify.toml`, and `package-lock.json`. Leave out `.env.local`, any other local credential files, `.data/`, `node_modules/`, `.next/`, and any `.netlify/` link from another project. Use Node 24, run `npm ci`, and log in with `npx netlify-cli@latest login`.
2. Create a site with `npx netlify-cli@latest sites:create`, or run `npx netlify-cli@latest link` to select an existing site. Note its HTTPS origin, such as `https://your-site.netlify.app`.
3. Apply the [Supabase setup](#supabase) to your hosted project. Use the Netlify origin for the Supabase **Site URL** and allow both confirmation and recovery callback URLs. Apply the repository migrations in filename order and run the seed for the demo catalog and inventory.
4. Set these values in the Netlify dashboard for the production deploy context. For public or non-secret values, use the scopes listed below where available. Store `SUPABASE_SECRET_KEY` as a secret.

   | Variable | Value | Scope |
   | --- | --- | --- |
   | `NEXT_PUBLIC_APP_URL` | Your Netlify HTTPS origin, with no trailing slash | Builds and Functions |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | Builds and Functions |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable key | Builds and Functions |
   | `SUPABASE_SECRET_KEY` | Your Supabase server secret | Functions |
   | `CHECKOUT_MODE` | `mock` | Functions |
   | `ALLOW_INDEXING` | `false` during review | Builds and Functions |

5. To publish, run `npx netlify-cli@latest deploy --context production --prod` from the linked project folder. Open the configured origin and check the home page, Shop, product photos, and search. Place a simulated order with sample details, refresh the receipt, and verify that stock decreased. Open the receipt URL in a separate browser session and confirm it returns 404. Register or sign in with a test account to verify the callback and session flow.

The bundled catalog, bag, and guest wishlist are available before Supabase is configured. Hosted checkout requires persistent Supabase storage. SQLite remains available on a local Node host. For a later Stripe test deployment, add both Stripe secrets to Functions, set `CHECKOUT_MODE=stripe`, and configure the test endpoint at `<app-origin>/api/stripe/webhook` using the [Stripe setup](#checkout-and-stripe).

## Assets and troubleshooting

See [ASSET_MANIFEST.md](ASSET_MANIFEST.md) for campaign source descriptions, file mapping, and catalog image coverage. Mobile campaign frames are separate assets.

- **Checkout unavailable on Netlify:** Check all three Supabase values in the production context, including the secret in Functions. Apply migrations, run the seed, and redeploy after changing environment variables.
- **Account confirmation link fails:** Check the deployed app URL, Supabase redirect allowlist, and email template route. Request a fresh link.
- **Stripe receipt stays pending:** Check the endpoint’s test signing secret and replay the relevant event after verifying the session in Stripe.
- **Images or ports fail in local tests:** Use the documented browser, check the Playwright report, and change `AURAKICKS_TEST_PORT` if the port is occupied.
