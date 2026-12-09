# Logger

A free, open-source alternative to the Strong app. Log your lifts, track your history, hit PRs.

**Open it:** https://cosmicai-63.github.io/Logger/

<!-- Screenshots + demo video go here -->

## Put it on your iPhone

Logger is a web app that works like a real app once it's on your home screen.

1. Open the link above in **Safari** (it has to be Safari).
2. Tap the **Share** button (the square with the arrow).
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**.

Now open Logger from your home screen. It runs full-screen like any other app.

## What it does

- Reusable workout templates
- Last workout's numbers shown as you log each set
- Warm-up, drop and failure sets
- Rest timer
- PRs after every workout
- ~90 built-in exercises, plus your own
- Import your history from Strong (CSV export)
- Data stays on your phone. Sign in with Google if you want a backup.

## Run it yourself

```bash
npm install
npm run dev
```

Cloud backup uses Supabase: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to a `.env.local` file.

## License

[MIT](LICENSE)
