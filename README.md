# Game Night

Party games on one phone. Pick one from the menu at `/`.

- **Guess the Imposter** (`/imposter`): pass-and-play, 3 to 12 players.
- **Charades** (`/charades`): phone on your forehead, tilt down to score, tilt up to skip. Free play, or team vs team with a random guesser each turn.

Phones only report tilt over **HTTPS** (or localhost). Over plain `http://<your-ip>` Charades falls back to buttons and swipes.

```bash
npm install
npm run dev                  # http://localhost:3000
npm run build && npm start   # production, use this to try it on a phone over Wi-Fi
npm test                     # game rules
```

- `src/lib/` holds the rules (`game.ts`, `charades.ts`), word packs (`words.ts`) and sound and confetti (`fx.ts`).
- `src/components/` holds one file per screen.
- Scores are saved in the browser.
