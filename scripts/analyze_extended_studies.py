import pathlib, json, zipfile, hashlib, sys
import pandas as pd
import numpy as np
sys.stdout.reconfigure(encoding='utf-8')
import argparse
parser=argparse.ArgumentParser(description="Reproduce national and age-group HPS comparisons from original ZIPs.")
parser.add_argument('--raw-dir',required=True,type=pathlib.Path)
parser.add_argument('--output-dir',required=True,type=pathlib.Path)
args=parser.parse_args()
ROOT=pathlib.Path(__file__).resolve().parents[1]
RAW=args.raw_dir
OUT=args.output_dir;OUT.mkdir(parents=True,exist_ok=True)
manifest=json.loads((ROOT/'audit/extended/input_manifest.json').read_text())
fingerprints={r['file']:r['sha256'] for r in manifest}
fields=['SCRAM','PWEIGHT','TBIRTH_YEAR','THHLD_NUMPER','SOCIAL1','SOCIAL2','SUPPORT1','SUPPORT2','ANYWORK','ANXIOUS','LONGCOVID','SYMPTMNOW','SYMPTMIMPCT','ACCESS_TRANSP','RSNNOWRKRV','EXPNS_DIF','TWDAYS','TWDAYS_RESP']
results=[];audit=[]
def estimate(df,weights,reps,mask,outcome,valid_codes,yes_codes,study,group,age,cycle):
    eligible=mask.to_numpy();valid=eligible&df[outcome].isin(valid_codes).to_numpy();yes=df[outcome].isin(yes_codes).to_numpy()
    n=int(valid.sum());missing=int(eligible.sum()-n)
    if not n:return
    w=weights[valid];r=reps[valid];y=yes[valid];den=w.sum();p=(w*y).sum()/den;eff=den**2/(w*w).sum()
    rd=r.sum(axis=0)
    assert (rd>0).all()
    pr=(r*y[:,None]).sum(axis=0)/rd;se=np.sqrt(4/80*np.sum((pr-p)**2));supp=n<100 or eff<30
    results.append(dict(study=study,group=group,age=age,cycle=cycle,outcome=outcome,pct=None if supp else p*100,ci90_lower=None if supp else max(0,(p-1.645*se)*100),ci90_upper=None if supp else min(1,(p+1.645*se))*100,valid_n=n,effective_n=eff,missing_n=missing,eligible_n=int(eligible.sum()),suppressed=supp))
for cycle in range(1,10):
    path=next(RAW.glob(f'*Cycle{cycle:02d}_PUF_CSV.zip'))
    digest=hashlib.sha256(path.read_bytes()).hexdigest();assert digest==fingerprints[path.name],path
    with zipfile.ZipFile(path) as z:
        name=next(n for n in z.namelist() if n.endswith('.csv') and 'repwgt' not in n)
        repname=next(n for n in z.namelist() if n.endswith('.csv') and 'repwgt' in n)
        with z.open(name) as f:df=pd.read_csv(f,usecols=lambda c:c in fields,dtype={'SCRAM':str})
        with z.open(repname) as f:rw=pd.read_csv(f,usecols=lambda c:c=='SCRAM' or c.startswith('PWEIGHT'),dtype={'SCRAM':str})
    assert df.SCRAM.is_unique and rw.SCRAM.is_unique
    joined=df[['SCRAM']].merge(rw,on='SCRAM',how='left',validate='one_to_one',indicator=True)
    assert joined['_merge'].eq('both').all() and len(joined)==len(df)
    rc=[c for c in rw.columns if c!='SCRAM' and c!='PWEIGHT'];assert len(rc)==80
    weights=df.PWEIGHT.to_numpy(float);reps=joined[rc].to_numpy(float)
    assert np.isfinite(weights).all() and (weights>0).all() and np.isfinite(reps).all() and (reps>=0).all()
    years=2024-df.TBIRTH_YEAR;ages={'All adults':pd.Series(True,index=df.index),'18–34':years.between(18,34),'35–64':years.between(35,64),'65+':years.ge(65)}
    def social(mask,study,group,stratify=True):
        for age,am in (ages.items() if stratify else [('All adults',ages['All adults'])]):
            for col,valid,yes in [('SOCIAL2',range(1,6),[1,2]),('SOCIAL1',range(1,6),[3,4,5])]:
                estimate(df,weights,reps,mask&am,col,valid,yes,study,group,age,cycle)
    for col,study in [('SUPPORT1','Phone contact'),('SUPPORT2','In-person contact')]:
        for value,label in [(1,'Less than weekly'),(2,'1–2 times a week'),(3,'3–4 times a week'),(4,'5+ times a week')]:social(df[col].eq(value),study,label)
    social(df.THHLD_NUMPER.eq(1),'Household size','Lives alone')
    social(df.THHLD_NUMPER.between(2,40),'Household size','Lives with others')
    if 'ACCESS_TRANSP' in df:
        for mask,label in [(df.ACCESS_TRANSP.eq(1),'Enough transportation'),(df.ACCESS_TRANSP.eq(2),'Enough, but not preferred kinds'),(df.ACCESS_TRANSP.isin([3,4,5]),'Sometimes or more often not enough')]:social(mask,'Transportation',label)
    long_yes=[1] if cycle<=3 else [1,2,3]
    long_no=2 if cycle<=3 else 4
    assert set(df.LONGCOVID.dropna().unique()) <= set([-99,-88,1,2] if cycle<=3 else [-99,-88,1,2,3,4])
    for mask,label in [(df.LONGCOVID.eq(long_no),'No long-term symptoms reported'),(df.LONGCOVID.isin(long_yes)&df.SYMPTMNOW.eq(1),'Long-term symptoms, current'),(df.LONGCOVID.isin(long_yes)&df.SYMPTMNOW.eq(2),'Long-term symptoms, no longer current')]:
        for age,am in ages.items():
            estimate(df,weights,reps,mask&am,'ANYWORK',[1,2],[1],'Long COVID and work',label,age,cycle)
    current=df.LONGCOVID.isin(long_yes)&df.SYMPTMNOW.eq(1)
    for value,label in [(1,'Activities reduced a lot'),(2,'Activities reduced a little'),(3,'Activities not reduced')]:
        for age,am in ages.items():estimate(df,weights,reps,current&df.SYMPTMIMPCT.eq(value)&am,'ANYWORK',[1,2],[1],'Current long COVID limitations and work',label,age,cycle)
    estimate(df,weights,reps,ages['All adults'],'EXPNS_DIF',[1,2,3,4],[3,4],'Baseline check','All adults','All adults',cycle)
    audit.append(dict(long_covid_yes_codes=long_yes,long_covid_no_code=long_no,cycle=cycle,file=path.name,sha256=digest,raw_rows=len(df),replicate_weights=len(rc),transport_present='ACCESS_TRANSP' in df))
    print('Finished cycle',cycle,'rows',len(df),'estimates',len(results),flush=True)
    pd.DataFrame(results).to_csv(OUT/'exploratory_estimates.csv',index=False)
    (OUT/'input_audit.json').write_text(json.dumps(audit,indent=2),encoding='utf-8')
print('Completed',len(results),'national and age-stratified exploratory estimates. No respondent records exported.',flush=True)
