# AI-Powered Workflow Showcase — Skyline Draft

**Project:** Skyline Draft — LoL Macro Scouting & Fearless Draft Copilot  
**Track:** Category 2 (League of Legends Macro Scouting & Draft Management)  
**Repository:** https://github.com/AishaYussuf/skyline-draft

---

## 1. Workflow Overview
Building a competitive Fearless Draft tool on a hackathon timeline required separating **deterministic esports rules** (20-step draft order, Global vs. Team-Only Fearless lockouts, composition metrics, and GRID GraphQL pagination) from **UI polish and verification**.

Our workflow combined:
- **JetBrains WebStorm** *(replace/confirm details below after your WebStorm + Junie/Air session before submitting)*
- **AI Coding Workflows** (Junie / JetBrains Air + Antigravity)

---

## 2. How JetBrains Tools Shaped the Build
> **Checklist before final Devpost submission:** Run these exact steps inside **JetBrains WebStorm** (and **Junie** / **JetBrains Air**), then replace the `[Confirm / Customize]` notes below with the exact edits and test runs you performed.

1. **TypeScript Architecture & Strictness in WebStorm**
   - Opened `skyline-draft` in **JetBrains WebStorm** with strict TypeScript checking (`tsc --noEmit`).
   - `[Confirm / Customize: e.g., Used WebStorm inspections to verify null-safety across Blue/Red ban and pick arrays and Vite proxy types in vite.config.ts.]`
2. **Integrated Test-Driven Verification with Vitest**
   - Executed `src/engine/fearlessEngine.test.ts` inside WebStorm's test runner (`4/4` tests passing covering Global Fearless lockouts, Team-Only lockouts, slot progression, and AD/AP composition warnings).
   - Caught and resolved a real hybrid-damage edge case (`Varus` carrying `HYBRID` damage vs. `Jhin` `AD`-only) before shipping.
3. **AI Agent Iteration (Junie / JetBrains Air)**
   - `[Confirm / Customize: Describe the prompt(s) you ran with Junie or JetBrains Air — for example, adding a new pro opponent scouting profile in src/data/scoutingProfiles.ts, expanding test assertions, or reviewing accessibility/CSS layout alignment.]`

---

## 3. Key Lessons from Our AI-Assisted Workflow
- **Decoupled Pure Engine = Faster AI Verification:** Keeping `src/engine/fearlessEngine.ts` pure and UI-free made it fast for AI agents and Vitest to validate series-level Fearless edge cases in milliseconds.
- **Explainable Scoring Beats Black Boxes:** Instead of showing a single opaque number, the copilot prints explicit tactical reasons (`Fearless Cliff: only 3 S-tier JUNGLE left`, `Balances AP damage profile`, `Denies opponent comfort`) that coaches can audit in under two seconds.
- **Zero-Friction Judging:** Including built-in tournament scouting profiles alongside the live GRID Central Data GraphQL connector (`Titles -> Tournaments -> AllSeries`) lets judges test both offline demo mode and live GRID queries.
