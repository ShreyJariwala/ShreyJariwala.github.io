"""Build a versioned, compact snapshot from Toronto Open Data (stdlib only)."""
import csv
import gzip
import io
import json
import sys
import time
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path
from urllib.request import urlopen

OUT = Path(__file__).resolve().parents[1] / 'public' / 'toronto-recreation'
PROGRAMS = 'registered-programs-and-drop-in-courses-offering'
PARKS = 'parks-and-recreation-facilities'
# Municipal address points for venues missing from the facilities geometry.
# Use only when the City's street address still matches.
POINTS = {
    '140 cheritan ave': [-79.40958, 43.72137],
    '30 harefield dr': [-79.56952, 43.72972],
    '1755 lake shore blvd w': [-79.45637, 43.63766],
    '1867 lake shore blvd e': [-79.30467, 43.66506],
    '4169 bathurst st': [-79.43392, 43.75451],
    '50 wabash ave': [-79.44307, 43.64804],
    '155 falstaff ave': [-79.49588, 43.71757],
    '276 davisville ave': [-79.38538, 43.70098],
}


def download(url):
    for attempt in range(3):
        try:
            with urlopen(url, timeout=90) as response:
                return response.read()
        except OSError:
            if attempt == 2:
                raise
            time.sleep(3)


def resources(package):
    url = 'https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/package_show?id='
    return json.loads(download(url + package))['result']['resources']


def save(name, data):
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode()
    packed = gzip.compress(payload, mtime=0)
    (OUT / (name + '.bin')).write_bytes(packed)
    print(name, len(packed), 'bytes')


def day(value):
    return (value - date(1970, 1, 1)).days


def minutes(row, prefix, suffix='Min'):
    h, m = int(row[prefix + ' Hour']), int(row[prefix + ' ' + suffix])
    if not (0 <= h <= 24 and 0 <= m < 60 and h * 60 + m <= 1440):
        raise ValueError('Invalid time')
    return h * 60 + m


def build(rows, updated):
    courses = defaultdict(list)
    for registered, dataset in enumerate(['drop-in', 'registered-programs']):
        for r in rows(dataset):
            mask = 0
            if registered:
                first, last = [datetime.strptime(s, '%b-%d-%Y').date()
                               for s in r['From To'].split(' to ')]
                for weekday in r['Days of The Week'].split(','):
                    mask |= 1 << 'Sun Mon Tue Wed Thu Fri Sat'.split().index(weekday.strip())
                title, category = r['Activity Title'], r['Program Category']
            else:
                first = date.fromisoformat(r['First Date'])
                last = date.fromisoformat(r['Last Date'])
                if first != last:
                    raise ValueError('Expected one drop-in date per row')
                title = r['Course Title']
                category = r['Section'].replace(' - Drop-In', '').replace(' Drop-In', '')
            start = minutes(r, 'Start', 'Min' if registered else 'Minute')
            end = minutes(r, 'End')
            if registered and (mask.bit_count() > 1 or end <= start):
                # Different weekdays can have different schedules.
                start, end = -1, -1
            if last < first or (not registered and end <= start):
                raise ValueError('Invalid schedule')
            courses[int(r['Location ID'])].append(
                [day(first), start, end, day(last), mask, int(r['Course_ID']), title, category])
    for items in courses.values():
        items.sort()

    facilities = defaultdict(set)
    for r in rows('facilities'):
        facilities[int(r['Location ID'])].add(r['Facility Type (Display Name)'])
    parks = {}
    for r in rows('parks-and-recreation-facilities-4326'):
        key = int(r['LOCATIONID'])
        if key not in parks or r['TYPE'] != 'Park':
            parks[key] = r
        facilities[key].update(a.strip() for a in r['AMENITIES'].split(','))
    locations = {int(r['Location ID']): r for r in rows('locations')}
    places = []
    for key in sorted(parks.keys() | locations.keys()):
        p, loc = parks.get(key, {}), locations.get(key, {})
        name = loc.get('Location Name') or p['ASSET_NAME'].title()
        addr = p.get('ADDRESS') or ' '.join(loc[k] for k in (
            'Street No', 'Street No Suffix', 'Street Name', 'Street Type',
            'Street Direction') if loc[k])
        point = POINTS.get(addr.lower())
        if p:
            point = json.loads(p['geometry'])['coordinates'][0]
        if point:
            lon, lat = point
            if not (-79.7 < lon < -79.1 and 43.55 < lat < 43.88):
                raise ValueError('Unexpected coordinates')
            point = [round(lon, 5), round(lat, 5)]
        district = loc.get('District', '').replace('Toronto and East York', 'Toronto East York')
        amenities = sorted(facilities[key] - {''})
        if not p and key not in courses and not amenities:
            continue
        places.append([key, name, addr, district, p.get('TYPE', 'Program location'),
                       point, amenities, loc.get('Accessibility', '')])
    if len(parks) < 1500 or len(courses) < 100 or courses.keys() - {r[0] for r in places}:
        raise ValueError('Incomplete location data')
    print(len(places), 'places,', sum(len(v) for v in courses.values()), 'listings')
    if not all(any(bool(c[4]) == kind for items in courses.values() for c in items)
               for kind in (False, True)):
        raise ValueError('Missing drop-ins or registered courses')
    save('places', dict(updated=updated, places=places))
    save('programs', dict(updated=updated, courses=courses))


def main():
    if len(sys.argv) == 3:
        updated = date.fromisoformat(sys.argv[2]).isoformat()

        def read(key):
            return (Path(sys.argv[1]) / (key + '.csv')).read_bytes()
    else:
        sources = {r['url'].split('/')[-1][:-4]: r for slug in (PROGRAMS, PARKS)
                   for r in resources(slug) if r['url'].endswith('.csv')}
        updated = min(sources[key]['last_modified'][:10]
                      for key in ('registered-programs', 'drop-in'))

        def read(key):
            return download(sources[key]['url'])

    def rows(key):
        reader = csv.DictReader(io.StringIO(read(key).decode('utf-8-sig')))
        for row in reader:
            yield {k: '' if v == 'None' else v.strip() for k, v in row.items()}

    build(rows, updated)


if __name__ == '__main__':
    main()
