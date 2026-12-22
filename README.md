# scotteekoboni.github.io

Personal portfolio of Scott Guidoboni: a healthcare sales leader who builds AI sales tools with Claude.
Live at **https://scotteekoboni.github.io**.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | Portfolio homepage: hero, three tool case studies (BadgeScan, grant tracker, usage agent), five more tools, sales stories, about, contact |
| `data/projects.json` | **The growing list.** Sales stories and the five tools shown on the homepage come from this file |
| `tools/lead-capture/` | BadgeScan live demo: Claude reads a conference badge photo and leads are routed and exported by territory |
| `tools/sales-kit/` | Working versions of the other tools, with sample data. Runs in the browser; each tool takes CSV data. The usage agent there is a recreation with made-up accounts |
| `assets/` | Styles and screenshots |
| `squatDeploy/`, `legacy/` | Earlier projects (2020) |

## Add a new tool or story

Edit `data/projects.json`:

- **New tool:** build it in `tools/sales-kit/tools.js`, copy an entry in `"tools"` (name, tagline, when, problem, three steps, outcome), and save a 1000x620 screenshot at `assets/img/tools/<slug-of-name>.jpg`. The number and the "Email me for a demo" button are added automatically.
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
