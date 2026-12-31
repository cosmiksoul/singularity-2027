"""Build the frozen 2026 data from local copies of the public sources.

python tools/snapshot.py .local
Source URLs, dates and units in research/acceleration.md.
Only parses JSON literals from the source HTML. Does not execute scripts.
"""
import csv
import json
import math
from pathlib import Path
import sys

INPUT = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[1] / 'docs' / 'evidence.json'
START, STOP = 2000 * 12, 2026 * 12 + 10


def decode(page, marker):
    return json.JSONDecoder().raw_decode(page.split(marker, 1)[1])[0]


def rates(item):
    # The publisher supplies each annual comparison before capping and weighting.
    vals = [None] * (STOP - START + 1)
    for point in item['values']:
        if 'rate' not in point:
            continue
        end = point['n'] + item['step'] + point.get('hold', 0)
        for month in range(max(point['n'], START), min(end, STOP + 1)):
            vals[month - START] = round(point['rate'], 10)
    return vals


def trace(item):
    # Independent visual scale, no smoothing. Gaps split the sparkline.
    pts = item['values']
    vals = [(1 / p['value'] if item['down'] else p['value']) for p in pts]
    top = item.get('ceiling') or max(vals)
    segments = []
    for i, p in enumerate(pts):
        if i == 0 or p.get('cut') or p['n'] - pts[i-1]['n'] > item['step']:
            segments.append([])
        segments[-1].append([p['n'] - START, round(vals[i] / top, 5)])
    return segments


def composite(page):
    raw = decode(page, 'const {components,index}=')
    series = raw['index']['values']
    assert [p['n'] for p in series] == list(range(START, STOP + 1))
    inputs = []
    for item in raw['components']:
        if not item['weight']:
            continue
        assert item['weight'] == .025
        row = dict(id=item['k'], name=item['title'], group=item['family'], rates=rates(item))
        if item.get('trace'):
            row['trace'] = trace(item)
        inputs.append(row)
    assert len(inputs) == 40
    return dict(observed=[round(p['value'], 6) for p in series],
                counts=[p['count'] for p in series], inputs=inputs)


def read_csv(name):
    with (INPUT / name).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def capacity():
    sites = read_csv('epoch-sites.csv')
    timeline = sorted(read_csv('epoch-timelines.csv'), key=lambda r: r['Date'])
    assert len(sites) == len(set(r['Data center'] for r in timeline)) == 102
    assert {s['Name'] for s in sites} == {r['Data center'] for r in timeline}
    result = []
    for yr in range(2023, 2028):
        for suffix in ['03-31', '06-30', '09-30', '12-31']:
            day = f'{yr}-{suffix}'
            rows = {r['Data center']: r for r in timeline if r['Date'] and r['Date'] <= day}
            def total(key, unit):
                return round(sum(float(r[key] or 0) for r in rows.values()) / unit, 6)
            result.append(dict(date=day,
                               active=sum(float(r['H100 equivalents'] or 0) > 0 for r in rows.values()),
                               millions=total('H100 equivalents', 1e6),
                               itGW=total('IT power (MW)', 1000),
                               facilityGW=total('Power (MW)', 1000)))
    for field, column, unit in [('millions', 'Current H100 equivalents', 1e6),
                                ('itGW', 'Current power (MW)', 1000)]:
        check = sum(float(s[column] or 0) for s in sites) / unit
        assert math.isclose(result[15][field], check, abs_tol=.000001)
    by_country = {}
    for site in sites:
        country = site['Country']
        by_country[country] = by_country.get(country, 0) + float(site['Current H100 equivalents'] or 0)
    result[15]['millionsByCountry'] = {
        name: round(amt / 1e6, 6) for name, amt in sorted(by_country.items()) if amt > 0
    }
    return result


page = (INPUT / 'index-data.html').read_text(encoding='utf-8')
court_page = (INPUT / 'courts.html').read_text(encoding='utf-8')
court_data = decode(court_page, '<script id="graphData" type="application/json">')
timeline = court_data['timeline']
dates = [f'{year}-{quarter * 3 - 2:02d}' for year in range(2023, 2027)
         for quarter in range(1, 5) if (year, quarter) >= (2023, 2)]
assert timeline['labels'] == [f'Q{int(d[-2:]) // 3 + 1} {d[:4]}' for d in dates]
counts = timeline['decision_per_quarter']
assert len(dates) == len(counts) == 15
assert sum(counts) == court_data['n_total'] == 2478
data = dict(index=composite(page), capacity=capacity(), rulings=list(zip(dates, counts)))
OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
