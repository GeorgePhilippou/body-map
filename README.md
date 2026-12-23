# Body Map

Interactive nervous system, spinal levels and joint movement, in plain English or clinical detail. Plain HTML, CSS and JavaScript, no build step.

- `js/data-nerves.js`, `js/data-levels.js`, `js/data-moves.js`: all the wording and facts. Correct content here.
- `js/data-tests.js`: YouTube links for nerve tests. Swap a video by changing its id.
- `js/forces.js`: static force estimate, with sources in its header. Tests: `node --test test/*.test.js`.
- `js/plates.js`, `img/`: generated anatomy (plates, nerve paths, skin areas, muscle lines). Don't edit by hand; see Rebuilding.
- `js/geometry.js`: label positions and small drawing helpers.
- `js/data-turns.js`: wording and ranges for every movement. The forward-and-back ones are built from `data-moves.js`, which the Forces page shares; `DOES` holds what each of those does.
- `js/turns.js`, `img/t-*`: generated pose sheets for all 20 movements, one layer per muscle. `js/turning.js` draws them and gives each label one fixed place that stays clear of the figure at every angle (`plan`).
- `js/paint.js`: draws the bending bones and muscles on a WebGL canvas.
- `js/movement.js`: the side-view limb on the Forces and squat pages. A new joint needs an entry in `data-moves.js` and its muscle lines in `plates.js`.
- `js/zoom.js`: pinch, trackpad, double-tap and button zoom, and dragging to move about. Zoomed in on a movement, the finer picture of that pose (`img/x/`, one file per pose) replaces the sheet once the limb is still.
- `js/app.js`: navigation, search, labels.

Every nerve, level and joint has its own link, such as `#move-hip-abduction`, `#move-neck-side`, `#median`, `#level-c6`, `#move-knee`, `#forces-elbow`, `#squat-knee`.

Status: content written from general anatomy knowledge and not yet reviewed by a clinician. The phrenic, cervical plexus, inferior gluteal, vagus branches, lower sympathetic and gut nerves, and all the skin areas (dermatomes), were drawn by hand and need checking. Test videos were picked by title and channel and still need watching.

## Installing and updating

Live at https://georgephilippou.github.io/body-map/. On iPhone or iPad: Share, then Add to Home Screen. On a Mac: Safari, File, Add to Dock.

`app-update.js` and `sw.js` come from the app update kit and keep installed copies on the newest version. The app itself is saved for offline use on first launch, then `js/offline.js` saves the drawings in the background over the next minute or so. The finer pictures for zooming are too many to save in advance, so offline they show only for poses already zoomed in on; the ordinary drawing is used otherwise. After adding or renaming a file, run `python3 ~/Developer/app-update-kit/install.py . --precache style.css manifest.webmanifest js/*.js icons/*.png`.

## Rebuilding the drawings

The source model and scripts are in `../BodyMap-source` (not needed to run the site). Order: `slim2.py` (Blender, from the Z-Anatomy file), `go.sh A.json Bk.json I.json` (renders), then `post.py`, `nv.py`, `plates.py`. For the pose sheets: `exp.py` (Blender), `weights.py`, `pose.py <movement,...>` (quick drafts), `pose.py <movement,...> <processes>`, `MID=1 pose.py ...` again (the half-way poses, `-mid` sheets, which make the movement smoother), `PX=1600 python sharp.py all 4` (the finer pictures, about 20 minutes), `turns.py`. Views, ranges and muscles are in `spec.py`; where each muscle attaches is `ATT` in the same file; how each joint moves is in `pose()` in `pose.py`; `bend.py` stretches muscles and skin between the bones they are fixed to. The model names the upper and lower trapezius the wrong way round; `spec.py` corrects for it. Paths inside the scripts point at the scratch folder they were made in and need changing first.

## Credits and licence

Anatomy adapted from [Z-Anatomy](https://www.z-anatomy.com) by Gauthier Kervyn and others, CC BY-SA 4.0, based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Changes: rendered to flat plates, gaps in the skin closed, body made neutral, some nerves and all skin areas added. Under the share-alike term, Body Map's drawings and code are also CC BY-SA 4.0. Keep the credit in the page footer.

## Movement ranges

Ranges in `data-turns.js` were set from [Physiopedia](https://www.physio-pedia.com/Range_of_Motion_Normative_Values) and the [Australian DVA joint table](https://clik.dva.gov.au/revocation-garp-4/medical-impairment/part-system-specific-assessment/chapter-3-impairment-spine-and-limbs/part-35-ranges-joint-movement/table-351-average-ranges-joint-movements), which differ from each other. No source was found for knee rotation, so those figures are rough. How a movement is shared between spinal levels, and the shoulder blade's part in lifting the arm, are simplified. The path of a muscle in a bent position is worked out from its attachments, not measured. None of this has been reviewed by a clinician.
