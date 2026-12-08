# Courtly

Courtly is a single repository containing independently runnable applications:

- `apps/backend` — NestJS API
- `apps/frontend` — React application powered by Vite

## Install

Install dependencies separately in the app you want to work on:jjjjff

```bash
cd apps/backend
npm install
```

```bash
cd apps/frontend
npm install
```

## Run

From the repository root, start either app independently:

```bash
npm run dev:backend
npm run dev:frontend
```

You can also run each app's own scripts from its directory. The frontend and
backend do not require each other to start.

## Build, lint, and test

Root scripts are provided for convenience:

```bash
npm run build:backend
npm run build:frontend
npm run lint:backend
npm run lint:frontend
npm run test:backend
npm run test:e2e:backend
```
