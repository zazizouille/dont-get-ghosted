# Don't Get Ghosted — Midnight in Paris

A zero-login, voice-driven interactive French dating/banter game built to test high-dopamine, Trojan-horse language learning.

Players have 5 turns with **Camille (26)** or **Théo (27)** in Le Marais. Sound like a textbook or step on classic French false-friend traps (*"Je suis très excité"*, *"Je suis plein"*, *"Tu me fais marcher"*) and watch their expression shift in real time before you get brutally ghosted.

---

## Local Development

```bash
npm install
npm run dev
```

### Regenerate French Voice Audio (optional)
All 46 voice clips are pre-generated via `edge-tts` (`fr-FR-DeniseNeural` and `fr-FR-HenriNeural`) directly from `src/data/frenchPack.ts`:

```bash
python3 scripts/generate_audio.py
```

### Production Build Check
```bash
npm run build
```

---

## Deploy Free to GitHub Pages (2 Minutes)

1. Push this repository to GitHub (branch `main`).
2. In your GitHub repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The included workflow `.github/workflows/deploy.yml` builds and publishes `dist/` automatically on every push to `main`.

### Optional Zero-Backend Waitlist & Analytics
- **Remote Email Capture:** Create a free form at [Formspree](https://formspree.io) or [Web3Forms](https://web3forms.com) and add its URL as a GitHub Actions Repository Secret named `VITE_WAITLIST_ENDPOINT` (or in `.env` locally). Without it, emails still save locally for testing.
- **Traffic & Funnel Analytics:** Paste your Umami/Plausible `<script>` tag into `index.html`. Events already wired in `src/utils/analytics.ts`:
  - `game_started`, `character_selected`, `hint_peeked`, `reply_selected`, `mic_teaser_clicked`, `round_completed`, `share_clicked`, `story_card_downloaded`, `unlock_9_clicked`, `waitlist_submitted`.
- **Inspect Local Test Stats:** Append `?stats=1` to the URL or click **Local Funnel Stats** at the bottom of the page.

---

## Scaling to Spanish, Danish, or More Dates
Every prompt, portrait path, audio path, and subtext lesson lives in `src/data/frenchPack.ts` following `src/types/game.ts`. To launch **Spanish (🇪🇸)** or **Danish (🇩🇰)**, duplicate that pack structure with translated lines and run `edge-tts` with `es-ES-*` / `da-DK-*` voices.

---

## 7-Day Viral Launch Playbook (9:16 Recording Ready)
Desktop renders inside a crisp `430px` phone frame—screen-record it directly for TikTok, Instagram Reels, and YouTube Shorts:

1. **Hook 1 (False-Friend Trap):** Record Camille Turn 2 -> tap *"Je suis très excité d'être ici avec vous ce soir"* -> capture her disgusted expression + *"Uh... 'very aroused'? Take a breath"* -> caption: *"POV: Duolingo taught you to say 'I'm excited' in French 💀"*
2. **Hook 2 (Fatal Ick Speedrun):** Record Camille Turn 4 -> tap *"Je suis très chaud"* -> instant ghosting -> caption: *"Trying not to get blocked by a Parisian AI in 30 seconds."*
3. **Hook 3 (Idiom Check):** Record Théo Turn 3 (*"Tu me fais marcher"*) -> tap the literal walking answer -> caption: *"Wait until you hear what 'tu me fais marcher' ACTUALLY means."*
4. **Validation Benchmarks (Days 3–7):**
   - Look for **>40% round completion**, **>10% click-through on `$9 Early Access`**, and **email signups / Story Card downloads**. Once validated, swap the modal for a Stripe Payment Link and ship the Montmartre, Madrid, and Copenhagen packs.
