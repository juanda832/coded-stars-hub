"""Round-trip opportunities against an isolated demo Hub. Never run on production."""
from concurrent.futures import ThreadPoolExecutor
from http.cookiejar import CookieJar
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import HTTPCookieProcessor, Request, build_opener
from uuid import uuid4
import json
import sys

base = sys.argv[1].rstrip('/')
assert urlparse(base).hostname in ['localhost', '127.0.0.1', '::1'], 'Only run this test on an isolated local demo'
endpoint = '/api/opportunities'


def request(client, path, payload=None, headers=None):
    data = None if payload is None else json.dumps(payload).encode()
    try:
        response = client.open(Request(base + path, data=data, headers={'Content-Type': 'application/json', **(headers or {})}))
    except HTTPError as error:
        response = error
    with response:
        return response.status, json.load(response), response.headers


def expect(client, path, status=200, payload=None, headers=None):
    received, result, reply = request(client, path, payload, headers)
    assert received == status, (path, status, received, result)
    if path == endpoint:
        assert 'no-store' in reply['Cache-Control']
    return result


def login(name):
    client = build_opener(HTTPCookieProcessor(CookieJar()))
    expect(client, '/api/auth', payload={'email': name + '@example.com', 'password': 'Demo2026!'})
    return client


def save(client, expected=200, **changes):
    return expect(client, endpoint, expected, {**form, **changes})


def matching(name, client):
    return [item for item in expect(client, endpoint)['items'] if item['title'] == name]


anon = build_opener()
expect(anon, endpoint, 401)
isa, ela, host, star = [login(name) for name in ('isa','ela','host','star')]
title = 'Taller ficticio · ' + str(uuid4())
form = dict(action='save', title=title, description='Taller creado únicamente para una prueba aislada.',
            organizer='Organización de prueba', category='workshop', origin='external', format='online',
            language='multiple', cost='paid', amount='12,50', currency='USD', deadline='',
            sourceLink='https://example.com/catalogue', officialLink='https://example.com/register',
            featured=True, englishTitle='Workshop fixture', verification='La revisión de la fuente es una prueba ficticia.', confirmed=True, status='draft')
expect(isa, endpoint, 403, form, {'Origin': 'https://example.com', 'Sec-Fetch-Site': 'cross-site'})
save(star, 403)
save(host, 403)
save(isa, 400, status=['draft'])
save(isa, 400, status='published', confirmed=False)
save(isa, 400, status='published', officialLink='javascript:alert(1)')
save(isa, 400, status='published', origin='proposal')
save(isa, 400, status='published', origin='official')
save(isa)
draft = matching(title,ela)[0]
assert draft['editor']['verification'] == form['verification']
assert not matching(title,star) and not matching(title,host)
save(ela, 409, action='transition', id=draft['id'], version=draft['version'], status='closed')
save(ela, status='published', id=draft['id'], version=draft['version'])
public = matching(title,star)[0]
assert matching(title,host)[0]['version'] == public['version']
assert public['englishTitle'] == 'Workshop fixture' and public['featured'] and public['amount'] == 12.5
assert public['officialLink'] == form['officialLink'] and 'editor' not in public and 'review' not in public


def concurrent_update(client):
    return request(client, endpoint, {
        **form, 'id':public['id'], 'version':public['version'], 'status':'published',
    })[0]


with ThreadPoolExecutor(max_workers=2) as pool:
    assert sorted(pool.map(concurrent_update,[isa,ela])) == [200,409]

latest = matching(title,isa)[0]
assert latest['version'] == public['version']+1
save(isa, action='transition', id=latest['id'], version=latest['version'], status='closed')
closed = matching(title,star)[0]
assert closed['status'] == 'closed' and not closed['officialLink']
assert closed['sourceLink'] == form['sourceLink']
save(ela, action='transition', id=closed['id'], version=closed['version'], status='archived')
assert matching(title,isa)[0]['status'] == 'archived'
assert not matching(title,star)
print('Opportunities API: protected reads/writes, scoped editorial notes, drafts, publication, shared persistent data, concurrent editing, closure and archival passed.')
