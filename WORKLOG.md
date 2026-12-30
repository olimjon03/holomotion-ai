# Development log

## 2026-12-30 KST — v0.1 foundation

Independent HoloMotion AI prototype created. Six interactive Canvas scenes, responsive sidebar/stage/inspector, English/Korean/Uzbek interface, pointer/touch/keyboard demo and optional opt-in MediaPipe tracking. The camera uses external model assets; no frame upload or recording logic. Air Strings uses only individual user-triggered synthesized tones. Virtual Circuits is a simple illustrative state rule.

Four Node tests passed; JavaScript syntax checks passed. Playwright local smoke blocked by missing Chromium executable; physical camera and CDN model loading were not verified. Concept board included as design concept, not actual screenshot.

Vercel preview creation unexpectedly returned production target for new project; paused project to avoid unapproved public release. Do not unpause or deploy to production without user approval. GitHub repository creation/sync not yet confirmed.

## 2026-12-30 KST — Vercel production authorized

User explicitly requested separate GitHub repository, Vercel connection and link in GitHub. Unpaused the existing HoloMotion AI Vercel project and deployed the current app source (deployment dpl_9Q3ZGM3HiS59W5YeJPhb5RjytPKM, READY). Vercel authenticated fetch of https://holomotion-ai-five.vercel.app/ returned HTTP 200 and HoloMotion AI HTML. Anonymous access and physical camera/browser interaction have not been verified. README live demo link added locally. GitHub repository creation remains blocked: repository lookup returned 404, connector has no repository-creation operation, CLI is unauthenticated and browser control was unavailable. No Git integration or GitHub About link claimed.

## 2026-12-30 KST — v0.2 Live Studio
GitHub main was published and the existing Vercel project was connected with the user's authorization; the production demo URL is unchanged. Redesigned the studio around a single live viewport: original orbital mark, violet/mint palette, bottom effect selector, seven modes including Live Trace. Camera frames and hand/optional face landmark overlays share an aspect-preserving transform; only front-camera input is mirrored. Models load after camera permission; model failure does not disable live preview. No face identity recognition, distance claims, private footage or recording.

Seven Node tests and JS syntax checks passed. Local Chromium executable is missing; physical camera and CDN inference remain untested.

## 2026-12-30 KST — v0.3 X-Ray overlay
Added an original procedural skull and articulated hand-bone effect to the live viewport, with optional tracking frames, opacity control, and explicit synthetic camera-free preview. The skull is fitted to projected facial landmarks and approximate head roll; each hand uses its 21 tracked joints. Front-camera mirroring and aspect-preserving mapping are shared with existing overlays. No internal anatomy, calibrated distance, or medical measurements are inferred. Existing experiments remain available.
All 11 Node tests passed, including synthetic rendering, geometry, mirroring, invalid inputs and visibility toggles. JavaScript syntax passed. Physical-camera tracking and real-world accuracy still require testing.

## 2026-12-30 KST — v0.4 Volumetric X-Ray scanner
Replaced the flat skull and finger illustration with original procedural depth-sorted 3D surfaces (2,716 skull quads), including orbital cavities, cheek arches, nasal structure, dental arches and a movable jaw. Approximate yaw and pitch use landmark-relative depth/position; roll uses the projected eye axis. Hand meshes are projected from detected joint positions and relative depth. The draggable, resizable aperture reveals anatomy only inside the scan window; it supports mouse, touch, keyboard and camera pinch, with full view, soft surface and opacity controls. Synthetic demonstration is labeled and animates head turning. The effect is not a scan, actual anatomy reconstruction or calibrated pose/depth.
14 Node tests and syntax checks passed; physical camera, accuracy and device frame rate remain untested.
