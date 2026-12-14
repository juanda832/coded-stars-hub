"""Two tabs sharing a cookie jar. Only run on an isolated demo database."""
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,HTTPCookieProcessor
from urllib.error import HTTPError
from http.cookiejar import CookieJar
import sys, json, os, hmac, time
base=sys.argv[1]
assert urlsplit(base).hostname=='127.0.0.1'
jar=CookieJar()
client=build_opener(HTTPCookieProcessor(jar))
def call(path, body=None, view=None, status=200):
    headers={'Content-Type':'application/json','Sec-Fetch-Site':'same-origin','Origin':base}
    if view:headers['X-Coded-View']=view
    req=Request(base+'/api/'+path,headers=headers,data=None if body is None else json.dumps(body).encode())
    try:res=client.open(req,timeout=15)
    except HTTPError as exc:res=exc
    assert res.status==status,(path,res.status,status)
    return json.load(res)
def key():
    user=call('data')['user']
    return json.dumps([user['id'],user['role'],user.get('reviewer',{}).get('id')],separators=(',',':'))
call('auth',{'email':'isa@example.com','password':'Demo2026!'})
shared=key()
original=call('data')['publications']
post=dict(action='publication_save',title='Control de pestañas',body='Solo debe quedar en el ensayo.',audience='all',status='draft')
call('action',post,status=409)
call('review-session',{'role':'admin'},shared)
demo=key()
assert demo!=shared
call('action',post,shared,409)
call('data',view=shared,status=409)
call('action',post,demo)
assert any(p['title']==post['title'] for p in call('data')['publications'])
call('review-session',{'role':'exit'},demo)
for endpoint in ('action','accounts','account-role','review-session','calendar/import','calendar/connection','push','portfolio','resources','projects','surveys','activities','opportunities','mentoring','generations','demo-credentials','assistant'):
    call(endpoint,post,demo,409)
call('data',view=demo,status=409)
assert key()==shared and call('data')['publications']==original
call('auth',{'email':'ela@example.com','password':'Demo2026!'})
call('action',post,shared,409)
assert call('data')['publications']==original
if os.environ.get('SESSION_SECRET'):
    # Expired but correctly signed synthetic fixture, not a malformed cookie.
    cookie=next(c for c in jar if c.name=='coded_session')
    payload=cookie.value.split('.')[0]+'.'+str(int(time.time()*1000)-1000)
    cookie.value=payload+'.'+hmac.new(os.environ['SESSION_SECRET'].encode(),payload.encode(),'sha256').hexdigest()
    call('data',status=401)
    call('action',post,shared,401)
    print('A signed expired demo session cannot read or write.')
print('PASS 17 endpoints, stale reads, absent view, both directions and switched identity; shared publications unchanged.')
