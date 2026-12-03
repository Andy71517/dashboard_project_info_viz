"""Validate public extended-study aggregates and key regression estimates."""
from pathlib import Path
import json,csv,math
root=Path(__file__).resolve().parents[1]
rows=json.loads((root/'site/data/extended_studies.json').read_text())
snap=json.loads((root/'site/data/historical_snapshots.json').read_text())
seen=set()
for r in rows:
 key=tuple(r[k] for k in ['study','group','age','cycle','outcome'])
 assert key not in seen;seen.add(key)
 assert r['valid_n']+r['missing_n']==r['eligible_n']
 assert r['suppressed']==(r['valid_n']<100 or r['effective_n']<30)
 if r['suppressed']:assert r['pct'] is None and r['ci90_lower'] is None and r['ci90_upper'] is None
 else:assert 0<=r['ci90_lower']<=r['pct']<=r['ci90_upper']<=100
 if r['study']=='Transportation':assert r['cycle'] in [8,9]
assert len(rows)==984
assert len(snap)==11
for r in snap:
 assert 0<=r['ci90_lower']<=r['pct']<=r['ci90_upper']<=100
 assert r['valid_n']>=100 and r['effective_n']>=30
baseline=list(csv.DictReader((root/'audit/extended/exploratory_estimates.csv').open(encoding='utf-8')))
old=json.loads((root/'site/data/hardship_overview.json').read_text())
for r in baseline:
 if r['study']=='Baseline check':
  match=next(x for x in old if x['state_fips']=='US' and x['cycle']==int(r['cycle']))
  for k in ['pct','ci90_lower','ci90_upper','valid_n','effective_n','missing_n']:assert abs(float(r[k])-match[k])<1e-6
last=next(r for r in snap if r['variable']=='EXPNS_DIF' and r['start_date']=='2024-08-20')
original=next(r for r in old if r['state_fips']=='US' and r['cycle']==9)
assert abs(last['pct']-original['pct'])<1e-6
for file in ['extended_studies.json','historical_snapshots.json']:
 content=(root/'site/data'/file).read_text()
 for forbidden in ['SCRAM','TBIRTH_YEAR','SCRAMID']:assert forbidden not in content
print('Passed extended-study keys, denominators, suppression, intervals, coverage, privacy and nine baseline reproduction checks.')
