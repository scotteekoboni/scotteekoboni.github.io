# scotteekoboni.github.io

Personal portfolio of Scott Guidoboni: a healthcare sales leader who builds AI sales tools with Claude.
Live at **https://scotteekoboni.github.io**.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | Portfolio homepage: hero, BadgeScan case study, tools, ideas, about, contact |
| `data/projects.json` | **The growing list.** Tools and ideas shown on the homepage come from this file |
| `tools/lead-capture/` | BadgeScan live demo: Claude reads a conference badge photo and leads are routed and exported by territory |
| `assets/` | Styles and screenshots |
| `squatDeploy/`, `legacy/` | Earlier projects (2020) |

## Add a new idea or tool

Edit `data/projects.json`:

- **New idea:** copy any entry in `"ideas"` and change the text. Set `status` to `idea`, `building` or `live`.
- **Idea shipped:** move it into `"tools"` and add `links` (for example to a demo under `tools/<name>/`).

Commit to `master` and GitHub Pages republishes in about a minute.

## BadgeScan demo notes

- **Demo mode** (the default) uses fictional sample badges and simulated extraction, so no key is needed.
- **Live mode:** a visitor pastes their own Anthropic API key. It stays in their browser and calls the Claude API directly (model `claude-haiku-5-5`) with structured JSON output.
- The production version was built for Limbs & Things. This is a clean rebuild with no company code or data.

## Preview locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```
