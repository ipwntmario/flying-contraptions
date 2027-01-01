# Flying Contraptions

[Play in your browser](https://ipwntmario.github.io/flying-contraptions/) · [Download the offline game](https://github.com/ipwntmario/flying-contraptions/releases/latest/download/Flying-Contraptions.html)

Use a desktop browser with WebGL 2 enabled. To play offline, open the downloaded HTML file. All graphics, fonts, code and sound are included. Browser saves are local, so the online and downloaded versions have separate hangars.

## Workshop

Your first session opens in Paris with a solo pilot. He becomes a saved design when you edit, name or launch him. Returning players resume their selected build. Open Hangar to try the five premade machines, including The Kestrel and The Gasbag. Modifying a premade design creates a personal copy. Editing a machine after a recorded flight starts a new version. Each name has its own revision sequence. For example, rename a flown machine to The Viper and its next edit becomes The Viper Mk 2. Existing marks in the Hangar, archive and Flight Log count toward the next number. Use New build to start empty. Click parts for standard mounting points or drag them onto the center plane, then adjust using the handles or numeric fields.

## Group and mirror parts

Select the part you want to use as the pivot. Choose **Group…** in the inspector, then click more parts on the model or in the list. The list includes coordinates so you can pick parts hidden by others. You can also Shift-click additional parts. Confirm with **Group** or press Enter. The gold part is the pivot and the other members are teal.

Click any member to select the whole group. Moving, rotating, duplicating and deleting affect the entire group. Groups snap to 0.05 m and 2.5°. The editor keeps precise offsets from the pivot to prevent rounding drift. The model and flight simulation use the snapped values. **Ungroup** keeps those values and discards the offsets. Saves and shared codes preserve groups. A group is a workshop selection, so equipment attached to different limbs still moves with those limbs during flight.

**Mirror** creates an independent copy across the aircraft’s centerline. For example, group an engine with its propeller, set the engine to Z = 1.5 m and yaw = −35°, then mirror it. The second engine appears at Z = −1.5 m with yaw = +35° and its propeller follows. Mirroring also reverses roll and swaps left and right body mounts. X, Y and pitch stay the same. Parts centered at Z = 0 may overlap their copies.

## Share a contraption

Choose **Share** beside the name or use the share icon in the Hangar. Save a PNG postcard, copy a link or copy a build code. Friends can scan the QR code on the picture or open the link to review your design. For very large builds, the picture says **Scan to play** and opens the game. Send the code separately in that case.

To import a code or link, choose **Import code** beside New build (the clipboard icon on phones), paste it and choose **Save & open**. Each import creates a separate copy in **Hangar → Imported**. Codes work offline and carry the name, parts in order, positions, rotations and body mounts. Flight history, settings and favorites stay on your device. Sharing supports up to 256 parts.

## Solo pilot

Choose **Solo pilot** beside New build to start a separate design with a 72 kg volunteer and no fuselage. Launch him as he is, or choose **Attach to** before adding a part. Click his helmet, torso or a limb to select a mounting point directly. The gold circle shows the selected mount. **Automatic** picks a starting point for each part type. Select an existing part and change **Mounted on** to move it to a different spot, then use the usual translation and rotation tools to fine-tune its position.

Try fitting a parachute to the helmet and opening it with **P**. For a less predictable experiment, use Automatic and add an engine, propeller, engine and propeller in that order. He'll carry one working assembly in each hand. Try stopping one while leaving the other running.

The pilot has nine limited joints at his neck, shoulders, elbows, hips and knees. Joint loads include air resistance, acceleration of the harness and the forces acting on attached equipment. Limb poses move the mass center, contacts, aerodynamic samples and thrust directions. The torso uses the initial inertia tensor, with approximate joint inertias and damping. Parts can pass through each other. After a solo crash a brief settling motion plays on the landing marker without changing the score.

## On location

Use the two buttons above Launch to set the location and camera. Eiffel Tower (top) and Film are the defaults. Click the location to choose from Meadow, Ocean, Dunes, Eiffel Tower (first platform) and Eiffel Tower (top). Turn off Film to use the chase camera. The game remembers both settings.

**Dunes** takes you to Big Kill Devil Hill around 1902. Launch Sea Swallow from the bare ridge and follow the pennants toward the tent and timber shed. Each pennant down the slope marks another 25 m. The altimeter tracks height above the terrain, the airspeed gauge includes the headwind and the targets follow the slope. The setting draws on the [Wrights’ glider tests](https://www.nps.gov/wrbr/learn/frequently-asked-questions.htm) and [the Library of Congress description of the camp](https://tile.loc.gov/storage-services/master/ipo/qcdata/qcdata/wrightold/wb005.html).

In Paris the workshop and memorial hill overlook the city. Launch places your machine at the edge of the tower’s iron gallery, either 57 m or 300 m above the boulevard. Rounded arcades recall the early tower. Older Paris saves and log entries use the top. Film opens with a wide shot of the tower. Families wave as the aircraft comes down. After touchdown they cheer or quietly shuffle off, with a few remarks in French. Try The Kestrel and Heavy Lifter to see both outcomes. Both tower heights share the boulevard’s landing markers. A pointed silhouette marks the summit and a wide, arched silhouette marks the first platform. Markers from before this feature show the summit. When two flights land at exactly the same spot, the newest marker is visible. The flight log distinguishes the two heights and the personal best covers all five launch options.

Film presents a sepia newsreel with an original ragtime piano score. Each fuselage, gondola and solo pilot gets a distinct name for that flight. Film introduces the pilot and then each co-pilot in a separate portrait before the clock starts. The newsreel pans from a series of stationary cameras, cutting to another position after roughly 65 m. Sound mutes both the piano and the regular flight effects. Pause stops the film and music together.

Hangar is locked during flight. Workshop returns to editing and ends an unfinished attempt without logging a distance. The Flight Log records the machine as launched, the crew, location, outcome and distance. After a rough landing or splashdown, the crew sits on the rear deck with assorted casts and slings until another flight finishes. Each crewed crash puts all the names on the memorial sign and adds one burial per pilot on the hilltop, clearing nearby pines as the cemetery grows. After 100 graves, each new plot has an 18% chance of becoming a mausoleum if space permits. The first casket goes in immediately and the next five fill the remaining shelves. The flight log preserves the layout across reloads. Zoom out and orbit the platform to see the cemetery. The Dunes landscape stays bare. Crashes there still count toward the cemetery at the other workshops.

## Clockwork and stamina

Tap **Wind up** or press **W** repeatedly during flight. Each turn adds up to 0.8 seconds to all clockwork fans and flapping wings, including stopped ones. The panel shows the remaining time for each type. A fully wound mechanism cannot store extra turns.

The crew shares one stamina gauge. A turn takes 10 points. If less than a turn remains afterward, the crew is exhausted and rests for three simulated seconds. Recovery starts at 8 points per second and falls exponentially as the flight continues, so there is a finite amount of winding available. Each launch starts fresh.

## Fuel and remote rockets

Choose **Power** in the parts filter. Each engine with an aligned propeller and each burner paired to a balloon contributes 18 seconds to a shared fuel supply. A **Fuel tank** adds a segment, 12 kg and additional drag. One tank extends a single engine or burner to 36 seconds, or two devices to 27 seconds each. Tank mass stays constant throughout the flight. The gauge shows seconds remaining with every device running. Switching the burners off slows the drain, or stops it entirely if there are no working engines.

Rotary engines start on. Click **E1**, **E2** or another engine switch to cut or restart that engine independently. **E** switches the first engine and **Shift + 1–9** select individual engines. With several engines, the tags on the model match the switches. An engine marked **No prop** needs a propeller aligned with its shaft. In a solo build the two parts must share a mount. A switched-off engine uses no fuel and its propeller can windmill. The gauge shows the time left at full consumption, so with half the devices running it drains at half speed.

An **RC rocket** waits for your signal. Each one gets a numbered tag in the workshop and a matching **Fire** button in flight. Numbers follow the order of the parts and update after removal. Fire them separately or together using the buttons or keys 1–9. Each rocket burns once for three seconds. An offset rocket also turns the aircraft. Retry resets the fuel, switches and rockets. The original Skyrocket under Oddities still fires at launch.

## Ballooning

Open **Hangar → Premade → The Gasbag**, or choose **New build** and filter parts by **Balloon**. Add a wicker **Gondola**, **Hot air balloon** and **Burner**. A fuselage works in place of the gondola. Each cockpit includes a pilot. Click to mount the burner automatically below the balloon. When positioning it by hand, point the burner up the balloon axis with its center about 8.05 m below the envelope center. The inspector shows whether the burner is connected. Each envelope accepts one burner.

Paired balloons launch preheated to 70 °C with the burners lit. Press **B** to switch them off and save fuel. Press again to reheat before touchdown. Watch the temperature and turn on Forces to compare buoyancy with weight. The balloon can keep climbing after you cut the flame.

The model estimates volume from the envelope's circular sections, about 562 m³. Each envelope's lift comes from the density difference between ambient and heated air. It acts vertically at the envelope center, so moving the attachment changes torque. The simulation approximates heat input, cooling and spillage when tilted, with a temperature cap of 115 °C. The gauge averages paired envelopes. Fabric stays inflated and the rigging stays rigid, even with the burner off.

## Other workshop experiments

| Part | What to try |
|---|---|
| Soarer wing | Pair the long, raised tips with a fuselage, tailplane and rudder for an efficient glider. |
| Pontoons | Fit below the fuselage for a more forgiving Ocean landing. The floats must touch first with little tilt or sideways motion. |
| Clockwork fan | Add a self-contained 12-second spring drive. Its thrust decays as it unwinds. |

## Oddities

Choose Oddities in the Parts filter to find the eight experiments.

| Part | What to try |
|---|---|
| Hoop wings | Fly five decks of canvas with mutual downwash and extra frame drag. |
| Bat wings | Try the swept, arched membrane in place of a straight wing. Each strip has its own chord and surface angle. |
| Aerial screw | The 14-second pedal drive also twists the airframe. Compare a centered mount with an offset one. |
| Parasol | Mount the canopy above the center of mass. Its underside catches more air than its crown. |
| Skyrocket | Aim the three-second booster through the center of mass for a straight push or offset it for a turning moment. |
| Flapping wings | A spring beats both wings for 16 seconds on a full wind. The airfoil samples move through the air with each stroke. Afterward the wings glide. |
| Parachute | Press P to open all fitted chutes. Each takes 1.65 seconds to inflate and pulls against local airflow at the pack. A high mount helps right the craft. |
| Anvil | Add a compact 125 kg counterweight. Compare its effect at the nose and tail. |

## Controls

| Control | Action |
|---|---|
| Drag background, scroll or pinch | Orbit and zoom |
| G / R | Move or rotate the selected part |
| Shift-click | Add or remove a part from the proposed group |
| Ctrl+G / Ctrl+Shift+G | Start or confirm grouping / ungroup |
| Shift+D | Duplicate a mirrored part or group |
| D / Delete | Duplicate or remove |
| M / F | Show balance and propulsion status or reset camera |
| Ctrl+Z / Ctrl+Y | Undo or redo |
| Escape | Deselect, close a dialog or return to the workshop |
| Space in flight | Pause or resume |
| 1–9 in flight | Fire the matching RC rocket |
| E or Shift + 1–9 in flight | Toggle the first or numbered rotary engine |
| B in flight | Switch all connected burners off or on |
| P in flight | Deploy all parachutes once |

Local storage keeps designs, stars, archives, settings and the flight log under the current browser origin. Moving the standalone file or using a different browser or local server may give you a separate hangar. Clearing site data removes local saves. Archived designs can be restored. Permanently deleting a design leaves historical distances and landing markers intact.

To start over, open **Help (?) → Saved game data → Reset game** in the workshop. **Erase game data** permanently clears this game's local builds, favorites, archive, records, landing markers, flight log, memorials and settings. The five premade machines remain available. Cancel or press Escape to keep your save.

## Flight model

Every launch starts at 4 m/s over the ground. Meadow and Ocean start at 120 m and Paris at 57 m or 300 m, all in still air. Distance is horizontal displacement of the center of mass at first contact with the surface. The buildings and spectators are scenery. The airframe is a rigid assembly. Even gaps are treated as rigid links, so you can freely try unconventional layouts. The model has six degrees of freedom and advances at 120 fixed steps per simulated second using a midpoint integrator and quaternion attitude updates. The chase camera and aircraft use the same interpolated position between simulation steps. Each part contributes mass, a rotated cuboid inertia tensor and a parallel-axis offset.

Dunes uses a 30 m hill with a 1-in-6 windward slope and a steady 11 m/s headwind. These are game approximations. The machine starts with 2.2 m of clearance beneath its lowest support. The wind follows the slope near the sand, with its vertical component fading as the machine climbs. Each support point samples the terrain beneath it. At touchdown the game measures sink speed perpendicular to the local surface.

Standard wing and tail forces use seven spanwise samples apiece. Local velocity includes rotation. The model estimates finite-wing lift slope, camber bias, induced drag, stall, pitching moment and downwash between overlapping wings. Long parts have distributed drag. The engine requires a propeller centered around 0.56 m ahead of it along its shaft. Power tapers off in the last second of the combined fuel supply. The propeller coasts and windmills with airflow along its shaft during the glide. This animation adds no thrust.

Use Forces in flight to see thrust, weight and the aerodynamic load decomposed into components along and perpendicular to the airspeed. Arrows originate at the center of mass and use square-root scaling for visibility. The listed values are in newtons. The physics applies each force at its own location.

These are game estimates with approximate coefficients. The model omits turbulence, detailed wakes, individual propeller blade dynamics and material failure. Oriented part bounds approximate first surface contact. The islands, trees and mountains are scenic. Landing severity combines sink speed at the first contact point, sideways slip and angular speed. A badly tilted or excessively fast impact can also count as a crash. These thresholds are a gameplay choice.

| Standard build (Meadow or Ocean) | Flight time | Distance |
|---|---:|---:|
| The Kestrel, powered biplane | 51.4 s | 968.4 m |
| Sea Swallow, unpowered glider | 32.7 s | 477.2 m |
| The Dart, wingless racer | 4.9 s | 74.7 m |
| Heavy Lifter, overloaded | 6.0 s | 10.4 m |
| The Gasbag, burner left on | 89.6 s | 44.6 m |

## Development

Each push to `main` runs the [publishing workflow](https://github.com/ipwntmario/flying-contraptions/actions/workflows/publish.yml). After tests and compilation succeed, GitHub Pages serves the standalone file as `index.html` and GitHub Releases publishes it as `Flying-Contraptions.html`. Keep the Pages source set to **GitHub Actions** in Settings → Pages. Generated files in `dist/` stay out of Git.

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev` for live development. Run `npm test` for the deterministic physics checks. Run `npm run build` to generate the web distribution and the standalone HTML file. Run `node smoke.mjs` after building to test the offline game in an installed copy of Chrome through Playwright.

The flight model lives in `physics.js`, the cameras in `presentation.js`, the procedural aircraft and landscape in `models.js` and `world.js`, and the game loop, storage and controls in `main.js`. The original solo piano recording was generated with Sound and encoded as `ragtime.mp3`. Vite inlines it in the offline build.
