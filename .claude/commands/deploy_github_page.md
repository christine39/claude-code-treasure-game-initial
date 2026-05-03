# Deploy to GitHub Pages

Deploys the Treasure Game frontend to GitHub Pages and returns the live URL.

> **Note:** GitHub Pages is **static hosting only**. The Express backend (auth, scores) will not run there. Guest mode works fine; for full auth/scores functionality keep using the Vercel deployment.

## Steps

### 1. Check prerequisites

Run `gh --version` to check if the GitHub CLI is installed.
- Windows: `winget install GitHub.cli`
- Mac: `brew install gh`
- Other: https://cli.github.com

Run `git --version` to confirm git is present.

Check login: `gh auth status`
If not logged in, ask the user to run `! gh auth login` in the terminal so the auth flow lands in the conversation.

### 2. Initialize git repo if needed

Check with `git rev-parse --is-inside-work-tree`.
If not a repo:
```
git init
git add .
git commit -m "Initial commit"
```
If already a repo, stage and commit any uncommitted changes before deploying.

### 3. Create or connect to a GitHub remote

Check for an existing remote: `git remote get-url origin`

If no remote exists, create a public repo and push:
```
gh repo create <project-name> --public --source=. --push --remote=origin
```

If a remote already exists, push the current branch:
```
git push -u origin HEAD
```

Get the repo name and GitHub username for the Pages URL:
```
gh repo view --json name,owner -q '"\(.owner.login)/\(.name)"'
```

### 4. Configure Vite base URL for GitHub Pages

GitHub Pages serves the site at `https://<user>.github.io/<repo>/`, so Vite needs the subpath set.

Read `vite.config.ts` and add or update the `base` field inside `defineConfig`:
```ts
base: '/<repo-name>/',
```

Keep the local dev server working by only setting this for production builds, or accept that `npm run dev` will also use the subpath (usually fine).

### 5. Install gh-pages and add deploy script

Check if `gh-pages` is already in devDependencies; if not:
```
npm install --save-dev gh-pages
```

Add to `package.json` scripts if not present:
```json
"deploy": "gh-pages -d build"
```

### 6. Build the frontend

```
npm run build
```

Fix any TypeScript or build errors before continuing.

### 7. Deploy to the gh-pages branch

```
npm run deploy
```

This pushes the contents of `build/` to the `gh-pages` branch on GitHub. The `gh-pages` package handles the branch management automatically.

### 8. Enable GitHub Pages on the gh-pages branch

Use the GitHub API to point Pages at the `gh-pages` branch:
```
gh api repos/{owner}/{repo}/pages --method POST -f source[branch]=gh-pages -f source[path]=/
```

If that returns a 409 (already configured), use PUT instead:
```
gh api repos/{owner}/{repo}/pages --method PUT -f source[branch]=gh-pages -f source[path]=/
```

Wait about 30 seconds for GitHub to build and publish the page.

### 9. Report the result

The live URL is:
```
https://<gh-user>.github.io/<repo-name>/
```

Print it to the user in the format:
```
Your Treasure Game is live at: https://<gh-user>.github.io/<repo-name>/
```

Also remind the user:
- **Backend features (login, score saving) do not work on GitHub Pages** — use the Vercel URL for the full experience.
- To redeploy after future changes: `npm run build && npm run deploy` (no need to touch `vite.config.ts` again).
- The first deployment can take 1–2 minutes to appear; subsequent ones are faster.
