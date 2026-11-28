# YouTube thumbnails

## Sizes (check YouTube's own help page; limits change)

- Video thumbnail: 1280x720, 16:9, JPG or PNG, under 2 MB.
- Short cover: 1080x1920. Use a 1080p source for the face; a small frame blown up goes soft.
- It must read at sidebar size, about 168x94. Words at least about 12% of the frame height
  at 1280x720.
- Keep the bottom-right corner (about 160x60 at 1280x720) empty of anything that matters: the
  duration badge covers it.

## What tends to win

Study the outliers in your own niche: videos with many more views than the channel's usual.
Lay ten of them side by side and note what they share. In software and how-to niches, the
pattern that keeps showing up:

- **One idea.** The thumbnail and the title tell one story together. The words add to the
  title, never repeat it.
- **2 to 4 big words.** Heavy, capital, high contrast, with a dark stroke or a solid plate
  when they sit on a photo. One word can sit in a filled highlight box.
- **One face with a clear feeling, OR one big object.** An open-mouth or big-smile frame
  beats a flat talking frame. The face is the person who is in that video.
- **One logo people already know** when the video is about that tool.
- **One accent colour.** Most feeds are dark; one light option per set can stand out.
- **Loud over calm.** Soft gradients and thin serif type read as a brand ad next to outliers.

## Layout by video type

| Type | Layout | Face |
|---|---|---|
| Tutorial | face + tool logo + 2 to 3 words naming the result ("Bookings in 5 min") | the presenter in the video |
| Demo | face or the product moment + short verb words ("Book. Pay. Done.") | presenter |
| Explainer | one big object + promise words | none needed |
| Comparison | the two things side by side, a clear winner mark | optional |
| Short cover | 2 to 3 words in the top third, face in the middle, head about 50 to 60% down | presenter |

## Failure cases seen on real channels

- A plain mid-video frame of a form. Never ship a raw frame.
- Twenty videos in a series sharing the same frame and pose. Side by side, each must say
  which video it is.
- Burned-in captions coming along with a face cut-out. Cut above the caption line.
- Words running into the face or the logo. Fit words to the free width and height.
- Small chat text or interface text as the message. It vanishes at 168 px.
- An object stacked over the face. Face or object on a side, never both.
- A face cut-out with a dark halo on a lit ground. Clean the matte edge against that ground
  and check at 200%.
- A Short cover with the head parked at the bottom edge. Fade the cut-out's flat bottom on the
  chest, not the chin.

## The small-size test

1. Export the thumbnail.
2. Make a mock feed: your thumbnail at 168x94 among eight real thumbnails from the niche,
   on a dark and a light background.
3. Can you read the words? Can you tell what the video is in one second? Does it look different
   from its neighbours and from your own last five videos?
4. Look at it on a phone screen too.

```bash
ffmpeg -i thumb.png -vf scale=168:94 thumb-168.png
```

## A/B testing

- YouTube Studio offers a thumbnail test on many channels (check what yours shows). It runs
  several thumbnails at once and reports which got the most watch time.
- Change one thing per test (the words, or the face, or the colour). Two changes at once
  teach you nothing.
- Let the test finish. Early numbers on a small channel swing a lot.
- Write the result and the losing versions into the version log, so the next video starts
  from what won.

## Credits and rights

A face, logo, photo or font in a thumbnail needs the same licence check as video assets.
Use a tool's logo only as its brand rules allow (unchanged, not implying endorsement).
