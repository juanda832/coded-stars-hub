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

for outcome in ('incident', 'success'):
    review(star, 'host', 403, prepareWalkthrough=outcome)
    case = review(admin, 'host', prepareWalkthrough=outcome)['presentationId']
    assert review(admin, 'host', prepareWalkthrough=outcome)['presentationId'] == case
    case_record = next(item for item in hub(admin)['presentationCases'] if item['id'] == case)
    assert not case_record.get('handoffId') and not case_record.get('meetingId')
    act(host, 'handoff_send', 403, presentationId=case)
    act(admin, 'handoff_send', presentationId=case)
    act(admin, 'handoff_send', presentationId=case)
    case_record = next(item for item in hub(admin)['presentationCases'] if item['id'] == case)
    delivery = case_record['handoffId']
    assert sum(item['id'] == delivery for item in hub(admin)['meetingHandoffs']) == 1
    act(admin, 'handoff_publish', 403, handoffId=delivery)
    review(admin, 'admin')
    act(admin, 'handoff_publish', handoffId=delivery)
    act(admin, 'handoff_publish', handoffId=delivery)
    meeting_id = next(item['meetingId'] for item in hub(admin)['presentationCases'] if item['id'] == case)
    registered = [item for item in hub(admin)['registrations'] if item['meetingId'] == meeting_id]
    assert {item['userId'] for item in registered if item['status'] == 'pending'} == {'star-2', 'star-3'}
    assert not any(m['id'] == meeting_id for m in hub(peer)['meetings'])
    review(admin, 'star')
    assert not next(m for m in hub(admin)['meetings'] if m['id'] == meeting_id).get('joinUrl')
    act(admin, 'request', meetingId=meeting_id)
    review(admin, 'admin')
    act(admin, 'select', meetingId=meeting_id, userId='star-1')
    act(admin, 'select', 409, meetingId=meeting_id, userId='star-2')
    review(admin, 'star')
    assert next(m for m in hub(admin)['meetings'] if m['id'] == meeting_id).get('joinUrl')
    review(admin, 'admin', finishCase=meeting_id)
    review(admin, 'admin', finishCase=meeting_id)
    review(admin, 'star')
    assert not next(m for m in hub(admin)['meetings'] if m['id'] == meeting_id).get('joinUrl')
    review(admin, 'admin')
    results = [r for r in hub(admin)['reports'] if r['meetingId'] == meeting_id]
    assert len(results) == 2 and {r['role'] for r in results} == {'star', 'host'}
    assert all(r['families'] == 'yes' and r['starJoined'] == 'yes' for r in results)
    expected = 'yes' if outcome == 'success' else 'no'
    assert all(r['wasInvited'] == expected and r['testimony'] == expected for r in results)
    review(admin, 'exit')

print('Both walkthroughs passed: real handoff and publication actions, one manual selection, separate report outcomes and review isolation.')
