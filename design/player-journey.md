# Player Journey & End-to-End UX Flow (`design/player-journey.md`)

- **Last Updated:** 2026-12-17
- **Branch / Stage:** `studio/phase-2` (`Systems Design`)
- **Upstream References:** [game-concept.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-concept.md), [game-pillars.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-pillars.md), [art-bible.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/art/art-bible.md), [loading-entry-ux-spec.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/ux/loading-entry-ux-spec.md)

---

## 1. End-to-End Journey Flow Map

```mermaid
flowchart TD
    Launch["App Tap / Launch (0ms .kc-splash)"] --> Boot["LoadingEntryScreen (M1-M5 Real Progress)"]
    Boot -->|Corrupt JSON / Update| RecGate["Safe Recovery Card (Backup Preserved)"]
    Boot -->|EEA/UK Consent Required| UmpGate["Non-Modal Privacy Explain + Google UMP"]
    Boot -->|100% Normal Completion (Auto-Enter PROP-09)| Home["HomeScreen (Single Primary Play Focus)"]
    UmpGate --> Home
    RecGate -->|Start Fresh Safely / Retry| Home

    Home -->|FTUE (totalRuns == 0)| First60["Guided 3-Move Interactive First Match (<60s)"]
    Home -->|Classic / Adventure| Solo["PlayArena (8x8 S_3 Fair Waves + 12x Fever)"]
    Home -->|1v1 VS| VsQueue["VS Radar Screen (Real Live Presence)"]

    First60 -->|"1st Clear Euphoria + Trophy Reward"| Home
    VsQueue -->|Live Human Found <3.5s| VsMatch["Shared-Seed Live 1v1 Match"]
    VsQueue -->|3.5s Timeout + Cancelable 1s Notice| VsBot["Honest Bot Training Match (BOT RAKİP)"]

    Solo -->|Out of Moves (Delayed 1100ms Reveal + Bottom Sheet)| EndSolo["Lose / Continue (1/run Classic Revive Ad or Replay)"]
    VsMatch --> EndVs["Match End Screen (MMR + Trophy + 720x900 Share Card)"]
    VsBot --> EndVs

    EndSolo -->|"1-Tap Play Again / Home"| Home
    EndVs -->|"1-Tap Rematch / Home"| Home
    Home -->|Progressive Disclosure| Meta["Daily Hub (Runs>=1), Lucky Wheel (Runs>=2), Shop, Clubs, Pass"]
```

---

## 2. First 5 Minutes & Onboarding (Zero Text Wall)

1. **`0ms → <= 1.2s` Boot Arrival (`PROP-09` Locked Resolution):**
   - `index.html` `.kc-splash` hands off seamlessly (`#0b132b`/`#1c3582`, `Baloo 2` + `Nunito` preloaded) to `LoadingEntryScreen` tracking `M1..M5` milestones.
   - **Open Question #1 Resolution (`PROP-09 — [PROPOSED FOR USER APPROVAL]`):** Normal launches **auto-enter `HomeScreen`** immediately upon `100%` completion (`220ms` cross-fade, or `0ms` under `prefers-reduced-motion` after `250ms` visual reveal). Zero forced account creation (`Guest` play starts automatically; Play Games link remains optional in Settings/Profile). An explicit `PLAY NOW / Devam Et` CTA appears on `LoadingEntryScreen` **only** if the user opens the Language Picker or resolves a UMP/Recovery gate.
2. **First `60` Seconds (Playable Tutorial — Pillar 1 & 2):**
   - New profiles (`tutorialCompleted === false`) skip wordy multi-page manuals: an interactive guided board places 2–3 starter shapes with glowing valid ghost previews and teaches a `1`-line clear + cross-clear highlight inside `60` seconds.
   - Level 1 (*İlk Kıvılcım*, `99.5%` clear rate in `8.8` mean moves per `adventureSim`) guarantees an immediate win celebration, first Trophy payout (`🏆`), and first Adventure Star (`★`) without friction.

---

## 3. Progressive Disclosure & Home Screen Cleanliness

To enforce Pillar 4 (*Zero stacked startup popups*) and prevent Week-1 cognitive overload (`H-05`), features unlock gradually across early sessions without interrupting `HomeScreen`'s primary `"HEMEN OYNA"` call-to-action:
- **Run `0` (Cold Launch):** Clean 3-tier Home CTA + Adventure Lv 1 entry + Profile/Settings **only** (Piggy Bank, Daily Hub, Wheel, Shop, Clubs hidden; zero promotional popup stacking).
- **Run `>= 1`:** Daily Login Streak + 3 Daily Quests (`HomeWhisperBadge` when claimable).
- **Run `>= 2`:** 1v1 VS Arena + Kubo Pass (`unlockWheelAndPass` baseline split cleanly).
- **Run `>= 3` / Day 2:** Lucky Wheel (`1` free daily spin), Storefront (`ShopScreen`, with `"Kubo Pass'te Mevcut"` badges on Pass cosmetics), and Piggy Bank (`totalRuns >= 3`).
- **Run `>= 5` / Day 3:** Daily Tournament (`Günün Masası`), Live Events (`Sıralama Dışı Etkinlik` badge), and Clubs & Global/Weekly Leaderboards.

---

## 4. Key Screen States, Friction & Recovery Loops

| Journey Moment | Target Behavior | Guardrail / Beta Feedback Fix |
|---|---|---|
| **Loss / Out-of-Moves (`PlayArena`)** | Wait `~1,100ms` so the player clearly sees *why* no tray piece fits on the final board; open a **dismissible bottom Continue/Lose card** (`classic_revive` `applyRoyalShockRevive` 1/run option or clean Loss tally). | Directly resolves Beta Feedback #38 (*"kaybetme ekranı çok hızlı geliyor, çarpıya tıklayıp son hâlini görelim"*). |
| **1v1 VS Queue -> Bot (`3.5s`)** | Show real server `livePresence.onlineByTier`; if no live match after `3.5s`, display clear `"Canlı Rakip Bulunamadı — Bot Antrenmanı"` transition notice (`~1s` with Cancel) before launching `BOT RAKİP`. | Enforces Pillar 3 honesty (`PROP-03`). |
| **Offline Boot / Unreachable API** | `LoadingEntryScreen` reaches `100%` within budget using local fonts, active `.webp` theme, and `localStorage` profile (`M4/M5` non-blocking). | Classic & Adventure work 100% offline; VS displays clean `"Çevrimdışı — Bot Antrenmanı"` status. |
| **Corrupt Local Save** | Quarantine malformed JSON into `kuboclash_profile_corrupt_backup_v1` and prompt non-destructively (`Retry Load` / `Start Fresh Safely`). | Never silently wipes progress on parse failure (`loading-entry-ux-spec.md` §15 #4). |
| **Match End (`720×900` Share Card)** | Renders inside `<= 300ms`; shows exact MMR delta (`+10..+39` win / `0.8×` close-loss cushion), honest `BOT RAKİP` tag, 1-tap `Rövanş`, and shareable PNG card (`ShareScoreCard`). | Zero forced post-match interstitials. |
