"""Integrated role, localization, aggregated report and assistant smoke against isolated QA only."""
import datetime,http.cookiejar,json,sys,urllib.request,urllib.error,uuid
base=sys.argv[1]
assert base.startswith('http://127.0.0.1:'), 'Only isolated local QA'
checks=0
def api(client,path,body=None,status=200):
    global checks
    req=urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json'})
    try:
        with client.open(req,timeout=40) as r: code=r.status; data=json.load(r); headers=r.headers
    except urllib.error.HTTPError as err: code=err.code; data=json.load(err); headers=err.headers
    assert code==status,(path,code,status,data)
    checks+=1
    return data,headers
def client(email=None):
    op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    if email:api(op,'/api/auth',{'email':email+'@example.com','password':'Demo2026!'})
    return op
anon,star,host,admin=client(),client('star'),client('host'),client('isa')
paths=['activities','generations','projects','resources','surveys','mentoring','institutional-report']
month=datetime.datetime.now(datetime.timezone.utc).date().replace(day=1).isoformat()
today=datetime.datetime.now(datetime.timezone.utc).date().isoformat()
reportpath='/api/institutional-report?from='+month+'&to='+today
for path in paths:
    url=reportpath if path=='institutional-report' else '/api/'+path
    api(anon,url,status=401)
for op in (star,host):api(op,reportpath,status=403)
for path in ['activities','generations']:
    api(host,'/api/'+path,status=403)
for op in (star,host):api(op,'/api/resources');api(op,'/api/surveys')
api(admin,'/api/institutional-report?from=2026-02-30&to=2026-03-01',status=400)
r,h=api(admin,reportpath); assert 'no-store' in h['Cache-Control']
assert {'jdp','activities','community','projects','surveys','resources','mentoring'}.issubset(r)
assert r['jdp']['held']+r['jdp']['notHeld']+r['jdp']['missingHeld']==r['jdp']['reportable']
assert 'averageEvaluation' in r['activities']
assert '@example.com' not in json.dumps(r) and 'joinUrl' not in json.dumps(r)
for op,question,target in [(star,'ver talleres','Talleres'),(star,'recursos','Recursos'),(admin,'proyectos','Proyectos'),(host,'encuestas','Encuestas'),(host,'resources','Recursos')]:
    reply,_=api(op,'/api/assistant',{'message':question,'requestId':str(uuid.uuid4()),'conversationId':None})
    answer=reply['conversation']['messages'][-1]['answer']
    assert any(a.get('section')=='Academia' and a.get('view')==target for a in answer['actions']),(question,answer)
print(f'Integrated ecosystem smoke passed ({checks} HTTP checks): role restrictions, private aggregate, invalid date, denominator identity, new assistant routes.')
