"""Verify private portfolio and reconciled recognition against an isolated demo server."""
import concurrent.futures
import http.cookiejar
import json
import sys
import urllib.error
import urllib.request
import uuid
from urllib.parse import urlparse

base = sys.argv[1].rstrip('/')
assert urlparse(base).hostname in {'127.0.0.1', 'localhost', '::1'}, 'Use an isolated local server'
checks = 0


def call(client, route, payload=None, headers=None):
    request = urllib.request.Request(base + route, data=None if payload is None else json.dumps(payload).encode(),
                                     headers={'Content-Type': 'application/json', **(headers or {})})
    try:
        with client.open(request) as response:
            return response.status, json.load(response), response.headers
    except urllib.error.HTTPError as error:
        return error.code, json.load(error), error.headers


def client(email=None):
    result = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    if email:
        assert call(result, '/api/auth', {'email': email, 'password': 'Demo2026!'})[0] == 200
    return result


def check(label, actual, expected):
    global checks
    assert actual == expected, (label, actual, expected)
    checks += 1


star = client('star@example.com')
other_star = client('valentina@example.com')
admin = client('isa@example.com')
admin_2 = client('ela@example.com')
host = client('host@example.com')
anonymous = client()
entry_id = str(uuid.uuid4())
form = {'action': 'save', 'id': entry_id, 'version': 0, 'title': 'Un proyecto ficticio',
        'category': 'project', 'description': 'Texto de ensayo exclusivo del Star.', 'month': '2026-12'}


def get(c):
    status, body, headers = call(c, '/api/portfolio')
    check('authorized read', status, 200)
    check('private response cannot be cached', headers['Cache-Control'], 'private, no-store')
    return body


def post(c, expected=200, **body):
    status, result, headers = call(c, '/api/portfolio', body)
    check(f'{body.get("action")} status', status, expected)
    check('private mutation cannot be cached', headers['Cache-Control'], 'private, no-store')
    return result


check('anonymous read denied', call(anonymous, '/api/portfolio')[0], 401)
check('host read denied', call(host, '/api/portfolio')[0], 403)
check('cross-origin edit denied', call(star, '/api/portfolio', form, {'Origin': 'https://wrong.example'})[0], 403)
post(host, 403, **form)
post(admin, 403, **form)
post(star, 400, **{**form, 'month': '2026-13'})
post(star, 400, **{**form, 'category': 'forged'})
created = post(star, **form)['entries'][0]
check('private by default', created['state'], 'private')
check('retry creates exactly one entry', len(post(star, **form)['entries']), 1)
check('coordinator sees no private entry', get(admin)['reviews'], [])
check('other Star sees no private entry', get(other_star)['entries'], [])
post(other_star, 404, action='share', id=entry_id, version=created['version'])

shared = post(star, action='share', id=entry_id, version=created['version'])['entries'][0]
check('explicit share enters queue', shared['state'], 'pending')
review = get(admin)['reviews'][0]
check('shared snapshot matches the explicit entry', review['description'], form['description'])
check('staff projection contains neither internal owner ID nor email', sorted(set(review) & {'ownerId', 'email'}), [])
check('sharing does not reveal an entry to another Star', get(other_star)['entries'], [])
review_payload = dict(action='review', reviewKey=review['reviewKey'], decision='verified', version=review['version'])
post(star, 403, **review_payload)
post(host, 403, **review_payload)
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    results = [pool.submit(call, staff, '/api/portfolio', review_payload) for staff in (admin, admin_2)]
    check('one concurrent review wins', sorted(result.result()[0] for result in results), [200, 409])
verified = get(star)['entries'][0]
check('verified status visible to the Star', verified['state'], 'verified')
post(star, 409, **{**form, 'version': shared['version'], 'title': 'Edición anterior'})
changed = post(star, **{**form, 'version': verified['version'], 'title': 'Una edición ficticia'})['entries'][0]
check('edit resets verification and access', changed['state'], 'private')
check('edited content is invisible to coordination', get(admin)['reviews'], [])
post(admin, 404, **review_payload)

shared_again = post(star, action='share', id=entry_id, version=changed['version'])['entries'][0]
post(admin, action='review', decision='changes_requested', reviewKey=review['reviewKey'], version=shared_again['version'])
returned = get(star)['entries'][0]
check('requested changes visible', returned['state'], 'changes_requested')
unshared = post(star, action='unshare', id=entry_id, version=returned['version'])['entries'][0]
check('withdrawal returns to private', unshared['state'], 'private')
check('withdrawal removes review snapshot', get(admin_2)['reviews'], [])
post(star, action='delete', id=entry_id, version=unshared['version'])
check('delete removes private content', get(star)['entries'], [])

before = next(item for item in get(star)['contributions'] if item['id'] == 'm5')
check('confirmation is not attendance', before['attendance'], 'pending')
check('confirmation is not a testimony', before['testimony'], 'pending')
check('pending application does not enter trajectory', any(item['id'] == 'm1' for item in get(star)['contributions']), False)
star_report = dict(action='report', meetingId='m5', scenario='no_turn', families='yes', issues=[], comment='Private personal evidence')
host_report = {**star_report, 'meetingHeld': 'yes', 'comment': 'Private host evidence'}
check('Star reports an available meeting', call(star, '/api/action', star_report)[0], 200)
check('assigned host corroborates report', call(host, '/api/action', host_report)[0], 200)
check('coordination reviews the evidence', call(admin, '/api/action', dict(action='review_report', meetingId='m5', note='Private note not for export'))[0], 200)
after = next(item for item in get(star)['contributions'] if item['id'] == 'm5')
check('no-turn preserves attendance', after['attendance'], 'recorded')
check('no-turn preserves explanation', after['testimony'], 'no_turn')
check('compatible and reviewed attendance is validated', after['validated'], True)
check('other Star cannot see contribution', any(item['id'] == 'm5' for item in get(other_star)['contributions']), False)
check('third-party comments and meeting links excluded', sorted(after), ['attendance','cancelled','confirmed','id','month','program','testimony','validated'])
print(f'{checks} portfolio checks passed (private CRUD, coordinator scopes, concurrency, and JDP recognition).')
