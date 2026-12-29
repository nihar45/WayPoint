# Waypoint

A mobile-first indoor directions app for UBC Vancouver. Choose a destination, select a familiar starting point and follow landmark-based instructions. Directions advance manually. Tap Locate me to opt in to on-device campus tracking. No location history is stored. Search 346 buildings, explore height-based views, or follow one of five indoor guides. Enable Read steps aloud in Settings for spoken guidance.

## Run

Serve the dist folder with Python 3 using `python -m http.server 8080 --directory dist`. Visit http://localhost:8080. No build, dependency installation or API key is needed.

Use Node 20+ to run `node --test`. See [architecture and research](ARCHITECTURE.md) for data provenance, design decisions, validation and constraints.

Independent project. Published UBC directions may change. Confirm local signs, access restrictions and elevator availability on arrival.
