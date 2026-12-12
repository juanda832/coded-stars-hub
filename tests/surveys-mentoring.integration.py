"""Isolated demo HTTP QA for surveys and supervised sample mentoring."""
import concurrent.futures
import datetime as dt
import http.cookiejar
import json
import sqlite3
import sys
import urllib.error
import urllib.request
import uuid
from urllib.parse import urlparse

base=sys.argv[1].rstrip('/')
assert urlparse(base).hostname in {'127.0.0.1','localhost','::1'}, 'Use a disposable local demo server'
checks=0

def check(label,actual,expected):
    global checks
    assert actual == expected,(label,actual,expected)
    checks+=1

def call(client, route, payload=None, status=200, headers=None):
    req=urllib.request.Request(base+route,data=None if payload is None else json.dumps(payload).encode(),headers={'Content-Type':'application/json',**(headers or {})})
    try:
        with client.open(req,timeout=45) as res: code,body,actual_headers=res.status,json.load(res),res.headers
    except urllib.error.HTTPError as err: code,body,actual_headers=err.code,json.load(err),err.headers
    if status is not None: check(f'{route} {payload and payload.get("action")} {body if code != status else ""}',code,status)
    if route.startswith('/api/surveys') or route.startswith('/api/mentoring'):
        check('private no-store',actual_headers['Cache-Control'],'private, no-store')
    return code,body

def client(email=None):
    result=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    if email: call(result,'/api/auth',{'email':email,'password':'Demo2026!'})
    return result

def post(c,path,status=200,**payload): return call(c,path,payload,status)[1]
def get(c,path): return call(c,path)[1]
def pick(items,id): return next(item for item in items if item['id']==id)
def iso(offset): return (dt.datetime.now(dt.timezone.utc)+dt.timedelta(seconds=offset)).isoformat(timespec='milliseconds').replace('+00:00','Z')

admin=client('isa@example.com')
reviewer2=client('ela@example.com')
star=client('star@example.com')
star2=client('valentina@example.com')
star3=client('nicolas@example.com')
star4=client('camila@example.com')
host=client('host@example.com')
anon=client()
S='/api/surveys'
M='/api/mentoring'
id=str(uuid.uuid4())
draft=dict(action='save',id=id,version=0,title='Encuesta ficticia',description='Opinión de ensayo',topic='workshop',
           audience='all',privacy='confidential',opensAt=iso(-600),closesAt=iso(36000),
           questions=[{'kind':'choice','prompt':'Interés','options':['Sí','No']},
                      {'kind':'multiple','prompt':'Sesiones','options':['A','B','C']},
                      {'kind':'scale','prompt':'Valoración'},
                      {'kind':'text','prompt':'Comentario'}])
respond=lambda survey,v,answer: dict(action='respond',id=survey,version=v,answers=answer,acceptText=True)
answers=[0,[0,2],5,'Práctica de prueba']

# Survey permissions, concurrency, privacy and aggregates.
call(anon,S,status=401)
call(star,S,draft,status=403)
call(admin,S,draft,status=403,headers={'Origin':'https://evil.example'})
created=pick(post(admin,S,**draft)['items'],id)
check('draft created',created['phase'],'draft')
check('draft hidden',any(item['id']==id for item in get(star,S)['items']),False)
post(admin,S,action='publish',id=id,version=created['version'])
item=pick(get(star,S)['items'],id)
check('published open phase',item['phase'],'open')
check('no admin-only response metadata for respondent',set(item)&{'responseTotal','result','responseCount'},set())
post(star,S,400,**{**respond(id,item['version'],answers),'acceptText':False})
post(star,S,400,**respond(id,item['version'],[0,[0,0],5,'']))
post(star,S,400,**respond(id,item['version'],[0,[0],5,'fake@example.com']))
payload=respond(id,item['version'],answers)
second_same=client('star@example.com')
# Competing requests by the same account must never count twice.
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    results=[pool.submit(call,c,S,payload,None) for c in (star,second_same)]
    check('one duplicate submission wins',sorted(f.result()[0] for f in results),[200,409])
check('responded receipt for star',pick(get(star,S)['items'],id)['answered'],True)
check('unanswered for another star',pick(get(star2,S)['items'],id)['answered'],False)
check('results hidden during confidential collection',pick(get(admin,S+'?results='+id)['items'],id)['result'],{'total':None,'withheld':True,'questions':[]})
check('results not disclosed on respondent request',pick(get(star,S+'?results='+id)['items'],id).get('result'),None)
for c in (star2,star3,star4,host):
    post(c,S,**respond(id,item['version'],[1,[1],3,'Comentario de prueba']))
closed=pick(post(admin,S,action='close',id=id,version=item['version'])['items'],id)
check('closed is manual',closed['phase'],'closed')
result=pick(get(admin,S+'?results='+id)['items'],id)['result']
check('total accurate',result['total'],5)
check('choice aggregate',result['questions'][0]['counts'],[1,4])
check('multiple selections aggregate',result['questions'][1]['counts'],[1,4,1])
check('scale aggregate',result['questions'][2]['counts'],[0,0,4,0,1])
check('no per-person answers or identities',set(result),{'total','withheld','questions'})
post(star,S,409,**payload)
post(admin,S,409,action='close',id=id,version=item['version'])
post(admin,S,action='archive',id=id,version=closed['version'])
check('archived hidden from respondent',any(row['id']==id for row in get(star,S)['items']),False)

small=str(uuid.uuid4())
created=pick(post(admin,S,**{**draft,'id':small,'privacy':'identified','audience':'star'})['items'],small)
opened=pick(post(admin,S,action='publish',id=small,version=created['version'])['items'],small)
check('audience host excluded',any(row['id']==small for row in get(host,S)['items']),False)
post(host,S,404,**respond(small,opened['version'],answers))
post(star,S,**respond(small,opened['version'],answers))
post(admin,S,action='close',id=small,version=opened['version'])
check('sparse group remains withheld',pick(get(admin,S+'?results='+small)['items'],small)['result'],{'total':1,'withheld':True,'questions':[]})

# Inspect only the explicitly disposable local database for separation of stored ballots.
if len(sys.argv)>2:
    db = sqlite3.connect('file:'+sys.argv[2]+'?mode=ro',uri=True)
    try:
        receipts=[json.loads(row[0]) for row in db.execute("SELECT json FROM records WHERE collection='academy_survey_receipts'")]
        anon_receipts=[r for r in receipts if r['surveyId']==id]
        check('confidential receipts only contain survey and receipt',all(set(r)=={'surveyId','received'} for r in anon_receipts),True)
        check('exactly five separated receipts',len(anon_receipts),5)
        check('identified mode explicitly retained in separate record',next(r for r in receipts if r['surveyId']==small)['userId'],'star-1')
    finally: db.close()

# Supervised mentoring: fictional role checks, manual sequence, overlap and isolation.
call(anon,M,status=401)
check('host cannot use mentoring',get(host,M),{'enabled':False,'mentors':[],'requests':[]})
check('explicit local demo allowed',get(star,M)['enabled'],True)
mentor_form=dict(action='mentor-save',version=0,area='ai',modality='online',availability='Tardes en el recorrido')
post(star,M,403,**mentor_form)
post(host,M,403,**mentor_form)
post(admin,M,400,**{**mentor_form,'availability':'fake@example.com'})
before={row['id'] for row in get(admin,M)['mentors']}
mentor=next(row for row in post(admin,M,**mentor_form)['mentors'] if row['id'] not in before)
check('mentor profile contains no name/contact fields',set(mentor),{'id','version','number','area','modality','availability','status'})
post(star,M,400,action='request',mentorId=mentor['id'],objective='Contacta en https://example.com')
request=next(row for row in post(star,M,action='request',mentorId=mentor['id'],objective='Aprender lógica de prueba')['requests'] if row['mentorId']==mentor['id'])
check('no automatic selection',request['status'],'requested')
check('other Star cannot see this request',any(row['id']==request['id'] for row in get(star2,M)['requests']),False)
check('no private Star id in API',set(request)&{'starId','email','phone'},set())
post(star,M,409,action='request',mentorId=mentor['id'],objective='Duplicada')
post(admin,M,409,action='mentor-archive',id=mentor['id'],version=mentor['version'])
post(star2,M,404,action='withdraw',id=request['id'],version=request['version'])
agenda=dict(action='confirm',id=request['id'],version=request['version'],startsAt=iso(3600),durationMinutes=30,agenda='Práctica supervisada ficticia')
post(star,M,409,**agenda)
# Independent administrators attempt to confirm simultaneously.
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    results=[pool.submit(call,c,M,agenda,None) for c in (admin,reviewer2)]
    check('only one concurrent admin confirmation wins',sorted(f.result()[0] for f in results),[200,409])
confirmed=pick(get(star,M)['requests'],request['id'])
check('confirmation and schedule visible to Star',confirmed['status'],'confirmed')
other=next(row for row in post(star2,M,action='request',mentorId=mentor['id'],objective='Practicar programación')['requests'] if row['mentorId']==mentor['id'])
post(admin,M,409,**{**agenda,'id':other['id'],'version':other['version']})
post(star2,M,action='withdraw',id=other['id'],version=other['version'])
rescheduled=pick(post(admin,M,**{**agenda,'action':'reschedule','version':confirmed['version'],'startsAt':iso(7200)})['requests'],request['id'])
post(star,M,409,action='evaluate',id=request['id'],version=rescheduled['version'],rating=5,comment='')
done=pick(post(admin,M,action='complete',id=request['id'],version=rescheduled['version'],result='Resultado del ensayo de lógica')['requests'],request['id'])
evaluation=pick(post(star,M,action='evaluate',id=request['id'],version=done['version'],rating=4,comment='Ejercicio de ejemplo')['requests'],request['id'])
check('evaluation persisted',evaluation['evaluation'],{'rating':4,'comment':'Ejercicio de ejemplo'})
post(star,M,409,action='evaluate',id=request['id'],version=evaluation['version'],rating=3,comment='')
archived=pick(post(admin,M,action='mentor-archive',id=mentor['id'],version=mentor['version'])['mentors'],mentor['id'])
check('profile archived',archived['status'],'archived')
check('profile hidden from unrelated Star',any(row['id']==mentor['id'] for row in get(star3,M)['mentors']),False)
post(star,M,404,action='request',mentorId=mentor['id'],objective='Solicitud nueva')

# Same coordinator opens isolated review; another review and main demo cannot access those records.
post(admin,'/api/review-session',role='admin')
check('review scope excludes local demo requests',get(admin,M)['requests'],[])
review_mentor=post(admin,M,**mentor_form)['mentors'][0]
post(admin,'/api/review-session',role='star')
review_request=post(admin,M,action='request',mentorId=review_mentor['id'],objective='Ejemplo privado del recorrido')['requests'][0]
post(reviewer2,'/api/review-session',role='admin')
check('different reviewer cannot see fictional requests',get(reviewer2,M)['requests'],[])
check('different reviewer cannot see fictional profiles',get(reviewer2,M)['mentors'],[])
post(admin,'/api/review-session',role='admin')
check('same reviewer role switch preserves fake case',pick(get(admin,M)['requests'],review_request['id'])['status'],'requested')
post(admin,'/api/review-session',role='exit')
check('review not leaked to main demo',any(row['id']==review_mentor['id'] for row in get(admin,M)['mentors']),False)
print(f'{checks} survey/mentoring HTTP and storage checks passed.')
