# GRADER X · Shreenivas Honnalli

A stationary six-wheel motor grader you can inspect in 3D. Drag any of ten sliders to move the connected parts. The model holds each setting while you explore the other mechanisms.

![GRADER X showing the six-wheel grader and blade controls](images/laboratory.jpg)

## Open the simulator

**For the quickest start**, extract the ZIP and double-click **GRADER-X.html**. You can also copy just that one file to another computer. It includes the renderer, fonts, icons and model code. Open it in a browser with WebGL 2 enabled. Everything runs locally.

The root `index.html` is the development entry point for Vite. The production entry point for a web host is `docs/index.html`.

## Try three movements

1. **Tilt the cutting edge.** Start at Reset all. Set Left lift cylinder to 2 and Right lift cylinder to 8. Each lift keeps its own length. Bring both to 5 to level the drawbar.
2. **Watch the gears mesh.** Hover over Circle drive, then select the small focus icon next to its value. Move from 0 to 10 slowly. The small pinion turns six times as far as the ring, in the opposite direction. Select Standard to see the complete machine again.
3. **Compare two sideways movements.** Set Circle drive to 8. Move Blade side shift and watch the moldboard slide on the angled carrier. Move Drawbar center shift and watch the entire carrier swing around the forward ball joint.

![View of the external pinion and circle gear from below](images/circle-drive.jpg)

## Controls and measurements

Each horizontal slider runs from 0.00 to 10.00. The keyboard step is 0.01. A direct cylinder control sets the stroke linearly. A rotary or linked control sets an angle and the pin geometry determines any associated cylinder lengths. Directional angle controls center at 5. Left and right refer to the operator facing the front axle.

| Control | From 0 to 10 | What to observe |
| --- | --- | --- |
| Left lift cylinder | 0–435 mm stroke | Extension lowers the left drawbar pin |
| Right lift cylinder | 0–435 mm stroke | Extension lowers the right pin |
| Drawbar center shift | 0–505 mm stroke | The entire assembly swings from right to left |
| Circle drive | −40° to +40° | External 96-tooth ring and 16-tooth pinion |
| Blade side shift | 0–850 mm stroke | Offset from −425 to +425 mm in the carrier frame |
| Blade pitch | −16° to +16° | The ram tips the curved board from back to forward |
| Front steering | −28° to +28° mean | A fixed tie rod produces unequal inner and outer angles |
| Wheel lean | −15° to +15° | Connected front knuckles lean together |
| Frame articulation | −22° to +22° | The front chassis turns around the fixed hinge |
| Ripper lift | +33° to −13° arm angle | Ram extension lowers the parallel links and tooth bar |

The initial pose uses 5 for all controls except Circle drive. Its initial position of 8 turns the moldboard 24° to show its face. Move it to 5 for a square blade. Half stroke can differ slightly from the midpoint of an angular range. Angles and lengths come from the model geometry.

## Explore the mechanisms

- Drag to orbit, right-drag or middle-drag to pan, and use the wheel to zoom. On a touchscreen, drag with one finger or pan and pinch with two.
- Click a visible part to see its role and live measurements. Click empty space or press Escape to dismiss the inspector.
- Open the camera menu for eleven views, including top, underbody, axle, blade, articulation and ripper. The separate focus icon on each slider opens a close-up of its assembly. It appears on hover, focus or touch devices.
- **Standard** shows the painted machine. **Hydraulics** emphasizes the actuators. **Inspect** removes covers and makes the cylinder sleeves translucent. **Wireframe** draws feature edges. **Isolate** shows the selected group by itself.
- Press **0** for the home camera, **1–5** for the five display modes, **R** to restore control positions, **H** for the guide, or **F** for fullscreen if the browser permits it.
- On small screens, scroll inside the controls to reach the next group. The viewport stays visible.

## Publish on GitHub Pages

1. Create or open the repository you want to use, for example `grader-x`.
2. Extract the archive. Commit the **contents** of the GRADER-X folder on the `main` branch. Confirm that `docs/index.html` is directly inside the repository's `docs` folder and that the entire `docs/assets` folder is present.
3. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose **main** and **/docs**, then save. Use the URL displayed by GitHub after deployment completes.

A repository named `grader-x` normally produces a project URL of the form `https://YOUR-USERNAME.github.io/grader-x/`. The published site is public. No build server, login, API key or database is needed by the simulator. For another static host, publish the contents of `docs/` without rearranging the files.

[GitHub's guide to configuring the publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Edit and rebuild

This project uses JavaScript ES modules, Three.js, WebGL 2, OrbitControls, Lucide icons, locally bundled fonts and Vite. A recent Node.js 22 or 24 installation with npm is suitable for development. This build was tested with Node.js 24.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Stop the dev server with Ctrl+C before continuing in the same terminal.

```sh
npm test
npm run build
npm run preview
```

Building replaces the generated `docs/` directory and the portable `GRADER-X.html`. For Pages, commit the refreshed `docs/` folder with the changes. Keep `node_modules/` out of the repository.

### Source map

| Path | Purpose |
| --- | --- |
| `src/mechanics/dimensions.js` | Pin coordinates, fixed geometry, ranges and starting pose |
| `src/mechanics/kinematics.js` | Three-length drawbar solver, steering linkage, pitch and ripper |
| `src/machine/` | Chassis, cabin, wheels, blade, cylinders, hoses and ripper builders |
| `src/geometry/` | Involute gear profiles, materials, rigid-part batching and common geometry |
| `src/core/` | Lights, shadows, inspection materials, cameras and ray selection |
| `src/ui/` and `src/main.js` | Labels, slider data, event handling, layout and accessibility |
| `scripts/portable.mjs` | Inline the production assets into one HTML file |
| `tests/` | Mechanical checks and browser smoke tests |
| `docs/NOTICE.txt` | Third-party license notices |

## How the geometry works

The fixed rear frame provides the reference. Positive Y points up, negative X points forward and positive Z points to the operator's left. The model uses meters internally. Cylinder extension is the difference between the current and minimum pin-to-pin distances.

The lift and center-shift commands determine three distances to a rigid drawbar on a ball joint. A bounded Newton iteration solves its orientation using quaternion updates and an analytic distance Jacobian. The previous valid orientation provides the starting point. A rejected solution leaves the controls at the last valid state. The ring turns below that drawbar. Pitch and rail displacement then act in the rotating carrier's coordinates.

Pitch and ripper angles are recovered from stroke by interval bisection. Parallel ripper links keep the transverse beam upright. The front steering solver finds a differential angle that preserves tie-rod length at the selected lean. The two chassis cylinders use the actual separation of their pins on the two frame sections.

The generic dimensions describe an educational mechanism. Ground contact, operating pressure, flow, loads, structural limits and soil behavior are outside its scope. The grid is a visual reference. A tilted tool can move below that plane. Hoses are illustrative flexible curves. Travel limits and sampled clearance tests reduce interference, but no full CAD collision or tolerance analysis has been performed. Small brackets or hoses may overlap at extreme settings. Do not rely on this model to operate, design or service machinery.

## Verification

`npm test` runs the following checks without a browser.

- Individual fractional settings and all 1,024 endpoint combinations.
- 5,000 deterministic mixed poses, repeated reversals and 10,201 steering/lean pairs.
- Pin spans, fixed-length tie rod, piston overlap, rail axis, gear ratio and ripper closure.
- A conservative blade envelope against both tire envelopes at 729 blade configurations and 121 steering/lean pairs.

For the browser tests, run the following after the production build.

```sh
npx playwright-core install chromium
npm run test:browser
```

Alternatively set `BROWSER_PATH` to a compatible Chromium executable. The script serves the build locally under `/grader-x/`, checks selection, dragging, keyboard control, view changes, display options and reset, then opens the standalone HTML with network access disabled. It also tests simulated touch input and viewport resizing.

The release was tested with Chromium using software WebGL. A separate Firefox check verified the fallback when WebGL is unavailable. Full Firefox and Edge rendering and physical phones remain unverified.

## Troubleshooting

- **Slow rotation or dragging** — Choose Display settings → Graphics quality → Performance. The renderer lowers its resolution and disables real-time shadows.
- **WebGL message** — Open the file in a full browser, enable hardware acceleration if available, then reload. Some file-preview applications block scripts or graphics.
- **Blank hosted page** — Verify the selected folder and the matching CSS, fonts and JavaScript in `docs/assets/`. Rebuild and commit those files together.
- **Only one assembly visible** — Select Standard, then press 0 to restore the full perspective view.

**GRADER X · Shreenivas Honnalli**
