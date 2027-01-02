# invest

Bare-minimum Svelte app scaffolded with Vite.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Pages

- `/invest/`: the divs page, with the dividend summary, projections and monthly totals
- `/invest/schwab`: the list of Schwab transactions

To add a page, add its path to `src/page.js` and make a copy of `index.html` for
it in the `build` script, so that GitHub Pages can serve the URL.

## Schwab URL Configuration

The app uses `http://localhost:3000/schwab` in dev and
`https://sheets.cloud.tridnguyen.com/schwab` in production.
