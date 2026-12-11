"""Run against an isolated Hub with the fictitious demo profiles."""
from urllib.request import build_opener, HTTPCookieProcessor, Request
from urllib.error import HTTPError
from http.cookiejar import CookieJar
import json
import sys
from uuid import uuid4

base = sys.argv[1].rstrip('/')

def request(client, path, status=200, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    try:
        response = client.open(Request(base + path, data=data, headers={'Content-Type': 'application/json'}))
    except HTTPError as error:
        response = error
    with response:
        body = json.load(response)
        assert response.status == status, (status, response.status, body)
        return body

def login(name):
    client = build_opener(HTTPCookieProcessor(CookieJar()))
    request(client, '/api/auth', payload={'email': name + '@example.com', 'password': 'Demo2026!'})
    return client

def save(client, expected=200, **changes):
    return request(client, '/api/action', expected, {**form, **changes})

def snapshot(client):
    return request(client, '/api/data')

def find(client, title):
    return next((post for post in snapshot(client)['videoPublications'] if post['title'] == title), None)

title = f'Video ficticio {str(uuid4())[:8]}'
form = dict(action='publication_video_save', title=title, body='Descripción ficticia para las pruebas.',
            url='https://vimeo.com/123456789', audience='star', status='draft', category='story', program='Tokyo',
            attribution='Equipo ficticio', language='es', captions='both', origin='external',
            thumbnail='tokyo-sensoji-day-v1', permission='Permiso ficticio para la prueba de roles.',
            permissionConfirmed=True, order=4, featured=True, embed=False, englishTitle='A fictional video')

isa, ela, host, star = [login(user) for user in ('isa','ela','host','star')]
request(build_opener(), '/api/data', 401)
save(host, 403)
save(star, 403)
save(isa, 400, url='http://localhost/video')
save(isa, 400, status='published', permissionConfirmed=False)
save(isa, 400, status=['published'])
save(isa, 400, audience=['all'])
save(isa)

stored = find(ela,title)
assert stored['status'] == 'draft'
assert stored['video']['permission'] == form['permission']
assert not find(star,title) and not find(host,title)
assert all(post['id'] != stored['id'] for post in snapshot(isa)['publications'])
save(ela, 404, action='publication_save', publicationId=stored['id'], version=stored['version'])
save(ela, status='published', publicationId=stored['id'], version=stored['version'])
assert not find(host,title)
published = find(star,title)
assert published['status'] == 'published' and published['video']['englishTitle'] == 'A fictional video'
assert published['video']['order'] == 4 and published['video']['featured']
assert not published['authorId'] and 'permission' not in published['video'] and 'permissionConfirmed' not in published['video']
assert find(login('star'),title)['version'] == published['version']
save(isa, 409, publicationId=stored['id'], version=stored['version'])
save(ela, publicationId=stored['id'], version=published['version'])
assert not find(star,title)
draft = find(isa,title)
save(isa, status='archived', publicationId=draft['id'], version=draft['version'])
assert find(ela,title)['status'] == 'archived'
assert not find(star,title)
assert find(star,'Coded Tokyo STEAM Championship')['video']['origin'] == 'coded'
print('Audiovisual permissions, draft, publish, audience, translated data, redaction, stale writes, unpublish, and archive verified.')
