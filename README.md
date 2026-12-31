<p align="center"><img src="assets/banner.jpg" alt="DevDad's Toolbox: free AI coding skills for Claude Code, Codex and Cursor" width="100%"></p>
<p align="center">
  <a href="https://github.com/DevDadTribe/toolbox/stargazers"><img src="https://img.shields.io/github/stars/DevDadTribe/toolbox?style=flat&label=stars&color=2563eb" alt="GitHub stars"></a>
  <a href="https://devtribe.ai/devdad#mcp"><img src="https://img.shields.io/badge/MCP-devtribe.ai%2Fmcp-111827" alt="DevDad MCP: devtribe.ai/mcp"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-4b5563" alt="License: AGPL-3.0"></a>
  <a href="https://www.skool.com/devdad"><img src="https://img.shields.io/badge/community-free%20on%20Skool-7c3aed" alt="Free DevDad community on Skool"></a>
</p>

# DevDad's Toolbox

Free skills for AI coding agents. They make Claude Code, Codex and Cursor plan before they
build, review their own work, and talk to you in plain English.

Every tool is a small Markdown file, plus a short script where a job needs one. No accounts, no
keys, no network calls you did not ask for. Built and used every day by DevDad at
[DevTribe Labs](https://devtribe.ai).

If a tool saves you an hour, give the repo a star. It is how more people find it.

## Add DevDad to any AI in one paste

The DevDad MCP is one address, `https://devtribe.ai/mcp`, that hands these skills to your AI.
No sign-in. It only reads: it never changes anything on your computer.

| Your AI | What to do |
|---|---|
| Claude Code | `claude mcp add --transport http devdad https://devtribe.ai/mcp`, then start a new session. |
| Codex | `codex mcp add devdad --url https://devtribe.ai/mcp`, then start a new task. |
| Cursor | Settings, then MCP, then add a server with the address above. |
| Claude or ChatGPT | Claude: Settings, Connectors, Add custom connector. ChatGPT: turn on developer mode, then add a connector. Paste the address. |

Then ask your AI: "Set me up like DevDad for video", or "Install the DevDad web design skill".
Coding agents save the skill files. Chat apps get the skill as instructions for that chat.

## What is in the box

### Thinking and code pack

| Tool | What it does | How to start it |
|---|---|---|
| `grilling` | Interviews you before the agent builds anything. Maps the work as a decision tree, asks numbered questions with a recommended answer each, and stops when nothing is left to guess. | starts on its own before big work |
| `grill` | Run a grilling interview on any topic, code or not. | `/toolbox:grill should we split this service?` |
| `council` | Three reviews of one plan or change from three different model families, each with a score out of 10, with a limit on review rounds. | `council on this plan` |
| `cross-model-review` | Dynamic independent code reviews: pick a reviewer from a different model family than the builder, sync one rule across agent start-up files and machines over SSH, configure T3 Code, and enforce it with a PR gate. | `set up cross-model reviews` |
| `code-smells` | Twelve named warning signs from Fowler's Refactoring, each with its fix. A shared word list for code review. | `check this diff for code smells` |
| `state-machine-audit` | Finds the hidden states in a screen (loading flags, null-as-state, flashes, dismissed notices) and turns each into a named state with one designed screen. | `audit the states on this screen` |
| `old-pr-verdict` | Says KEEP, REWORK or CLOSE for an old pull request before anyone spends time rebasing it. | `is this PR still needed?` |
| `bottom-line` | Turns the last wall of text into a 15-line decision brief: where we are, your decision, next steps, what is not checked. | `/toolbox:bottom-line` |
| `quick` | Fast answers with no padding. A number gives you exactly that many one-line bullets. | `/toolbox:quick 3 what changed` |
| `reply-receipt` | Ends every work reply with a short recap and a "safe to clear the chat" receipt. | starts on its own |
| `teach-and-trim` | A weekly loop that keeps your agent rules short: fold new lessons in, cut what is stale. | `run teach-and-trim` |
| `youtube-transcript` | Pulls a YouTube video's transcript so the agent can read and quote it. | `get the transcript of <link>` |
| `wordpress-client-project` | A step-by-step routine for fixing, auditing or updating a client's WordPress site. | `audit this WordPress site` |

### Design pack

<p align="center"><img src="assets/design-pack.jpg" alt="Three halo backgrounds from the ambient-effects tool: blue confetti, neon, and a heart" width="100%"></p>

| Tool | What it does | How to start it |
|---|---|---|
| `ambient-effects` | Animated backgrounds for a hero, sign-in screen or video: 73 halo looks (a soft light follows the mouse and lights dashes, dots, hearts, stars or colour waves), 14 glyph looks (gusts of light over tiny code characters, water rings, rain, flow strokes), and 119 ready-made mixes with our own footage. Gallery, screenshots, one-line mount, no libraries. | `put a halo background behind this hero` |
| `plate-effects` | A tilted plate of tiles behind a hero (hex, octagon, cubes, triangles, slants, capsules): the far side of the plate rises as one block under the mouse, and the page's headline is printed on the tiles and breaks along their edges. 15 looks, 2D canvas only. | `put a hex tile plate behind this headline` |
| `web-design` | Pages that look designed, not generated: read the design guide first, look at real examples, use free component libraries, check at phone and desktop width. | `redesign this landing page` |
| `motion-design` | One set of motion numbers for the site and the video: timing, curves, stagger, captions, sound, and a frame-by-frame review. | `animate this section` |
| `brief-builder` | Turns your description into a brief with checks the work must pass, then grades the result before showing it. | `write yourself a brief, then build it` |
| `app-structure` | New app pages and menu items that fit the shell, sign-in rules and scroll layout the app already has. | `add a settings page to this app` |
| `blender` | Renders your own 3D loops, stills and scroll sequences with Blender from the command line. | `render a glass logo loop in Blender` |
| `product-studio-lighting` | Lighting and materials for realistic 3D products: softbox reflections, shadows, review frames. | `make this 3D phone look real` |

### Writing pack

| Tool | What it does | How to start it |
|---|---|---|
| `anti-ai-slop-copy` | Keeps everything you publish from reading as machine-written: a measured dash budget, the banned words and "it's not X, it's Y" moves, and a check-then-rewrite loop that works where "don't sound like AI" prompts fail. | starts on its own before any writing job |
| `fable-voice` | Makes the agent report back like a sharp colleague: the result in line one, two options with a pick, plain bad news, NOT VERIFIED where it did not check. Every rule is counted from thousands of real agent replies, with the recipe to count your own. | `answer me in the fable voice` |
| `plain-email-copy` | Emails a busy person reads and acts on: grade 5 words, one small step per email, bold lines that tell the whole story. Built from a measured study of a top funnel company's new-user emails, with a script that scores your draft. | `write a day 1 welcome email for my app` |

### Writing (borrowed with credit)

| Tool | What it does |
|---|---|
| `writing-fragments` | Writing, first phase: interviews you and collects raw notes into one file. |
| `writing-shape` | Writing, second phase: shapes the notes into an article, one paragraph at a time. |

### Video pack

| Tool | What it does | How to start it |
|---|---|---|
| `video-brief-script-shots` | Turns a video idea into a brief, a script and a shot list before anything is recorded or paid for. Every line the viewer hears gets a real shot that shows it. Includes a checker for the production file. | `plan a 2 minute setup video for my app` |
| `long-tutorial-pipeline` | Makes a long software tutorial end to end: real app captures at full sharpness, smooth zooms, private data hidden, a new version for every change. | `make a tutorial for my app's onboarding` |
| `narration-and-presenter` | One AI voice for the whole film, with pronunciation and drop-out checks, then an AI presenter lip-synced to that exact audio. | `add a narrator to this video` |
| `captions-and-chapters` | Captions and YouTube chapters built from the final cut, never the draft, with scripts that write SRT, VTT and chapter lines. | `add captions and chapters to this video` |
| `stock-music-thumbnails` | Licensed music and B-roll with a credits file, music that sits under a voice, and thumbnails that get clicked. | `pick music and a thumbnail for this video` |
| `video-ads` | Short paid social ads in three sizes: a hook in the first second and a half, presenter or UGC or narrator, burned-in captions, a loud enough master. | `make a 20 second Reels ad for my app` |
| `ad-film-director` | Funny, cinematic AI ad films with a narrator, timed shot packs, sound and a cost check that runs before any paid clip. | `make a funny commercial for my app` |
| `review-and-publish` | A review page for every round, an encode check, approval before any paid or public step, then proof that the published file really plays. | `get this video ready to publish` |
| `blucaster-video-studio` | The front door for any video made with BluCaster and your own AI agent: quick share videos, tutorials, training, AI presenters, UGC ads, YouTube edits, fixing old videos, live. Connects your agent to BluCaster, picks the recipe and calls the other video tools. | `use BluCaster to make a tutorial for my app` |
| `youtube-edit` | Edits solo talking heads, podcasts, interviews, and multi-camera webinars into a finished YouTube video and Shorts, on your Mac: stream probe for VFR and frame-rate mismatches, best take of each line, multi-camera sync with a hard per-stream lip-sync gate, local transcript, graphics on the spoken word, Shorts that follow faces, chapters, and loudness. Stops three times for you to check, never uploads. First run: `bash <skill>/scripts/install.sh --plan` (about 4.5 GB, Apple silicon). | `edit my YouTube video` |

### Output styles (Claude Code)

| Style | What it does |
|---|---|
| `ELI5` | Plain words, short sentences. Says NOT VERIFIED instead of guessing, then goes and checks. |
| `answer-first` | The result in sentence one, one recommendation, no running commentary. |

### Install guide

The page [devtribe.ai/toolbox](https://devtribe.ai/toolbox) has the install guide for each pack.

## Install

### Claude Code

```text
/plugin marketplace add DevDadTribe/toolbox
/plugin install toolbox@devdad-toolbox
```

From a terminal: `claude plugin marketplace add DevDadTribe/toolbox`, then
`claude plugin install toolbox@devdad-toolbox`. Tools load in the next session. To use an output
style, restart Claude Code and pick it in `/output-style`.

### Codex

```bash
git clone https://github.com/DevDadTribe/toolbox
codex plugin marketplace add "$PWD/toolbox"
codex plugin add toolbox@devdad-toolbox
```

Start a new task so the tools load. Output styles are a Claude Code feature.

### Cursor, or no plugin system

Copy `skills/<name>/` into `~/.claude/skills/` (Claude Code), `.agents/skills/` in your repo
(Codex), or your editor's rules folder (Cursor). Copy `output-styles/*.md` into
`~/.claude/output-styles/`.

## Check the pack

```bash
npm test                                   # secret scan, structure, notices
npm run made-by                            # rewrite the "Made by" section from devtribe.ai/products.json
claude plugin validate . --strict
claude plugin validate .claude-plugin/plugin.json --strict
```

## License

Our own tools are free under the GNU Affero General Public License v3.0 or later
([`LICENSE`](LICENSE)). Use them, change them, share them. If you build them into a product or
service you offer to others, you must publish your changes under the same license and keep the
credit.

The borrowed tools keep their own MIT license and credit. See
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). Each file names its license in its own
header.

## Brand

The metallic DevDad logo is rendered in Blender from [`assets/brand/logo3d.py`](assets/brand/logo3d.py).
The logo files in `assets/brand/` are for linking to this project, not for passing off your own.

<!-- made-by:start (written by scripts/made-by.mjs from devtribe.ai/products.json; do not edit by hand) -->
## Made by the people behind these tools

DevDad builds these tools at [DevTribe Labs](https://devtribe.ai), and we use them every day to
make our own products:

- **[iBluSend](https://iblusend.com/pricing?utm_source=devtribe&utm_medium=toolbox_readme&utm_campaign=toolbox)**: Text leads in blue bubbles from your own iPhones and Macs, inside HighLevel or your CRM. Plans from $39/month.
- **[iBluDev](https://ibludev.com/?utm_source=devtribe&utm_medium=toolbox_readme&utm_campaign=toolbox)**: Describe a website or app and iBluDev builds it while you watch. Plans from $29 a month.
- **[BluScriber](https://bluscriber.com/?utm_source=devtribe&utm_medium=toolbox_readme&utm_campaign=toolbox)**: Talk instead of type. BluScriber turns what you say into text on your iPhone and your Mac. Dictation is free, with no ads.
- **[BluCaster](https://blucaster.com/?utm_source=devtribe&utm_medium=toolbox_readme&utm_campaign=toolbox)**: Record your screen and camera, then let Claude, Codex or Grok Build edit, caption and share the video. $19/month or $149/year.

<!-- made-by:end -->

## More

- Free extras, install walkthroughs and new tools first: [devtribe.ai/toolbox](https://devtribe.ai/toolbox)
- Found a problem? [Open an issue](https://github.com/DevDadTribe/toolbox/issues).
