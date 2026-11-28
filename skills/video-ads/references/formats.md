# Formats

Platform specs change. Read each platform's current ad spec page before you deliver, and treat
the numbers here as starting points.

## Sizes

| Frame | Pixels | Where it runs |
|---|---|---|
| 9:16 vertical | 1080x1920 | Reels, Stories, TikTok, Shorts. Make this one first. |
| 4:5 portrait | 1080x1350 | feeds on most social apps |
| 1:1 square | 1080x1080 | feeds, some placements that refuse 4:5 |
| 16:9 wide | 1920x1080 | YouTube in-stream, web, desktop placements |

Deliver three: 9:16, one feed size (4:5 or 1:1, by platform), and 16:9 if the campaign runs on
YouTube or the web. 30 fps unless the source is 24 or 25, then keep the source rate.

## Safe zones on 9:16

The platform draws its own buttons over the picture. On a 1080x1920 frame, as a starting point:

- Keep text and faces out of roughly the top 250 px (account name, close button) and the bottom
  400 px (caption, call-to-action bar, music line).
- Keep text out of roughly the right 120 px (like, comment, share buttons).
- Keep the important text inside about x 90 to 918 and y 250 to 1500.
- Text at least about 30 px at 1080 wide; headlines much bigger. Check at 360 px width on a real
  phone or a scaled preview.

Lay out each size on its own. A 9:16 cut cropped to 16:9 loses the face; a 16:9 cut cropped to
9:16 loses the product. Move the type, re-frame the face, and re-check every safe zone.

## Lengths and shapes

| Kind | Length | Shape |
|---|---|---|
| Hook ad | 6 to 10 s | hook, one proof, call to action |
| Standard feed or Reel ad | 15 to 24 s | hook in 1.5 s, problem, the product doing it, one proof, closing card |
| Presenter ad | 15 to 30 s | presenter hook, product footage with cutaways, presenter close, closing card |
| UGC ad | 15 to 30 s | "phone video" open in a real place, the product on a real screen, a plain close |
| Funny spot | 20 to 30 s | see `ad-film-director` |
| Motion card | 5 to 8 s | one headline, the product in motion, the logo; a finished frame 0 |

## The closing card

- One line, the brand, one call to action, the address as plain text.
- No fake button drawn on the card: the platform adds its own.
- The payoff shot goes BEFORE the card. A joke after the card reads as a second ending.
- In a series, every ad ends on the same card so they read as one campaign.

## Frame 0

Frame 0 is the thumbnail in many feeds and the first thing a muted viewer sees. Make it a
finished frame: the hook text set, the face or product in place, no fade from black.

## Picture rules for every size

- Transitions are eased (a short dissolve, a push, a zoom-through), no white flashes.
- UI footage: full view first, a purposeful move to the control, the click, the result. Zoom
  evenly and never past native pixels. Never stretch, never upscale a low-resolution still, never
  play an action backward.
- Use the brand's current logo file only, from one known path, and check it is the newest one.
- Footage that fills the frame needs real detail: check a 100% crop of a fast-motion frame. A
  large file can hold an enlarged small video.
