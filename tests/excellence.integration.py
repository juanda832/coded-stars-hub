"""Fictitious QA only. New contextual home, review tours, pilot report and redaction."""
import datetime,http.cookiejar,json,sys,urllib.request,urllib.error,uuid
base=sys.argv[1]
assert base.startswith('http://127.0.0.1:'), 'Isolated QA only'
checks=0
def api(op,path,body=None,status=200,headers=None,method=None):
 global checks
 req=urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json',**(headers or {})},method=method)
 try:
  with op.open(req,timeout=50) as r: code=r.status; d=json.load(r); h=r.headers
 except urllib.error.HTTPError as e: code=e.code; d=json.load(e); h=e.headers
 assert code==status,(path,code,status,d)
 checks+=1
 return d,h
def client(email=None):
 op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
 if email:api(op,'/api/auth',{'email':email+'@example.com','password':'Demo2026!'})
 return op
def req(op,path,body=None,status=200):return api(op,path,body,status)[0]
def items(op,path):return req(op,path)['items']
def review(op,role,**extra):return req(op,'/api/review-session',{'role':role,**extra})
anon,star,other,admin,peer,host=client(),client('star'),client('valentina'),client('isa'),client('ela'),client('host')
api(anon,'/api/home-context',status=401)
api(star,'/api/review-session',{'role':'star','prepareTour':'star'},status=403)
api(admin,'/api/review-session',{'role':'host','prepareTour':'institutional'},status=400)
api(admin,'/api/review-session',{'role':'admin','prepareTour':'institutional','prepareWalkthrough':'success'},status=400)
assert req(host,'/api/home-context')=={'role':'host'}
initial,_=api(star,'/api/home-context')
assert initial['role']=='star' and all(i['kind'] in ['workshop','project','opportunity','resource'] for i in initial['items'])
assert 'joinUrl' not in json.dumps(initial) and 'internalNotes' not in json.dumps(initial)
before=len(items(admin,'/api/activities')); before_peer=len(items(peer,'/api/activities'))
review(admin,'admin',prepareTour='institutional')
workshops=items(admin,'/api/activities')
assert len(workshops)>=2 and any(x['title'].startswith('Demostración ·') for x in workshops)
ids={i['id'] for i in workshops}
review(admin,'admin',prepareTour='institutional')
assert {i['id'] for i in items(admin,'/api/activities')}==ids
assert not ids.intersection({i['id'] for i in items(peer,'/api/activities')})
assert req(admin,'/api/home-context')['role']=='admin'
today=datetime.datetime.now(datetime.timezone.utc).date()
path='/api/institutional-report?from='+str(today-datetime.timedelta(days=7))+'&to='+str(today+datetime.timedelta(days=7))
r,h=api(admin,path)
assert 'no-store' in h['Cache-Control'] and r['pilot']['workshopAttendance']>=1
assert 'starId' not in json.dumps(r) and '@example.com' not in json.dumps(r)
review(admin,'star',prepareTour='star')
summary=req(admin,'/api/home-context')
assert summary['role']=='star'
assert any(i['kind']=='workshop' and i['relation']=='confirmed' for i in summary['items'])
assert any(i['kind']=='project' and i['relation']=='joined' for i in summary['items'])
assert not any(k in json.dumps(summary) for k in ['star-2','accessUrl','deliveries','starId','example.com'])
assert any('Demostración' in i['title'] for i in items(admin,'/api/opportunities'))
project=next(i for i in items(admin,'/api/projects') if i['title'].startswith('Demostración'))
assert project['joined'] and 'managed' not in project and all('memberId' not in m for m in project['workspace']['members'])
req(admin,path,status=403)
review(admin,'exit')
assert len(items(admin,'/api/activities'))==before
assert len(items(peer,'/api/activities'))==before_peer
# Public fields must not expose dedicated private link when accidentally reused.
date=(today+datetime.timedelta(days=12)).isoformat()
url='https://example.com/demo-'+uuid.uuid4().hex[:10]
school='Colegio QA '+uuid.uuid4().hex[:6]
req(admin,'/api/action',{'action':'create','schoolName':school,'date':date,'time':'17:00','hostId':'host-1','program':'Orlando','joinUrl':url,'hostNote':'Nota privada '+url})
m=next(i for i in req(star,'/api/data')['meetings'] if i.get('schoolName')==school)
assert not m.get('joinUrl') and url not in json.dumps(m)
assert req(host,'/api/data')['user']['role']=='host'
req(star,'/api/action',{'action':'request','meetingId':m['id']})
req(admin,'/api/action',{'action':'select','meetingId':m['id'],'userId':'star-1'})
own=next(i for i in req(star,'/api/data')['meetings'] if i['id']==m['id'])
assert own['joinUrl']==url
other_m=next(i for i in req(other,'/api/data')['meetings'] if i['id']==m['id'])
assert not other_m.get('joinUrl') and url not in json.dumps(other_m)
api(star,'/api/auth',status=403,headers={'Origin':'https://malicious.invalid','Sec-Fetch-Site':'cross-site'},method='DELETE')
api(star,'/api/auth',method='DELETE')
api(star,'/api/home-context',status=401)
print(f'Excellence integration: {checks} HTTP checks for actual tours, fixture isolation, idempotence, contextual data, report, private link projection and logout.')
