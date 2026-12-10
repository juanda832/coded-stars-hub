"""Run with a disposable SQLite demo and sample accounts."""
import http.cookiejar
import json
import sys
import urllib.error
import urllib.request
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

base = sys.argv[1]
assert urllib.parse.urlsplit(base).hostname == '127.0.0.1'

def call(client, path, body=None, expected=200):
    request = urllib.request.Request(base + path, data=json.dumps(body).encode() if body is not None else None,
                                     headers={'Content-Type': 'application/json'})
    try:
        with client.open(request, timeout=20) as response:
            status, result = response.status, json.load(response)
    except urllib.error.HTTPError as error:
        status, result = error.code, json.load(error)
    assert status == expected, (path, status, expected, result)
    return result

def login(address):
    client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    call(client, '/api/auth', {'email': address, 'password': 'Demo2026!'})
    return client

def act(client, action, expected=200, **body):
    return call(client, '/api/action', {'action': action, **body}, expected)

def hub(client):
    return call(client, '/api/data')

def review(client, role, expected=200, **body):
    return call(client, '/api/review-session', {'role': role, **body}, expected)

host, other_host = login('host@example.com'), login('diego@example.com')
star, admin, peer = login('star@example.com'), login('ela@example.com'), login('isa@example.com')
school = 'Colegio QA ' + uuid.uuid4().hex[:7]
when = (datetime.now(timezone.utc) + timedelta(days=15)).date().isoformat()
fields = dict(schoolName=school, date=when, time='17:00', joinUrl='https://example.com/privado', program='')
act(star, 'handoff_send', 403, **fields)
act(host, 'handoff_send', 400, **{**fields, 'joinUrl': ''})
act(host, 'handoff_send', **fields)
act(host, 'handoff_send', 409, **fields)
item = next(item for item in hub(admin)['meetingHandoffs'] if item['schoolName'] == school)
assert item['joinUrl'] == fields['joinUrl'] and item['program'] == ''
assert not any(m.get('schoolName') == school for m in hub(star)['meetings'])
assert not any(i['id'] == item['id'] for i in hub(other_host)['meetingHandoffs'])
assert 'meetingHandoffs' not in hub(star)
act(host, 'handoff_publish', 403, handoffId=item['id'])
with ThreadPoolExecutor(max_workers=2) as pool:
    list(pool.map(lambda client: act(client, 'handoff_publish', handoffId=item['id']), (admin, peer)))
matches = [m for m in hub(star)['meetings'] if m.get('schoolName') == school]
assert len(matches) == 1 and not matches[0].get('joinUrl')
assert next(i for i in hub(host)['meetingHandoffs'] if i['id'] == item['id'])['meetingId'] == matches[0]['id']

review(star, 'admin', 403, prepareCase=True)
review(admin, 'admin', 403, finishCase=matches[0]['id'])
case = review(admin, 'admin', prepareCase=True)['meetingId']
assert review(admin, 'admin', prepareCase=True)['meetingId'] == case
review(admin, 'admin', 404, finishCase=matches[0]['id'])
review(admin, 'admin', 409, finishCase=case)
assert not any(m['id'] == case for m in hub(peer)['meetings'])
review(admin, 'star')
act(admin, 'request', meetingId=case)
review(admin, 'admin')
act(admin, 'select', meetingId=case, userId='star-1')
act(admin, 'select', 409, meetingId=case, userId='star-2')
review(admin, 'host')
assert [r['userId'] for r in hub(admin)['registrations'] if r['meetingId'] == case] == ['star-1']
review(admin, 'admin', finishCase=case)
review(admin, 'admin', finishCase=case)
reports = [r for r in hub(admin)['reports'] if r['meetingId'] == case]
assert {r['role'] for r in reports} == {'star', 'host'} and len(reports) == 2
assert all(r['families'] == 'yes' and r['starJoined'] == 'yes' and r['testimony'] == 'no' for r in reports)
review(admin, 'exit')
assert not any(m['id'] == case for m in hub(admin)['meetings'])
print('Handoff and presentation integration passed: role checks, link privacy, concurrent publication, manual confirmation and isolated idempotent closure.')
