import pathlib,json,hashlib,zipfile,sys
import pandas as pd
import numpy as np
sys.stdout.reconfigure(encoding='utf-8')
import argparse
parser=argparse.ArgumentParser(description="Reproduce dated HPS snapshots, not annual averages.")
parser.add_argument('--raw-dir',required=True,type=pathlib.Path)
parser.add_argument('--output-dir',required=True,type=pathlib.Path)
args=parser.parse_args()
ROOT=pathlib.Path(__file__).resolve().parents[1]
raw=args.raw_dir;out=args.output_dir;out.mkdir(parents=True,exist_ok=True)
manifest={r['file']:r for r in json.loads((ROOT/'audit/extended/input_manifest.json').read_text())}
periods=[('HPS_Week01_PUF_CSV.zip','2020-04-23','2020-05-05'),('HPS_Week13_PUF_CSV.zip','2020-08-19','2020-08-31'),('HPS_Week22_PUF_CSV.zip','2021-01-06','2021-01-18'),('HPS_Week41_PUF_CSV.zip','2021-12-29','2022-01-10'),('HPS_Week63_PUF_CSV.zip','2023-10-18','2023-10-30'),('HPS_Phase4-2Cycle09_PUF_CSV.zip','2024-08-20','2024-09-16')]
rows=[];audit=[]
for filename,start,end in periods:
 path=raw/filename;record=manifest[filename];sha=hashlib.sha256(path.read_bytes()).hexdigest();assert sha==record['sha256']
 with zipfile.ZipFile(path) as z:
  a=next(n for n in z.namelist() if n.endswith('.csv') and 'repwgt' not in n);b=next(n for n in z.namelist() if n.endswith('.csv') and 'repwgt' in n)
  d=pd.read_csv(z.open(a),usecols=lambda c:c in ['SCRAM','PWEIGHT','CURFOODSUF','EXPNS_DIF'],dtype={'SCRAM':str})
  r=pd.read_csv(z.open(b),usecols=lambda c:c=='SCRAM' or c.startswith('PWEIGHT'),dtype={'SCRAM':str})
 assert d.SCRAM.is_unique and r.SCRAM.is_unique
 merged=d[['SCRAM']].merge(r,on='SCRAM',validate='one_to_one',how='left',indicator=True);assert merged._merge.eq('both').all()
 rc=[c for c in r if c.startswith('PWEIGHT')];assert len(rc)==80
 w=d.PWEIGHT.to_numpy(float);rw=merged[rc].to_numpy(float)
 for col,label in [('CURFOODSUF','Sometimes or often not enough food'),('EXPNS_DIF','Somewhat or very difficult to pay expenses')]:
  if col not in d:continue
  valid=d[col].isin([1,2,3,4]).to_numpy();y=d[col].isin([3,4]).to_numpy()[valid];v=w[valid];vr=rw[valid];p=np.sum(v*y)/v.sum();pr=np.sum(vr*y[:,None],axis=0)/vr.sum(axis=0);se=np.sqrt(4/80*np.sum((pr-p)**2))
  rows.append(dict(variable=col,label=label,start_date=start,end_date=end,pct=p*100,ci90_lower=max(0,(p-1.645*se)*100),ci90_upper=min(100,(p+1.645*se)*100),valid_n=int(valid.sum()),missing_n=int((~valid).sum()),effective_n=v.sum()**2/np.sum(v*v),suppressed=False))
 audit.append(dict(file=filename,sha256=sha,rows=len(d),start_date=start,end_date=end,url=record['url']))
 print('Prepared',filename,len(d),flush=True)
(out/'historical_snapshots.json').write_text(json.dumps(rows,indent=2),encoding='utf-8')
(out/'historical_input_audit.json').write_text(json.dumps(audit,indent=2),encoding='utf-8')
print(json.dumps(rows,indent=2))
