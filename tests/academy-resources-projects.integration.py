"""Private resource and project API round trips. Run only with disposable local demo storage."""
from http.cookiejar import CookieJar
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import HTTPCookieProcessor, Request, build_opener
from uuid import uuid4
import json, sys

base=sys.argv[1].rstrip('/')
assert urlparse(base).hostname in ('127.0.0.1','localhost','::1')
res,proj='/api/resources','/api/projects'

def request(client,path,payload=None,expected=200,headers=None):
    data=None if payload is None else json.dumps(payload).encode()
    try:
        response=client.open(Request(base+path,data=data,headers={'Content-Type':'application/json',**(headers or {})}), timeout=30)
    except HTTPError as error:
        response=error
    with response:
        result=json.load(response)
        assert response.status==expected,(path,expected,response.status,result)
        if path in (res,proj): assert 'no-store' in response.headers['Cache-Control']
        return result

def login(name):
    client=build_opener(HTTPCookieProcessor(CookieJar()))
    request(client,'/api/auth',{'email':name+'@example.com','password':'Demo2026!'})
    return client

def lookup(client,path,id):
    return next((x for x in request(client,path)['items'] if x['id']==id),None)

anon=build_opener()
request(anon,res,expected=401)
request(anon,proj,expected=401)
isa,ela,host,star,other=[login(name) for name in ('isa','ela','host','star','valentina')]
catalog=request(star,res)
assert len(catalog['items'])>=8 and all(x['status']=='published' and 'review' not in x for x in catalog['items'])
assert {'external','hub'}<={x['origin'] for x in catalog['items']}
assert any(x['organization']=='NASA Science' for x in catalog['items'])
assert request(isa,res)['items'][0]['review']
fake=f'{uuid4()}'
form=dict(action='save',title='Recurso únicamente de prueba',englishTitle='QA Resource',description='Material de prueba aislado.',englishDescription='QA-only resource.',organization='Example',category='programming',level='beginner',type='course',language='en',origin='external',cost='free',costNote='',link=f'https://example.com/{fake}',source='https://example.com/',featured=True,confirmed=False,reviewNote='Prueba aislada',status='draft')
request(star,res,form,403)
request(host,res,form,403)
request(isa,res,form,403,{'Origin':'https://example.com','Sec-Fetch-Site':'cross-site'})
request(isa,res,{**form,'status':'published'},400)
request(isa,res,{**form,'link':'javascript:alert(1)'},400)
request(isa,res,{**form,'origin':'coded','status':'published','confirmed':True},400)
request(isa,res,{**form,'status':'published','confirmed':True,'cost':'paid'},400)
draft=request(isa,res,form)['item']
assert lookup(star,res,draft['id']) is None
assert lookup(host,res,draft['id']) is None
assert lookup(ela,res,draft['id'])['status']=='draft'
saved=request(ela,res,{**form,'id':draft['id'],'version':draft['version'],'status':'published','confirmed':True})['item']
visible=lookup(star,res,saved['id'])
assert 'review' not in visible and 'editorNote' not in visible and visible['organization']=='Example'
request(isa,res,{**form,'status':'published','confirmed':True},409)
request(isa,res,{**form,'id':draft['id'],'version':draft['version'],'status':'published','confirmed':True},409)
request(star,res,{'action':'favorite','id':saved['id'],'active':True})
assert saved['id'] in request(star,res)['favorites'] and saved['id'] not in request(other,res)['favorites']
request(star,res,{'action':'favorite','id':saved['id'],'active':False})
assert saved['id'] not in request(star,res)['favorites']
request(isa,res,{'action':'archive','id':saved['id'],'version':saved['version']})
assert lookup(star,res,saved['id']) is None
assert lookup(ela,res,saved['id'])['status']=='archived'
request(star,res,{'action':'favorite','id':saved['id'],'active':True},404)

# Projects: no real projects inserted; each request fixture is local.
people=request(isa,proj)['people']
assert all(set(x)=={'id','name','isStar','isStaff'} for x in people)
assert request(star,proj)['people']==[]
assert request(host,proj)['people']==[]
owner=next(x for x in people if x['isStaff'] and x['id']=='admin-isa')['id']
student=next(x for x in people if x['id']=='star-1')['id']
student2=next(x for x in people if x['id']=='star-2')['id']
form=dict(action='save',title='Equipo académico QA '+fake,englishTitle='QA team',description='Proyecto académico de prueba local.',englishDescription='Local-only academic project.',objective='Aprender durante la prueba.',englishObjective='Learn.',category='steam',skills='Trabajo en equipo',englishSkills='Team work',ownerId=owner,startDate='2026-12-12',dueDate='2026-12-31',status='draft')
request(star,proj,form,403)
request(host,proj,form,403)
request(isa,proj,form,403,{'Origin':'https://example.com','Sec-Fetch-Site':'cross-site'})
request(isa,proj,{**form,'title':'Email private@example.com'},400)
request(isa,proj,{**form,'ownerId':student},400)
request(isa,proj,{**form,'startDate':'2026-02-30'},400)
request(isa,proj,{**form,'dueDate':'2026-12-01'},400)
draft=request(isa,proj,form)['item']
projectId=draft['id']
assert lookup(star,proj,projectId) is None
assert lookup(host,proj,projectId) is None
def act(client,action,expected=200,version=None,**extra):
    data={'action':action,'projectId':projectId,**extra}
    if version is not None:data['version']=version
    return request(client,proj,data,expected).get('item')
act(star,'interest',404)
published=request(ela,proj,{**form,'projectId':projectId,'version':draft['version'],'status':'open'})['item']
public=lookup(star,proj,projectId)
assert 'managed' not in public and 'workspace' not in public and 'ownerId' not in public
act(star,'interest')
assert lookup(star,proj,projectId)['myInterest']=='pending'
assert lookup(other,proj,projectId).get('myInterest') is None
act(star,'withdraw')
assert lookup(star,proj,projectId)['myInterest']=='withdrawn'
act(star,'interest')
act(other,'interest')
latest=lookup(isa,proj,projectId)
assert len(latest['managed']['interests'])==2 and len(latest['managed']['members'])==0
act(star,'accept',403,memberId=student,version=latest['version'],role='Lead')
act(ela,'accept',409,memberId=student,version=published['version'],role='Lead')
latest=act(ela,'accept',memberId=student,version=latest['version'],role='Researcher')
assert lookup(star,proj,projectId)['workspace']['myRole']=='Researcher'
assert 'workspace' not in lookup(other,proj,projectId)
latest=act(isa,'accept',memberId=student2,version=latest['version'],role='Designer')
latest=act(ela,'saveMilestone',version=latest['version'],title='Prototipo',dueDate='2026-12-20',status='todo')
milestone=latest['managed']['milestones'][0]['id']
act(isa,'saveTask',400,version=latest['version'],title='Prueba fecha',dueDate='2027-01-01',status='todo',memberId=student,milestoneId=milestone,description='')
latest=act(isa,'saveTask',version=latest['version'],title='Investigación',description='Prueba académica',dueDate='2026-12-20',status='todo',memberId=student,milestoneId=milestone)
task=latest['managed']['tasks'][0]['id']
act(isa,'saveResource',400,version=latest['version'],title='Material',link='javascript:alert(1)',confirmed=True)
act(isa,'saveResource',400,version=latest['version'],title='Material',link='https://example.com/',confirmed=False)
latest=act(isa,'saveResource',version=latest['version'],title='Material',link='https://example.com/',confirmed=True)
latest=request(isa,proj,{**form,'projectId':projectId,'version':latest['version'],'status':'active'})['item']
mine=lookup(star,proj,projectId)['workspace']
assert mine['tasks'][0]['assignedToMe'] and 'memberId' not in mine['tasks'][0] and 'memberId' not in mine['members'][0]
assert mine['resources'][0]['link']=='https://example.com/'
assert not lookup(other,proj,projectId)['workspace']['tasks'][0]['assignedToMe']
assert 'workspace' not in lookup(host,proj,projectId)
act(other,'taskStatus',403,taskId=task,status='done')
act(other,'submit',403,taskId=task,note='Not my task',link='')
act(star,'taskStatus',taskId=task,status='doing')
act(star,'submit',taskId=task,note='Resultado académico privado',link='https://example.com/work')
assert len(lookup(star,proj,projectId)['workspace']['myDeliveries'])==1
assert lookup(other,proj,projectId)['workspace']['myDeliveries']==[]
latest=lookup(isa,proj,projectId)
delivery=latest['managed']['deliveries'][0]['id']
latest=act(ela,'reviewDelivery',version=latest['version'],itemId=delivery)
act(star,'submit',409,taskId=task,note='Cambio posterior',link='')
assert lookup(star,proj,projectId)['workspace']['myDeliveries'][0]['status']=='reviewed'
latest=act(ela,'removeMember',version=latest['version'],memberId=student2)
assert 'workspace' not in lookup(other,proj,projectId)
act(other,'taskStatus',403,taskId=task,status='done')
latest=request(isa,proj,{**form,'projectId':projectId,'version':latest['version'],'status':'completed'})['item']
act(star,'taskStatus',409,taskId=task,status='done')
completed_at=latest['managed']['completedAt']
request(ela,proj,{**form,'projectId':projectId,'version':latest['version'],'status':'open'},409)
latest=request(isa,proj,{**form,'projectId':projectId,'version':latest['version'],'status':'archived'})['item']
assert latest['managed']['completedAt']==completed_at
request(ela,proj,{**form,'projectId':projectId,'version':latest['version'],'status':'active'},409)
assert lookup(star,proj,projectId) is None

# Review spaces must be isolated from the beta and from another coordinator.
request(isa,'/api/review-session',{'role':'admin'})
review_resource=request(isa,res,dict(action='save',title='Material QA revisión '+fake,description='Recurso de prueba en el recorrido.',organization='Example',category='math',level='all',type='guide',language='multiple',origin='external',cost='free',link='https://example.com/review-'+fake,source='https://example.com/',confirmed=True,reviewNote='Revisión ficticia',status='published'))['item']
review_project=request(isa,proj,{**form,'title':'Proyecto del recorrido '+fake,'status':'open'})['item']
request(isa,'/api/review-session',{'role':'star'})
assert lookup(isa,res,review_resource['id']) is not None
assert lookup(isa,proj,review_project['id']) is not None
request(isa,proj,{'action':'interest','projectId':review_project['id']})
request(isa,'/api/review-session',{'role':'admin'})
assert len(lookup(isa,proj,review_project['id'])['managed']['interests'])==1
request(ela,'/api/review-session',{'role':'admin'})
assert lookup(ela,res,review_resource['id']) is None
assert lookup(ela,proj,review_project['id']) is None
request(ela,'/api/review-session',{'role':'exit'})
request(isa,'/api/review-session',{'role':'exit'})
assert lookup(isa,res,review_resource['id']) is None
assert lookup(isa,proj,review_project['id']) is None
print('Resource and project APIs passed role isolation, editorial review, CSRF, private favorites, safe links, manual membership, stale edits, team privacy, task ownership, private delivery/review, archival and isolated review-space checks.')
