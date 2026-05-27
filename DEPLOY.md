# Deploy Poll Studio with Vercel and Supabase

## 1. Create the Supabase database

1. Create a project at https://supabase.com.
2. Open **SQL Editor**.
3. Paste and run the SQL from `supabase/schema.sql`.
4. Open **Project Settings** > **API**.
5. Copy:
   - Project URL
   - `service_role` secret key

Keep the `service_role` key private. It belongs only in Vercel environment variables.

## 2. Push this folder to GitHub

Create a GitHub repo, then push this project folder.

## 3. Import the repo in Vercel

1. Go to https://vercel.com/new.
2. Import the GitHub repo.
3. Framework preset can stay **Other**.
4. Add these environment variables:
   - `SUPABASE_URL`: your Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: your Supabase service role key
5. Deploy.

## 4. Share the Vercel URL

After deploy, open the production URL from Vercel. Everyone who opens that URL uses the same Supabase-backed poll.

## Notes

- The browser never receives the Supabase service role key.
- The API routes are `api/state.mjs` and `api/reset.mjs`.
- The mobile app still lives in `index.html`.
