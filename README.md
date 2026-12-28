# Waypoint

A mobile-first indoor directions app for UBC Vancouver. Choose a destination, select a familiar starting point and follow landmark-based instructions. Directions advance manually. The app never requests your location.

## Run

Serve the dist folder with Python 3 using `python -m http.server 8080 --directory dist`. Visit http://localhost:8080. No build, dependency installation or API key is needed.

Use Node 20+ to run `node --test`. See [architecture and research](ARCHITECTURE.md) for data provenance, design decisions, validation and constraints.

Independent project. Published UBC directions may change. Confirm local signs, access restrictions and elevator availability on arrival.
