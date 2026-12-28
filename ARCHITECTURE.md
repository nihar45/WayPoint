# Waypoint architecture

Waypoint runs in the browser. A static host serves the application, and the user controls progress through curated indoor directions. The app has no backend, account, telemetry, location tracking or cross-device sync.

```mermaid
flowchart TD
  A["Search, saved places and filters"] --> B["Destination catalogue"]
  B --> C["Select route and starting landmark"]
  C --> D["Active steps in memory"]
  D --> E["Guidance screen"]
  E --> F["Arrive or pause"]
  E --> G["Choose familiar landmark"]
  G --> C
  H["Preferences"] --> C
  H --> E
  H <--> I["Browser local storage"]
  A <--> I
  E --> J["Optional browser speech"]
```

## Code boundaries

| File | Responsibility |
| --- | --- |
| dist/index.html | Semantic shell, navigation, focus target, dialog and status messages |
| dist/style.css | Responsive layout, focus styles, colour tokens, contrast, text scaling and motion |
| dist/model.js | Five destinations, route variants, search normalization and validation of persisted data |
| dist/app.js | Event dispatch, state transitions, rendering, speech and storage adapters |
| dist/sw.js | Network first, cached app files on connection failure. Requires HTTPS or localhost and a successful initial installation. Increment cacheName when publishing changes. |
| test/model.test.js | Node tests for routes, sources, search and state recovery |

## Decisions and invariants

- Published directions describe sequences, without distances or a complete connected floor graph. Selecting a landmark takes the suffix of a documented sequence. The app cannot infer arbitrary paths between rooms. The GSS Loft has one documented elevator route.
- The in-memory trip contains the selected place, mode, starting index and remaining sequence. Pause preserves it while browsing within the tab. A reload ends progress. Replacing a paused route requires confirmation. Recovery starts a new sequence at the chosen landmark.
- Local storage key `waypoint.local.v1` holds preferences, saved IDs, recent IDs and short personal notes. Restore checks types and identifiers. Notes are escaped before rendering and limited to 240 characters. They are readable by anyone using the same browser profile. Erasing data overwrites the record with defaults. If storage fails, state remains in memory.
- Search and navigation work locally. External UBC links require connectivity. Speech availability and network use depend on the browser voice. Personal notes are excluded from spoken instructions.
- The guide uses large controls, explicit progress, a full route overview and manual recovery. [Ruddle et al.](https://doi.org/10.3758/s13421-010-0054-z) found fewer navigation errors with local landmarks in a virtual environment. This informs the interface. No usability outcomes have been measured for Waypoint itself.

## Direction sources

| Destination | Published instructions |
| --- | --- |
| Teaching Lab and Information Desk | [Woodward Library](https://woodward.library.ubc.ca/spaces/teaching-spaces/teaching-lab/) |
| McKechnie Room | [Woodward Library](https://woodward.library.ubc.ca/spaces/teaching-spaces/mckechnie-room/) |
| GSS Loft | [Graduate and Postdoctoral Studies](https://www.grad.ubc.ca/campus-community/life-campus) |
| ORICE Office | [ORICE](https://orice.ubc.ca/opportunities/contact-us/) |

To add a place, supply a stable unique ID, display metadata, keywords, source URL and ordered landmark/instruction pairs in model.js. Validate both modes against the source. Use onlyLift when stairs are undocumented. Add tests before deploying. Field verification, access hours and live elevator status remain outside this release.

## Reproduction

Run `node --test` and serve dist as described in README. In a browser, search for 109, save it, add a note, and start guidance. Pause and resume. In Room 25's stair route, recover at Double doors and confirm arrival. Switch to dark mode and Largest, reload and verify persistence. Check 320 px, 390 px and desktop widths. Clear recent places and verify saved destinations remain.

