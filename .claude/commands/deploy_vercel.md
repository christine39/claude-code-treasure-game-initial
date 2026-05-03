Deploy this full-stack Treasure Game project to Vercel and return the live URL.

## Steps

### 1. Check Vercel CLI
Run `vercel --version` to check if the Vercel CLI is installed. If it is not installed, run `npm install -g vercel` to install it globally. Then confirm the user is logged in by running `vercel whoami`. If they are not logged in, ask them to run `! vercel login` in the terminal so the auth flow lands in the conversation.

### 2. Prepare the Express server for Vercel serverless
Vercel serverless functions require the Express app to be exported rather than calling `app.listen()`. Update `server/index.js` so it exports the app when running in a Vercel environment:
- Wrap the `app.listen()` call in `if (require.main === module)` so it only runs locally.
- Add `module.exports = app;` at the end of the file so Vercel can import it as a serverless handler.

### 3. Fix CORS for the Vercel domain
The current CORS config only allows `localhost`. Update `server/index.js` to also allow any `*.vercel.app` origin and any custom domain the user may have. Use a regex like `/^https:\/\/([\w-]+\.)*vercel\.app$/` in addition to the existing localhost pattern.

### 4. Fix the SQLite database path for serverless
`better-sqlite3` uses a file path relative to the working directory. On Vercel the filesystem is read-only except for `/tmp`. Update `server/db.js` to use `/tmp/game.db` when `process.env.VERCEL` is set, and keep `server/game.db` for local development. Warn the user that the SQLite database is ephemeral on Vercel — scores and accounts reset between cold starts — and that a managed database (e.g. Vercel Postgres or PlanetScale) would be needed for persistence.

### 5. Update the frontend API base URL
The frontend currently hardcodes `http://localhost:3001` as the API base. Find where this is set (likely `src/contexts/AuthContext.tsx`) and update it to use a relative path (`/api`) so that on Vercel the frontend and backend share the same origin and no absolute URL is needed.

### 6. Create `vercel.json`
Create a `vercel.json` in the project root:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": { "distDir": "build" }
    },
    {
      "src": "server/index.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "server/index.js" },
    { "src": "/(.*)", "dest": "/build/$1" }
  ]
}
```

### 7. Build the frontend locally to verify it compiles
Run `npm run build`. Fix any TypeScript or build errors before deploying.

### 8. Deploy to Vercel
Run `vercel --prod --yes` and capture the output. Parse the deployment URL from the output (it looks like `https://<project>.vercel.app`).

### 9. Report the result
Print the live URL to the user in the format:

```
Your Treasure Game is live at: https://<deployment-url>
```

Also remind the user:
- Auth and scores work per-serverless-instance but **do not persist** across Vercel cold starts because SQLite is stored in `/tmp`.
- To make data persistent, migrate to Vercel Postgres (free tier available) or another hosted database.
