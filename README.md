# Skyline Draft — Cloud9 LoL Macro Scouting & Fearless Draft Copilot

**Category 2 Submission — Cloud9 × JetBrains: Sky's The Limit Hackathon 2026**

Skyline Draft is a real-time **League of Legends Macro Scouting & Fearless Draft Copilot** built for coaching staffs preparing for and adapting inside **Best-of-3 / Best-of-5 Fearless Draft** series.

## Why Skyline Draft?
Fearless Draft fundamentally changes series preparation: once a champion is picked in Game 1, it is locked out for the remainder of the series. By Game 3–5, teams hit **role scarcity cliffs** and **player pool pinches** that static spreadsheets cannot track mid-draft.

Skyline Draft solves this with:
1. **Series-Aware Fearless Lockout Engine (`BO3` & `BO5`)**
   - Supports **Global Fearless (Tier 1 standard)** and **Team-Only Fearless** modes.
   - Automatically locks champions picked in prior games and detects **S-Tier Role Scarcity Cliffs** per lane.
2. **Real-Time AI Draft & Macro Copilot**
   - Evaluates Blue and Red compositions across 5 macro axes: **Engage, Frontline, Early Priority, Late Scaling, and Objective Control**, plus **AD/AP damage split** alerts.
   - Ranks top ban/pick recommendations for the exact active draft slot (`BB1`–`R5`) by combining composition gaps, opponent comfort threats, and Fearless scarcity.
3. **Opponent Macro Scouting Matrix + GRID Central Data GraphQL Connector**
   - Built-in **GRID Central Data GraphQL** client (`Titles -> Tournaments -> AllSeries`) via `/api/grid` Vite proxy or custom endpoint.
   - Pre-loaded with tournament scouting presets so coaches and judges can test immediately with zero API setup, including **Fearless Vulnerability** risk scoring per lane and **Signature Combo** tracking.
4. **1-Click Coach Scouting Brief Export**
   - Generates a structured Markdown huddle brief (`Export Coach Brief`) ready to copy or download between games.

---

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL shown by Vite (default `http://localhost:5173`), click **"Load Demo Bo5 (Game 3)"** in the header to jump straight into a mid-series Fearless Draft with 20 locked champions, or click **"GRID Data API"** to connect your hackathon GRID key.

### Connecting Live GRID Central Data
1. Copy `.env.example` to `.env` and add your hackathon GRID key:
   ```env
   GRID_API_KEY=your_grid_api_key_here
   ```
2. Or enter your key directly in the **GRID Data API** modal in the UI (never persisted to disk).

### Verification Commands
```bash
npm run typecheck
npm test
npm run build
```

---

## JetBrains Workflow & Submission Checklist (IMPORTANT Before Submitting!)

Stage 1 judging requires that your project is **built or significantly updated using at least one JetBrains tool** (WebStorm, IntelliJ IDEA, PyCharm, Rider, DataGrip, JetBrains Air, or Junie):

1. **Redeem your free hackathon JetBrains All Products Pack + AI Ultimate trial code** from your registration email.
2. **Open this folder (`c9-fearless-copilot`) in JetBrains WebStorm** (or IntelliJ IDEA).
3. Use **WebStorm + Junie / JetBrains AI Assistant** to:
   - Run the Vitest suite (`src/engine/fearlessEngine.test.ts`) from WebStorm's built-in test runner.
   - Inspect TypeScript types / refactor or customize a scouting profile or macro weight.
   - Capture screenshots / short screen recording of your WebStorm + AI workflow for your **< 3-minute Devpost demo video** and write-up (this also enters you for the **\$1,000 Best AI-Powered Workflow Story** bonus prize!).
4. Push to a **public GitHub repository** (MIT `LICENSE` is already included).
5. Submit on `cloud9.devpost.com` before **January 12, 2027 (11:00 AM PT)**.

---

## Riot Games IP Compliance
All role emblems and champion badges in Skyline Draft are **original geometric vector assets** (`src/components/RoleBadge.tsx`) with zero copyrighted Riot Games artwork or logos.

## License
MIT License — see [LICENSE](./LICENSE).
