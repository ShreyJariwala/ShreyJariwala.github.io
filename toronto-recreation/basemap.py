"""Regenerate the simplified vector background separately from daily schedules.
Run with Python 3 and shapely 2, optionally with a local GeoJSON folder.
"""
import json
import sys
from collections import defaultdict
from pathlib import Path
from shapely import union_all
from shapely.geometry import shape
from shapely.ops import linemerge
from refresh import download, resources, save


def features(name, package):
    if len(sys.argv) > 1:
        data = (Path(sys.argv[1]) / (name + '.geojson')).read_bytes()
    else:
        data = download(next(r['url'] for r in resources(package)
                             if '4326.geojson' in r['name']))
    return json.loads(data)['features']


def line(points):
    return [[round((x + 80) * 10000), round((44 - y) * 10000)] for x, y, *_ in points]


areas = [shape(f['geometry']) for f in features('neigh', 'neighbourhoods')]
boundary = union_all(areas).simplify(.0003)
land = [line(p.exterior.coords) for p in getattr(boundary, "geoms", [boundary]) if p.area > .000002]
roads = defaultdict(list)
for f in features('street', 'toronto-centreline-tcl'):
    kind = f['properties']['FEATURE_CODE_DESC']
    if kind in ('Major Arterial', 'Expressway', 'River'):
        roads[kind].extend(shape(f['geometry']).geoms)


def paths(kind):
    return [line(part.simplify(.00035).coords)
            for part in linemerge(roads[kind]).geoms if part.length > .001]


save('map', [land, paths('River'), paths('Major Arterial'), paths('Expressway')])
