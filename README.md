# scotteekoboni.github.io

Personal portfolio of Scott Guidoboni: a healthcare sales leader who builds AI sales tools with Claude.
Live at **https://scotteekoboni.github.io**.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | Portfolio homepage: hero, two tool case studies (BadgeScan, grant tracker), sales stories, ideas, about, contact |
| `data/projects.json` | **The growing list.** Sales stories and ideas shown on the homepage come from this file |
| `tools/lead-capture/` | BadgeScan live demo: Claude reads a conference badge photo and leads are routed and exported by territory |
| `tools/concepts/` | Concept screens for each idea (fictional data). Screenshots of them live in `assets/img/concepts/` |
| `assets/` | Styles and screenshots |
| `squatDeploy/`, `legacy/` | Earlier projects (2020) |

## Add a new idea or tool

Edit `data/projects.json`:

- **New idea:** copy any entry in `"ideas"` and change the text. `group` is one of: Find pipeline, Move deals, Help buyers buy, Job search (a new group name creates a new section). Each idea gets an "Email me for a demo" button automatically, and the headline count updates itself. Add its screen as a `<section class="shot" id="<slug-of-name>">` in `tools/concepts/index.html` and a matching screenshot at `assets/img/concepts/<slug-of-name>.jpg` (1200x700).
- **New story:** copy an entry in `"stories"` (company, title, situation, action, result).

Commit to `master` and GitHub Pages republishes in about a minute.

## Visitor and click tracking

The site uses [GoatCounter](https://www.goatcounter.com) (free, no cookies, no banner needed). The site code is `scottguidoboni`, set in the `<script data-goatcounter=...>` tag in `index.html` and `tools/lead-capture/index.html`.

- **Dashboard:** https://scottguidoboni.goatcounter.com shows visits per page, referrers, country, browser and screen size.
- **Clicks:** any element with `data-track="name"` is counted as an event named `click/name` (for example `click/demo-request-grant-tracker`). Demo usage shows up as `demo/...` (sample badge, save lead, export).
- **Know who it was:** send links with `?ref=` on the end, such as `https://scotteekoboni.github.io/?ref=acme-recruiter`. The ref shows up as the referrer in the dashboard.

## BadgeScan demo notes

- **Demo mode** (the default) uses fictional sample badges and simulated extraction, so no key is needed.
- **Live mode:** a visitor pastes their own Anthropic API key. It stays in their browser and calls the Claude API directly (model `claude-haiku-5-5`) with structured JSON output.
- The production version was built for Limbs & Things. This is a clean rebuild with no company code or data.

## Preview locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```
