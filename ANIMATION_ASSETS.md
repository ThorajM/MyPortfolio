# Preparing the portrait pull

The hero, scroll transition and About section share the transparent crossed-arms photograph in `assets/images/thoraj-cutout.webp`. The original `assets/images/profile.png` is intact. The page uses the cutout for the Human, Data and Scan views and the still-image pull. See [the portrait guide](HERO_ANIMATION.md) for sizing, sampling and timing.

## Capture

For animated hand movement, supply one continuous recording with a transparent background, or a sequence of transparent WebP files. No audio or browser video player is needed.

* Lock the camera at eye level, facing straight ahead. Match the existing dark jacket, lighting, angle, eye line and folded arms for the first and last poses.
* Frame from the waist up. Leave room above the head for both hands and on either side for the elbows. Keep the same framing through the take. A 4:5 composition at 1600 × 2000 or higher is a good source. Keep the face near the centre and avoid cropping the hands.
* Try seven seconds at 30 fps. Hold the starting pose, uncross your arms, look down and lean toward a low horizontal mark. Grip it with both hands, lift it evenly over your head, release and settle back into the opening pose. Use marks outside the camera view to guide the hands.
* Shoot against an evenly lit green screen or record a separate clean background plate. Key the green or use a tracked subject mask in a video editor. Refine the matte around hair, fingers and the gaps between the arms. Check the alpha over both cream and black. Export straight alpha using ProRes 4444, QuickTime Animation or an RGBA image sequence. Ordinary opaque camera footage needs this matting step first.

### Optional image-to-video prompt

Use the original crossed-arms photograph in `assets/images/profile.png` as an identity and pose reference. Allow extra space above the head when framing the shot. The website draws the paper and the moving lines.

> Create one continuous seven-second studio shot of the person in my reference portrait. Preserve my face, hair, natural skin texture, black blazer, T-shirt and lighting throughout. Frame me waist-up against a plain, evenly lit backdrop. Lock the camera at eye level. Leave enough space to see both hands above my head. Start with my arms folded and eyes on the camera. After one second, uncross my arms, look down and lean forward slightly. At two seconds, curl both hands around an invisible horizontal edge at waist height, shoulder-width apart. Lift both hands together with steady effort until the edge is above my head at five seconds. Open my fingers to release, lower my arms and return to the starting pose. Hold still for the final half second. Keep every finger and both elbows in frame. Exclude visible props, graphics, text, cuts, zooms and camera movement.

Review the hands, face and clothing frame by frame before preparing the transparent export. The still and the recording should line up at the start and end of the transition.

## Convert and activate

From the repository root, run the following command with FFmpeg installed and the libwebp encoder enabled.

```bash
./scripts/prepare-pull.sh "/path/to/transparent.mov" 30
python3 -m http.server 4173
```

The helper checks for an alpha channel, writes two sizes of the same take and updates `frames.js` only after both passes succeed. It preserves earlier takes in separate folders. Keep the active take with the site and archive unused takes outside the deployment. An optional third argument selects a staging directory. Copy its contents into `assets/animations/thoraj-pull/` before previewing. Keep original recordings outside the site.

```text
assets/animations/thoraj-pull/
  config.js                  shared settings and manual sequence defaults
  frames.js                  null for the static portrait or an active take
  take-xxxxxx/
    desktop/frame-0001.webp  up to 1200 px high
    mobile/frame-0001.webp   up to 720 px high
  hands.json                 optional tracking data
```

Open [the local preview](http://127.0.0.1:4173/). The browser combines `config.js` with the generated take in `frames.js`. Fields in the take take precedence over matching fields in `config.js` under `sequence`. The generated timings are starting estimates. Inspect the actual poses and adjust them in `frames.js`.

For a manual conversion, use a new, empty folder. The following example assumes a transparent source. Repeat for mobile using height 720 and quality 80.

```bash
mkdir -p assets/animations/thoraj-pull/desktop
ffmpeg -i transparent.mov -an \
  -vf 'fps=30,scale=-2:min(ih\,1200):flags=lanczos,format=yuva420p' \
  -c:v libwebp -quality 86 -compression_level 5 -start_number 1 \
  assets/animations/thoraj-pull/desktop/frame-%04d.webp
```

For manual files, either set `sequence.count` and the directories in `config.js` with a null take, or set `frames.js` to a complete take. Directory URLs are relative to `index.html` and end in a slash. Here is a sample for 210 frames.

```js
window.portraitFrames = {
  directory: 'assets/animations/thoraj-pull/desktop/',
  mobileDirectory: 'assets/animations/thoraj-pull/mobile/',
  pattern: 'frame-{0000}.webp',
  count: 210, start: 1, grab: 56, pull: [60, 151], release: 174, final: 210
};
```

Set `mobileDirectory` to `null` if there is only one set. The zeros in braces set the padding. `count` is a quantity. The other numbers are file indices. Keep them in order and keep `final` at or below `start + count - 1`. Both sizes must share the same frame indices, aspect ratio and crop.

To restore the static portrait, set `window.portraitFrames = null;` and leave `sequence.count` at zero. This deliberately avoids probing for hundreds of optional files. A static server cannot reliably discover new files without a configured list or count.

## Alignment and timing

| Setting | Effect |
| --- | --- |
| `scrollVh`, `mobileScrollVh` | Distance after the hero is on screen. Defaults are 1.8 viewport heights on desktop and 0.72 on compact screens. |
| `portrait.x`, `portrait.y`, `portrait.scale` | Centre and height as fractions of the viewport. The height is capped on narrow screens while preserving the bottom crop. |
| `edge.grab`, `edge.release` | Default edge height at the grip and high point, measured down from the viewport top. |
| `edge.bend` | Extra curvature as a fraction of viewport height. Use zero for a straight edge. |
| `hands.left`, `hands.right` | Default horizontal grip points as viewport fractions. |
| `hands.radius` | Radius of each gap in the foreground lip relative to the drawn frame width. |
| `hands.file` | Optional path from the site root document to hand coordinates. Use `null` to disable. |
| `sequence.cacheMB`, `sequence.maxDpr` | Decoded bitmap budget and drawing resolution cap. Compact layouts use 45% of the budget and cap DPR at 1.25. |

The animated pose starts blending in at 30% scroll progress. The grip is at 45%, the pull range spans 48–75%, release is at 85%, and the final pose is at 96%. The paper and portrait follow scroll position in both directions. The original photo returns as the About layout settles.

For hand tracking, set `hands.file` to `'assets/animations/thoraj-pull/hands.json'`. Use an object keyed by the unpadded frame number. Each entry is an array of two points in screen-left to screen-right order, measured at the contact between the fingers and the edge. Divide pixel x by the full frame width and pixel y by its height, including transparent margins. The origin is the top left.

```json
{
  "56": [[0.28, 0.91], [0.72, 0.90]],
  "57": [[0.28, 0.90], [0.72, 0.89]]
}
```

These two entries illustrate the format. Provide a point pair for **each** frame from reach through release, continuing through the next few frames while the edge leaves. The renderer maps points through the fitted image rectangle, including letterboxing. It uses the default curve on untracked frames. Sparse entries can cause jumps. The mask creates round clearances in the rim. For detailed finger occlusion, retain fine finger edges in the alpha matte and tune the radius on the actual take.

## Checks

* **Only the still appears.** Confirm the active take, the first file URL and the browser’s reduced-motion preference. Short viewports and large text can disable pinning to protect readability. Use HTTP for the fetch-based sequence.
* **A frame disappears.** Check spelling, case, padding and the last index. A failed frame is skipped in favour of a nearby cached frame or the still. The loader stops scheduling new loads after eight failures. Correct the files and reload.
* **The hands slip.** Check both versions against the same source frame. Make sure the grip frame actually touches the line and verify coordinates against the uncropped frame. The default curve only approximates the contact points.
* **A box appears around the subject.** Inspect the decoded WebP on a checkerboard. An alpha channel can contain all-opaque pixels. Recheck the matte and export settings.
* **Playback lags.** Reduce frame dimensions or frame rate and update the pose keys. Keep mobile frames small. An uncompressed 960 × 1200 bitmap costs about 4.4 MiB before canvas and browser overhead. The loader keeps two requests in flight and discards distant decoded poses.
* **The dots appear misaligned.** Check the transparent WebP dimensions on both image elements. Keep the image and canvas inside `.portrait-depth` and resize the whole figure. Check the hair and elbows over both cream and black.
