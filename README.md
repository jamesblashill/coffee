# coffee

A small installable web app for logging espresso shots and dialing in each coffee.

Live at **https://coffee.blashill.com**.

- **Coffees**: name, roaster, roast level and description. Each one shows its shot history, shot count, average rating and best shot so far. Mark a bag *Finished* to hide it from the picker without losing history.
- **Shots**: pick a coffee, then dose (g), grind setting, yield (g) and time (s), plus a 1–5 star rating and tasting notes. The ratio is worked out as you go.
- **Fast repeat entry**: a new shot preselects the coffee you pulled last and prefills dose, grind, yield and time from that coffee's last shot, with its rating and notes shown for reference. *Brew again* on any shot (or on a coffee's best shot) starts from that recipe.
- **Built-in shot timer**: tap when the pump starts, tap again to stop.
- **Your data stays on your device.** Everything lives in the browser's IndexedDB. No login, no sync. Use *Settings → Export backup* now and then.
- Steel (dark) and Kraft (light) themes, following the system by default. The grind +/- step is configurable for stepped or stepless grinders.

**iPhone:** open coffee.blashill.com in Safari → Share → *Add to Home Screen*. **Android:** Chrome menu → *Install app*.

## Development

```sh
npm install
npm run dev                          # Vite dev server
npm run build && npx wrangler dev    # production build served like Cloudflare does, on :8787
npm test                             # prefill / ratio / stats tests
```

Layout:

- `src/` – Preact app (shot form, coffees, history, settings)
- `src/brew.ts` – pure helpers: prefill, ratio, per-coffee stats (tested in `tests/`)
- `public/sw.js` – service worker (offline app shell)
- `scripts/icons.mjs` – renders the app icons (`npm run icons`)

## Deploy

Static assets on Cloudflare Workers, no Worker script and no secrets. Connect this repo in Workers Builds with build command `npm run build` and deploy command `npx wrangler deploy`. `wrangler.jsonc` attaches the `coffee.blashill.com` custom domain.
