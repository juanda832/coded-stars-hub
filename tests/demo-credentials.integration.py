"""Run against a fresh demo server and a disposable database."""
from urllib.request import Request, build_opener, HTTPCookieProcessor
from urllib.error import HTTPError
from urllib.parse import urlparse
from http.cookiejar import CookieJar
import json
import sys

base = sys.argv[1].rstrip('/')
assert urlparse(base).hostname in ['localhost', '127.0.0.1', '::1'], 'Run this test only against an isolated local Hub.'
def call(client, route, status=200, body=None):
    try:
        conn = client.open(Request(base+route, None if body is None else json.dumps(body).encode(),
                                   {'Content-Type':'application/json'}))
    except HTTPError as error:
        conn=error
    with conn:
        assert conn.status == status, (route,status,conn.status)
        return conn.read().decode()
def login(name):
    agent=build_opener(HTTPCookieProcessor(CookieJar()))
    call(agent,'/api/auth',body={'email':name+'@example.com','password':'Demo2026!'})
    return agent
def collection(client):
    return json.loads(call(client,'/api/demo-credentials'))
def action(client,name,status=200,**data):
    return call(client,'/api/demo-credentials',status,{'action':name,**data})
anon=build_opener()
star=login('star')
other=login('valentina')
admin=login('isa')
host=login('host')

call(anon,'/api/demo-credentials',401)
call(host,'/api/demo-credentials',403)
assert not collection(star)['eligible']
action(star,'request',400,meetingId='m5')
call(star,'/api/action',body={'action':'report','meetingId':'m5','scenario':'no_turn','families':'yes','issues':[],'comment':'Caso ficticio sin turno.'})
assert collection(star)['eligible'][0]['kind']=='attendance'
action(other,'request',400,meetingId='m5')
action(star,'request',meetingId='m5')
action(star,'request',409,meetingId='m5')
request=collection(star)['list'][0]
assert request['status']=='requested'
assert not collection(other)['list']
assert not any(key in request for key in ('group','ownerId','verificationId'))
action(star,'issue',403,id=request['id'])
action(host,'issue',403,id=request['id'])
action(admin,'issue',id=request['id'])
action(admin,'issue',409,id=request['id'])
record=collection(star)['list'][0]
url='/verificar/'+record['verificationId']
public=call(anon,url)
assert 'DEMOSTRACIÓN — SIN VALIDEZ OFICIAL' in public and 'verificada' in public
for hidden in ('Alex Rivera','star-1','alex@example','Caso ficticio sin turno','meetingId','actorId'):
    assert hidden not in public, hidden
action(admin,'revoke',id=request['id'])
assert 'revocada' in call(anon,url)
assert [entry['state'] for entry in collection(admin)['list'][0]['history']]==['requested','issued','revoked']
assert 'no disponible' in call(anon,'/verificar/'+'0'*48)
print('Demo access, no auto-issuance, real synthetic attendance, isolation, issue, opaque public verification, and revocation passed.')
