# Waypoint architecture

Waypoint runs in the browser. A static host serves the application, and the user controls progress through curated indoor directions. The app has no backend, account, telemetry, server-side location reporting or cross-device sync.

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
- Search and navigation work locally. External UBC links require connectivity. Browser voices may use a network service. Bundled prompts support offline playback when the device lacks a working English voice. Personal notes are excluded from spoken instructions.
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


## Campus map and audio

```mermaid
flowchart TD
  A["UBC GeoJSON"] --> B["prepare.cjs"]
  B --> C["Local geometry"]
  C --> D["Canvas map"]
  E["Locate me"] --> F["Browser permission"]
  F --> G["Temporary position and accuracy"]
  G --> D
  H["Guide step"] --> I["Device speech"]
  I -->|Missing or failed voice| J["Local MP3 prompt"]
```

The renderer uses a local metre grid anchored at 49.266 N, 123.25 W. It draws approximate extruded exterior footprints using height attributes, pan and rotation, an orthographic tilt, hit testing and label collision checks. Heights are rounded to metres and missing heights stay flat. Interior courtyard holes and roof shapes are omitted. The guide covers five destinations. Building selection gives context only. Woodward directions start at IRC. The old path layer must not be used to determine closures, accessible routes or safe crossings.

Location is opt-in via watchPosition over HTTPS. Stop tracking, leave the map, hide the page or leave the covered area to discard the fix. The map never advances indoor steps. Access may be blocked on embedded or local pages. No position is sent to an app server. The browser or OS may use its own location service.

The map snapshot includes 315 building records, 660 road lines and 2,954 path lines. To regenerate, run `node prepare.cjs buildings.geojson roads.geojson paths.geojson` with these [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/) inputs, in order.

1. [UBC Vancouver buildings](https://github.com/UBCGeodata/ubc-geospatial-opendata/blob/master/ubcv/locations/geojson/ubcv_buildings.geojson)
2. [Roads](https://github.com/UBCGeodata/ubcv-routes/blob/master/geojson/ubcv_roads.geojson)
3. [Paths and sidewalks](https://github.com/UBCGeodata/ubcv-routes/blob/master/geojson/ubcv_paths_sidewalks.geojson) from the 2016 network.

Run `node voices.cjs` with FFmpeg and its Flite filter installed to regenerate offline prompts after edits. The device reads the current step when the preference is enabled. Missing or failed voices use the matching synthetic prompt. Playback stops on page hide or navigation. The photo links open [Woodward spaces](https://woodward.library.ubc.ca/spaces/teaching-spaces/) and the [GSS venue guide](https://gss.ubc.ca/wp-content/uploads/2024/11/Venue-Rental-Guide-Booklet.pdf#page=11). Mary Bollert Hall uses the campus facilities listing.


## Room directory and outdoor previews

Search ICCS or Sauder from Explore. The 326 ICICS labels are whole room-like identifiers extracted from the [Imager all-floor drawing](https://www.cs.ubc.ca/labs/imager/images_2021/allfloors.pdf). Extraction can miss fragmented labels and include service spaces. [Department maps](https://www.cs.ubc.ca/our-department/maps) pair West level N with X level N+1. The 38 Henry Angus references come from [Sauder booking](https://booking.sauder.ubc.ca/), [UBC Learning Spaces](https://learningspaces.ubc.ca/) and published classroom references. Coverage is partial. Check signage and access permissions.

dist/routes.js uses Dijkstra over shared rounded vertices of the historical path lines. The line starts near the fix and ends at a connected vertex near the building centre. Distance excludes gaps. A 60 m accuracy cutoff, 55 m start snap limit and destination radius check reject some poor matches. Geometry may omit crossings or connect distinct levels. Preview only. Neither the floor PDFs nor room identifiers supply a validated indoor graph.

### Room search
ICCS and Henry Angus results are grouped by wing and floor. Use "ICCS X150", "ICCS floor X1", "Sauder 4th floor" or "HA 098". The directory includes 17 verified UBC Learning Spaces room links. Multiple levels on a classroom page are indexed together. Other entries have a labelled UBC site search and a department floor map or booking link. Sauder levels based on numbering alone are flagged as inferred.

## Campus directory
The 315 core footprints are augmented by 31 additional records from the same UBC building dataset. campus.js preserves the Academic and Research classifications by building name. The [2026 Vancouver campus library map](https://services.library.ubc.ca/files/2025/08/UBCLibrary-VancouverCampus-Map-PrintVersion.pdf) identifies seven campus locations. Xwi7xwa is shown at the Longhouse complex. Off-campus branches are excluded. Road and path coverage remains confined to the original area.

Amenity entries carry their own source links. These are static references, with live branch hours available through UBC Library. Missing records do not imply a facility is absent. A building marker identifies the host building and does not pinpoint a fixture. The Guides filter keeps the older landmark instructions accessible without featuring them on launch.

### Search and classroom pages

The query combobox ranks up to eight candidates from the selected directory using normalized exact, prefix, word and substring matches. Up and Down change the active option, Enter selects it, and Escape dismisses the menu. The main list supports arrows, Home and End. The native floor selector accepts digits or B.

A room link such as #room/ANGU-098 renders a separate addressable view with browser history support. The on-device snapshot in dist/spaces.js contains 81 UBC Learning Spaces records gathered from publicly indexed classroom pages on 29 December 2026. Each record retains the original URL, floor, capacity and indexed feature IDs. No room photographs are copied. Source pages may change. Missing features are unknown. The import is a snapshot and does not update automatically. The directory merges these records with department map and booking references, deduplicating building and room pairs. Recheck source pages and bump the service worker cache version when refreshing records.

## Installation, consent and navigation

The manifest uses relative URLs and standalone display. The service worker caches the shell, map, recordings and icons. External booking and dining sites require a connection.

Existing profiles skip onboarding. New profiles store acknowledgement under waypoint.terms.v1. The optional waypoint.counts.v1 object holds numeric totals only for browser and app launches, food filter selections, room views, path previews and guide starts. No collection server or visitor ID is used. Clearing storage, switching browser profiles or installing into isolated storage may start a new profile.

The map uses a distinct selection pin and text labels in addition to colour. A route preview derives the initial compass direction from the first mapped point at least 12 metres from the start. Speech runs once per destination on a continuous fix, with manual repeat and stop. Dynamic text requires device speech. Recorded prompts cover the prepared indoor instructions. Location never advances a step or verifies accessibility.
