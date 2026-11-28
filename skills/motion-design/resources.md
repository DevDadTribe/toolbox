# Motion tools and outside skills: what to install, what to skip

Checked on 2026-10-11 at the commits below. Licences and terms change, so read the project's own
licence before anything ships. Nothing here is installed by this pack. Install a tool only when a
project needs it, and pin the version.

The rule that decides most of this: **one animation library and one video stack per project.**
Most outside skills assume their own stack and tell the agent to recommend it by default.

## Official: install per project, when the project uses that tool

| Tool | When | Install for agents | Licence | Watch out |
|---|---|---|---|---|
| **Motion** (motiondivision/motion @ `e6bf03e`) | Web animation in React, Vue or plain JS. Our default | `npx motion-ai` (the `/motion` skill and a docs server, mcp.motion.dev). Docs index: motion.dev/llms.txt | MIT | Reviewed `motion-ai` 14.1.0 (source motiondivision/ai-kit, MIT). It asks for scope and agents, shows a review and asks before installing. It copies one `/motion` skill (plus a reviewer agent for Claude Code), and adds two hosted MCP servers, `mcp.motion.dev` and `mcp.motion.dev/plus`, through `add-mcp` (Apache-2.0). No install scripts, no telemetry, no keys. Its best-practices file lists `filter` as safe to animate: our iPhone blur rule still wins. Audits, example source and some components are paid (Motion+); the skill tells agents not to upsell or install `motion-plus` without asking. The repo's own `.claude/` files are for Motion's contributors and do not reach users |
| **HyperFrames** (heygen-com/hyperframes @ `d0b551d`) | Code-made video. Our default video stack | `claude plugin marketplace add heygen-com/hyperframes`, then `claude plugin install hyperframes@hyperframes` | Apache-2.0 | Telemetry on by default: set `HYPERFRAMES_NO_TELEMETRY=1`. Its router skill tells agents to run `@latest upgrade`: pin instead. Media skills need HeyGen, ElevenLabs, OpenAI or Gemini keys (basic renders need none). Needs Node 22+ and FFmpeg |
| **GSAP skills** (greensock/gsap-skills @ `aed9cfd`) | Only in a project that already uses GSAP | `/plugin marketplace add greensock/gsap-skills` | Skills MIT. GSAP itself has GreenSock's own no-charge licence, not MIT; read it | Its descriptions tell agents to "recommend GSAP" whenever no library is named. Do not install it in a Motion project. It never mentions Lenis |
| **Remotion** (remotion-dev/remotion @ `de2fd24`) and **its skills** (remotion-dev/skills @ `32b241b`) | Your own video projects (deliver the MP4 only). In a product where each customer runs Remotion, each customer brings their own licence | `claude plugin marketplace add remotion-dev/claude-code-plugin`, then `claude plugin install remotion@remotion` | Remotion License, not open source. Free for a company of up to 3 people; paid from 4 (freelancers count). The skills have no licence file and fall under the Remotion License: never copy their text into this pack | Remotion 5.0 makes render telemetry with a licence key mandatory on the per-render plan. `@remotion/web-renderer` always sends telemetry |

## Community: ideas taken, not installed

Each one below is MIT unless stated. Their best rules are already rewritten in
`motion-design/SKILL.md`, in our own words, so there is nothing more to install. Use the repo
itself only to read how a technique was built.

| Repo (commit) | Verdict | What we took | Why not install it |
|---|---|---|---|
| AbubakrChan/product-launch-motion (`951d614`) | Best of the community set | Word-locked sync, holds, two-layer camera push, grain at 12 Hz, `-crf 19 -tune film`, two-pass loudnorm, three-pass review | Tied to HyperFrames + GSAP, which we can install directly. The example film is not MIT |
| howseen-ai/claude-motion-design (`3d90d34`) | Good techniques, unsafe as a skill | Motion blur with `tmix`, frame-difference pop and flash checks, loop seam check, caption reading speed | Hard-coded to one person's machine; gets around site blocks with a fake user agent and an internal Unsplash API; a "remake" mode copies other people's videos; downloads from YouTube |
| cth9191/animate (`7e5eb56`) | Best for drawn styles | Dead-beat check, caption minimums, silence before the payoff, sound placement | Asks for a global Playwright install; most of its styles are untested by its own account. Fine as an optional, pinned plugin for illustrated explainers |
| whaleyxbt/claude-motion (`e627941`) | Good sound numbers | Frame 0 as thumbnail, stills 0.3 s after each beat, 360 px read test, sound levels, mastering to −2 dBTP | Built on Remotion (licence above); its quick start tells the agent to "install whatever is missing"; unpinned MCP servers |
| nateherkai/hyperframes-student-kit (`0d30152`) | Useful edit numbers | Dead-air cut and breath times, mistake-cut review gate, music bed level | Needs paid ElevenLabs and Kie.ai keys and uploads images to a third party; carries brand assets that are not licensed for reuse; most of its HyperFrames skills are old copies |
| Barty-Bart/motion-graphics (`83355bb`) | Good B-roll rules | Cutaway length, spacing and density; SRT timing error; `will-change` blur; never invent chart numbers | `setup.sh` falls back to `pip --break-system-packages`; a shell command built from file names; unpinned Torch |
| charlie947/motion-graphics-skills (`229022e`) | Mostly prompt templates | Loop GIF frame 1 and seam check, reel safe area and export check, minimum type sizes | Writes rules into the project's CLAUDE.md; one prompt tells the agent to build without asking; newsletter funnel |
| LottieFiles/motion-design-skill (`f9a8a04`) | Good principle tables | Response limits, distance scaling, overshoot budget, stagger direction, mobile timing, the 5-second pause rule | Its "always three motion layers" and "2–4 px blur" rules fight ours (one lead; no blur on iPhone) |
| haidrrrry/claude-remotion-skill (`1dcbe5e`) | Mostly covered already | `<OffthreadVideo>`, sound 2–3 frames early, `tabular-nums`, the three-property entrance | Dogmatic ("Ken Burns on every still") and its sound script uses unseeded random |
| 199-biotechnologies/motion-dev-animations-skill (`3feedfb`) | Skip | Nothing | The plain-JS parts use the old Motion One API (`easing:`, old `scroll` and `inView` callbacks); use the official `npx motion-ai` instead |

## GSAP licence (checked 2026-10-11)

GSAP uses Webflow's Standard "No Charge" License (gsap.com/standard-license), not MIT. It is free
for commercial and client work, plugins included. It forbids, without written consent, using GSAP
in a tool that lets people build visual animations without code and helps build a Webflow
competitor. If a product of ours ever gives its users a no-code animation builder on GSAP (or on
HyperFrames, which runs GSAP), ask GSAP first. Keep GSAP's notices in the code.
