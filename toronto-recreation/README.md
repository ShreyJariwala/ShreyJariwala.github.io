# Toronto recreation map

The finder runs locally in the browser, with no map SDK, external scripts, City login or API key. Only favourite IDs persist, under `toronto-recreation.saved.v1`. Optional device coordinates are used in memory for straight-line distances. Apple Maps receives the destination when opened.

## Data and updates

Contains information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-licence/).

- [Programs, locations and facilities](https://open.toronto.ca/dataset/registered-programs-and-drop-in-courses-offering/) join to [parks and recreation facilities](https://open.toronto.ca/dataset/parks-and-recreation-facilities/) by City location ID. A few venues use an exact street address from [municipal address points](https://open.toronto.ca/dataset/address-points-municipal-toronto-one-address-repository/). Places without a coordinate remain in citywide results.
- Run `python3 toronto-recreation/refresh.py` with Python 3.10+ to fetch and validate current CSVs. For a saved export, pass the CSV directory and its YYYY-MM-DD publication date. The date shown is the earlier publication date of the two program feeds. Street and facility details may be older.
- GitHub Actions checks for new City data five times a day at 03:27, 08:27, 13:27, 18:27 and 23:27 UTC. Pushes to main and manual deployments also trigger a refresh. A failed scheduled refresh leaves the last deployment in place. A manual or push deployment can fall back to the checked-in snapshot. Check the Actions log and the displayed date if a feed stops updating.
- The simplified basemap is independent of schedule updates. To rebuild, install Shapely 2 and run `python3 toronto-recreation/basemap.py`. It uses [Neighbourhoods](https://open.toronto.ca/dataset/neighbourhoods/) and [Toronto Centreline](https://open.toronto.ca/dataset/toronto-centreline-tcl/). The optional directory argument reads local neigh.geojson and street.geojson.
- Data files are gzip-compressed JSON. The build also writes JSON for browsers without DecompressionStream. Programs load on demand. Schedule rows hold start day, start minute, end minute, end day, weekday mask, course ID, title and category. Days are calendar dates counted from 1970-01-01. The low bit is Sunday. Zero identifies a single drop-in session.

## Interpretation and checks

Times are Toronto local. Drop-ins use individual dates. Registered courses show the published weekday pattern and date range, including courses in progress. No recurrence is inferred. Variable or conflicting times are omitted from time-specific results. Categories are keyword matches. Neither a listing nor a link confirms availability, eligibility or a reservation.

Run `node toronto-recreation/schedule.test.js` for time zone, DST, date, distance and dataset checks. Run the portfolio build and `npm test` for small screens, map area selection, favourites across reloads, filters and registration links. To spot-check a refresh, compare a venue and a course ID with the City, deny location permission and try a search, then check a filtered date in Toronto time.
