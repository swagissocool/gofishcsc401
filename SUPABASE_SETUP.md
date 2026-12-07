# Finish GitHub login and saved scores

The Go Fish app supports guest play and optional GitHub sign-in through Supabase Auth.
Game scores are saved in a private table protected by Row Level Security (RLS).
**The feature is not live until the following setup is completed.**

## 1. Create the Supabase project

Create a project in the intended organization at https://supabase.com/dashboard.
Use the free plan if available and appropriate; check any displayed charges before approving.
In the SQL Editor, run [game_results.sql](supabase/game_results.sql).
If working through the connected Supabase integration, the table can instead be created with a migration.

## 2. Add a GitHub OAuth app

Open https://github.com/settings/developers and choose **OAuth Apps > New OAuth App**.

- **Application name:** Go Fish CSC 401
- **Homepage URL:** https://swagissocool.github.io/gofishcsc401/
- **Authorization callback URL:** https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback

Replace YOUR_PROJECT_REF with the reference from your actual Supabase project URL.
Create a client secret on GitHub. **Put the GitHub Client ID and Client Secret in
Supabase Dashboard > Authentication > Sign In / Providers > GitHub.**
Do not commit the client secret to this repository or put it in GitHub Pages environment variables.

## 3. Configure redirect URLs in Supabase

In **Supabase Dashboard > Authentication > URL Configuration**, set:

- **Site URL:** https://swagissocool.github.io/gofishcsc401/
- **Redirect URL:** https://swagissocool.github.io/gofishcsc401/

If you also develop locally, add http://localhost:5173/ as an allowed redirect URL.

## 4. Add public browser configuration to GitHub Actions

In your GitHub repository, go to **Settings > Secrets and variables > Actions > Variables**
and add these two **repository variables**:

- `VITE_SUPABASE_URL`: your project URL, such as `https://YOUR_PROJECT_REF.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY`: your Supabase publishable API key (begins `sb_publishable_`).

The deployment workflow already passes these into Vite's build.
The publishable key is designed to be exposed in browser code; a **secret key /
service_role key must never** be used here.

For local development, copy `.env.example` to `.env.local` and fill in the public values.
Then run `npm install` and `npm run dev`.

## 5. Rebuild and verify

Push a commit or manually run the GitHub Pages deploy workflow under **Actions**.
Open https://swagissocool.github.io/gofishcsc401/ and verify:

1. Guest play still works.
2. **Sign in with GitHub** redirects to GitHub and returns to the game.
3. The account name and **Sign out** appear.
4. Finish a game and look for **Result saved to your account!**.
5. Refresh the page and verify the saved totals still show.
6. Sign out and verify account statistics disappear.

Only authenticated players can select or insert their own results. The results are
client-submitted and suitable for personal statistics, not a cheat-proof public leaderboard.
