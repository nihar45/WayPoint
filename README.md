# Waypoint

A mobile-first indoor directions app for UBC Vancouver. Choose a destination, select a familiar starting point and follow landmark-based instructions. Directions advance manually. Tap Locate me to opt in to on-device campus tracking. No location history is stored. Search 346 buildings, explore height-based views, or follow one of five indoor guides. Enable Read steps aloud in Settings for spoken guidance.

## Run

Serve the dist folder with Python 3 using `python -m http.server 8080 --directory dist`. Visit http://localhost:8080. No build, dependency installation or API key is needed.

Use Node 20+ to run `node --test`. See [architecture and research](ARCHITECTURE.md) for data provenance, design decisions, validation and constraints.

Independent project. Published UBC directions may change. Confirm local signs, access restrictions and elevator availability on arrival.

## Website and home screen app

Open Settings → Install Waypoint on HTTPS. The standalone web app and website share the same code. Installation, speech, storage and offline support depend on the browser. On iOS use Safari → Share → Add to Home Screen.

Browse rooms searches across the directory. Food highlights nine outlets in eight buildings. Check the linked UBC Food Services and AMS pages for current hours. Library, Sauder and classroom links lead to the relevant provider for eligibility and availability.

On first use, agree to the notice to continue. Optional usage counts stay in that browser. Settings → Privacy and data shows the totals and turning counts off deletes them. Outdoor speech describes the approximate path and initial heading. Only the five prepared indoor guides offer step-by-step directions.
