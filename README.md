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

Pages live in the URL hash: `#/divs` (the default) for the dividend summary,
projections and monthly totals, and `#/schwab` for the list of Schwab
transactions.

## Schwab URL Configuration

The app uses `http://localhost:3000/schwab` in dev and
`https://sheets.cloud.tridnguyen.com/schwab` in production.
