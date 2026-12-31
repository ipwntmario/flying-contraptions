# Flying Contraptions

Open [the standalone game](dist/Flying-Contraptions.html) in a desktop browser with WebGL 2 enabled. All graphics, fonts, code and sound effects run locally. No server or sign-in is needed.

## Workshop

Open Hangar to try the four premade machines. Modifying a premade design creates a personal copy. Editing a machine after a recorded flight starts a new version. Use New build to start empty. Click parts for standard mounting points or drag them onto the center plane, then adjust using the handles or numeric fields.

| Control | Action |
|---|---|
| Drag background, scroll or pinch | Orbit and zoom |
| G / R | Move or rotate the selected part |
| D / Delete | Duplicate or remove |
| M / F | Show balance and propulsion status or reset camera |
| Ctrl+Z / Ctrl+Y | Undo or redo |
| Escape | Deselect, close a dialog or return to the workshop |
| Space in flight | Pause or resume |

Local storage keeps designs, stars, archives, settings and the flight log under the current browser origin. Moving the standalone file or using a different browser or local server may give you a separate hangar. Clearing site data removes local saves. Archived designs can be restored. Permanently deleting a design leaves historical distances and landing markers intact.

## Flight model

Each launch starts at 120 m with 4 m/s forward speed in still air. Distance is horizontal displacement of the center of mass at first contact with the water. The airframe is a rigid assembly. Even gaps are treated as rigid links, so you can freely try unconventional layouts. The model has six degrees of freedom and advances at 120 fixed steps per simulated second using a midpoint integrator and quaternion attitude updates. Each part contributes mass, a rotated cuboid inertia tensor and a parallel-axis offset.

Wing and tail forces use seven spanwise samples apiece. Local velocity includes rotation. The model estimates finite-wing lift slope, camber bias, induced drag, stall, pitching moment and downwash between overlapping wings. Long parts have distributed drag. The engine requires a propeller centered around 0.56 m ahead of it along its shaft. Power tapers off after 17 seconds and reaches zero at 18 seconds.

Use Forces in flight to see thrust, weight and the aerodynamic load decomposed into components along and perpendicular to the airspeed. Arrows originate at the center of mass and use square-root scaling for visibility. The listed values are in newtons. The physics applies each force at its own location.

These are game estimates with approximate coefficients. The model omits turbulence, detailed wakes, individual propeller blade dynamics, material failure and post-impact motion. Oriented part bounds approximate first water contact. The islands and mountains are scenic.

| Standard build | Flight time | Distance |
|---|---:|---:|
| The Kestrel, powered biplane | 51.4 s | 968.4 m |
| Sea Swallow, unpowered glider | 32.7 s | 477.2 m |
| The Dart, wingless racer | 4.9 s | 74.7 m |
| Heavy Lifter, overloaded | 6.0 s | 10.4 m |

## Development

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev` for live development. Run `npm test` for the deterministic physics checks. Run `npm run build` to generate the web distribution and the standalone HTML file. Run `node smoke.mjs` after building to test the offline game in an installed copy of Chrome through Playwright.

The flight model lives in `physics.js`, the procedural aircraft and landscape in `models.js` and `world.js`, and the game loop, storage and controls in `main.js`.
