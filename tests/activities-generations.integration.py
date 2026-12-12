"""Round trips for the Academy. Run only against an isolated fictitious local Hub."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from http.cookiejar import CookieJar
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import HTTPCookieProcessor, Request, build_opener
from uuid import uuid4
import json, sys

base=sys.argv[1].rstrip('/')
assert urlparse(base).hostname in ['localhost','127.0.0.1','::1'], 'Never use production'
activities='/api/activities'
generations='/api/generations'
checks=0

def request(client,path,payload=None,headers=None):
    data=None if payload is None else json.dumps(payload).encode()
    try:
        response=client.open(Request(base+path,data=data,headers={'Content-Type':'application/json',**(headers or {})}),timeout=30)
    except HTTPError as error:
        response=error
    with response:
        return response.status,json.load(response),response.headers

def check(result):
    global checks
    assert result
    checks+=1

def expect(client,path,status=200,payload=None,headers=None):
    global checks
    received,result,response_headers=request(client,path,payload,headers)
    assert received==status,(path,status,received,result)
    if path in [activities,generations]:
        assert 'no-store' in response_headers['Cache-Control']
    checks+=1
    return result

def login(name):
    client=build_opener(HTTPCookieProcessor(CookieJar()))
    expect(client,'/api/auth',payload={'email':name+'@example.com','password':'Demo2026!'})
    return client

def one(client,endpoint,title):
    return next(item for item in expect(client,endpoint)['items'] if item['title']==title)

def has(client,endpoint,title):
    return any(item['title']==title for item in expect(client,endpoint)['items'])

anon=build_opener()
for endpoint in [activities,generations]:
    expect(anon,endpoint,401)
isa,ela,star,other,host=[login(name) for name in ('isa','ela','star','valentina','host')]
for endpoint in [activities,generations]:
    expect(host,endpoint,403)
    expect(host,endpoint,403,{'action':'save'})

suffix=str(uuid4())
name='Taller ficticio QA '+suffix
future=(datetime.now(timezone.utc)+timedelta(days=2)).strftime('%Y-%m-%dT%H:%M')
form=dict(action='save',title=name,description='Taller de prueba local',englishTitle='Workshop test',requirements='Fictitious',instructor='Facilitator fixture',
          category='robotics',mode='hybrid',location='Private QA location',localStart=future,zone='UTC',duration=60,capacity=1,accessUrl='https://example.com/activities/private',
          materials=[{'label':'Guía ficticia','url':'https://example.com/materials/private'}],status='draft')
expect(isa,activities,403,form,{'Origin':'https://example.com','Sec-Fetch-Site':'cross-site'})
expect(star,activities,403,form)
expect(isa,activities,400,{**form,'accessUrl':'http://example.com'})
expect(isa,activities,400,{**form,'localStart':'2034-11-05T01:30','zone':'America/New_York'})
expect(isa,activities,400,{**form,'capacity':0})
expect(isa,activities,payload=form)
draft=one(ela,activities,name)
check(not has(star,activities,name))
archived_title='Borrador archivado QA '+suffix
expect(isa,activities,payload={**form,'title':archived_title})
archived_draft=one(isa,activities,archived_title)
expect(isa,activities,payload={'action':'transition','id':archived_draft['id'],'version':archived_draft['version'],'status':'archived'})
check(not has(star,activities,archived_title))
expect(ela,activities,payload={**form,'id':draft['id'],'version':draft['version'],'status':'published'})
public=one(star,activities,name)
check(public['accessUrl']=='' and public['materials']==[] and not public['location'] and 'registrations' not in public)
aid=public['id']
expect(star,activities,payload={'action':'request','id':aid})
expect(other,activities,payload={'action':'request','id':aid})
expect(star,activities,409,{'action':'request','id':aid})
r1=one(star,activities,name)['own'];r2=one(other,activities,name)['own']
check(r1['starId']!=r2['starId'])
check(r2['starId'] not in json.dumps(one(star,activities,name)))
check(len(one(ela,activities,name)['registrations'])==2)
def confirmation(client,reg):
    return {'action':'registration','id':aid,'version':reg['version'],'registrationId':reg['id'],'status':'confirmed'}
with ThreadPoolExecutor(max_workers=2) as pool:
    outcomes=list(pool.map(lambda item:request(item[0],activities,confirmation(*item))[0],[(isa,r1),(ela,r2)]))
check(sorted(outcomes)==[200,409])
r1=one(star,activities,name)['own'];r2=one(other,activities,name)['own']
winner,loser=(star,other) if r1['status']=='confirmed' else (other,star)
selected=one(winner,activities,name)
check(selected['accessUrl']==form['accessUrl'] and selected['materials']==form['materials'] and selected['location']==form['location'])
check(not one(loser,activities,name)['accessUrl'])
check(not one(loser,activities,name)['materials'] and not one(loser,activities,name)['location'])
check(one(ela,activities,name)['confirmedCount']==1)
expect(winner,activities,403,confirmation(winner,selected['own']))
expect(winner,activities,payload={'action':'withdraw','id':aid,'version':selected['own']['version']})
check(not one(winner,activities,name)['accessUrl'])
waiting=one(loser,activities,name)['own']
expect(ela,activities,payload=confirmation(ela,waiting))
confirmed=one(loser,activities,name)
check(confirmed['own']['status']=='confirmed' and confirmed['accessUrl']==form['accessUrl'])
old=one(isa,activities,name)
expect(isa,activities,409,{'action':'transition','id':aid,'version':old['version'],'status':'completed'})
expect(isa,activities,409,{'action':'attendance','id':aid,'registrationId':confirmed['own']['id'],'version':confirmed['own']['version'],'attendance':'present'})
expect(isa,activities,409,{**form,'id':aid,'version':old['version'],'status':'draft'})
recent=(datetime.now(timezone.utc)-timedelta(minutes=2)).strftime('%Y-%m-%dT%H:%M')
expect(ela,activities,payload={**form,'id':aid,'version':old['version'],'status':'published','localStart':recent})
check(one(loser,activities,name)['startsAt'].startswith(recent))
expect(isa,activities,payload={'action':'attendance','id':aid,'registrationId':confirmed['own']['id'],'version':confirmed['own']['version'],'attendance':'present'})
check(one(loser,activities,name)['own']['attendance']=='present')
expect(loser,activities,409,{'action':'withdraw','id':aid,'version':one(loser,activities,name)['own']['version']})

cohort='Generación ficticia QA '+suffix
gform={'action':'save','title':cohort,'englishTitle':'QA cohort','edition':'QA test','program':'Fictional program'}
expect(star,generations,403,gform)
expect(isa,generations,403,gform,{'Origin':'https://example.com','Sec-Fetch-Site':'cross-site'})
expect(isa,generations,payload=gform)
group=one(ela,generations,cohort)
gid=group['id']
check(not has(star,generations,cohort))
mform={'action':'member','id':gid,'starId':one(loser,activities,name)['own']['starId'],'source':'declared',
       'status':'active','programs':['Fictional program'],'responsibility':'Fixture member','verification':''}
expect(isa,generations,404,{**mform,'starId':'host-1'})
expect(isa,generations,400,{**mform,'source':'verified','verification':'no verification checkbox'})
expect(isa,generations,payload=mform)
own=one(loser,generations,cohort)
check(own['own']['source']=='declared' and 'members' not in own and 'verification' not in own['own'])
check(not has(winner,generations,cohort))
check(expect(loser,generations)['hub']['attendedActivities']>=1)
check(name in [item['title'] for item in expect(loser,generations)['hub']['activities']])
member=one(ela,generations,cohort)['members'][0]
verified={**mform,'version':member['version'],'status':'alumni','source':'verified','verification':'Private test source reviewed by fixture admin','verified':True}
with ThreadPoolExecutor(max_workers=2) as pool:
    outcomes=list(pool.map(lambda client:request(client,generations,verified)[0],[isa,ela]))
check(sorted(outcomes)==[200,409])
own=one(loser,generations,cohort)['own']
check(own['source']=='verified' and own['status']=='alumni' and len(own['history'])==2 and 'verification' not in own)
check('Private test source' not in json.dumps(expect(loser,generations)))
check('Private test source' in json.dumps(one(ela,generations,cohort)))
latest=one(isa,generations,cohort)
expect(isa,generations,payload={'action':'archive','id':gid,'version':latest['version']})
check(one(loser,generations,cohort)['status']=='archived')
expect(ela,generations,409,{**verified,'version':own['version']})

latest=one(isa,activities,name)
expect(isa,activities,payload={'action':'transition','id':aid,'version':latest['version'],'status':'cancelled'})
check(not one(loser,activities,name)['accessUrl'])
check(not one(loser,activities,name)['materials'] and not one(loser,activities,name)['location'])
latest=one(ela,activities,name)
expect(ela,activities,payload={'action':'transition','id':aid,'version':latest['version'],'status':'archived'})
archived=one(loser,activities,name)
check(archived['status']=='archived' and archived['archivedFrom']=='cancelled' and not archived['accessUrl'] and not archived['materials'])
print(f'{checks} checks passed on local Academy activities and generations: role boundaries, private links, concurrent capacity, withdrawal and reassignment, rescheduling, attendance, membership provenance/history, archive and private views.')
