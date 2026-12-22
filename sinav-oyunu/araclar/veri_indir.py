import sys,json,time,collections
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc
theme,typ,x0,y0,x1,y1=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:7])
s3=fs.S3FileSystem(anonymous=True,region='us-west-2')
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}/',filesystem=s3,format='parquet')
b=lambda k:pc.field('bbox',k)
t0=time.time()
t=d.to_table(filter=(b('xmin')<x1)&(b('xmax')>x0)&(b('ymin')<y1)&(b('ymax')>y0))
import pyarrow.parquet as pq
pq.write_table(t,f'map/{typ}.parquet')
print(typ,t.num_rows,round(time.time()-t0),'s')
if typ=='segment':
    r=t.select(['class','names']).to_pylist()
    print(collections.Counter(x['class'] for x in r).most_common(10)); print(sum(1 for x in r if (x['names'] or {}).get('primary')),'named')
