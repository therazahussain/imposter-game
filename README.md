# Guess the Imposter

A pass-and-play party game for 3 to 12 players on one phone.

```bash
npm install
npm run dev                  # http://localhost:3000
npm run build && npm start   # production, use this to try it on a phone over Wi-Fi
npm test                     # game rules
```

- `src/lib/` holds the rules (`game.ts`), word packs (`words.ts`) and sound and confetti (`fx.ts`).
- `src/components/` holds one file per screen.
- Scores are saved in the browser.
