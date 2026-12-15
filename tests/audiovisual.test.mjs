import test from 'node:test'
import assert from 'node:assert/strict'
import { parseVideoSource, videoEmbedUrl, normalizePublicationVideo, orderVideos, videoForAudience } from '../lib/audiovisual.ts'
import { editorialVideos } from '../lib/editorial-videos.ts'

const url = 'https://vimeo.com/12345'
const input = { url, category:'story', program:'London', language:'es', captions:'both', origin:'external',
  thumbnail:'europe-oxford-v1', attribution:'Equipo de prueba', order:10, featured:true, duration:52,
  permission:'Aprobación ficticia, solo QA.', permissionConfirmed:true, embed:true, englishTitle:'A London story' }
const validThumbnail = value => value === input.thumbnail
const normalize = (changes, published=true) => normalizePublicationVideo({ ...input, ...changes }, published, validThumbnail)

test('canonicalizes public video links without retaining tracking or embedded parameters', () => {
  const youtube = 'https://www.youtube.com/watch?v=bh0uaHpQn9A'
  for (const url of [youtube, youtube+'&t=10', 'https://youtu.be/bh0uaHpQn9A?si=tracking', 'https://m.youtube.com/shorts/bh0uaHpQn9A']) {
    assert.equal(parseVideoSource(url)?.url, youtube)
  }
  assert.deepEqual(parseVideoSource('https://player.vimeo.com/video/12345?autoplay=1'), { provider:'vimeo', id:'12345', url })
})

test('rejects arbitrary schemes, hosts, credentials, ports, private Vimeo tokens, and malformed paths', () => {
  for (const value of ['javascript:alert(0)', 'https://youtube.com.example.org/watch?v=bh0uaHpQn9A',
    'https://youtube.com@elsewhere.test/watch?v=bh0uaHpQn9A', 'https://a@vimeo.com/12345', 'https://vimeo.com:444/12345',
    'https://vimeo.com/12345/abcde', 'https://player.vimeo.com/video/12345?h=secret', 'https://vimeo.com/12345#hash',
    'http://vimeo.com/12345', 'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/playlist?v=bh0uaHpQn9A',
    'https://127.0.0.1/12345', '<iframe src="https://vimeo.com/12345">']) assert.equal(parseVideoSource(value), undefined, value)
})

test('permits only explicitly enabled Vimeo embeds with privacy option and no autoplay', () => {
  assert.equal(videoEmbedUrl(parseVideoSource(url),true), 'https://player.vimeo.com/video/12345?dnt=1&playsinline=1')
  assert.equal(videoEmbedUrl(parseVideoSource(url),false), undefined)
  assert.equal(videoEmbedUrl(parseVideoSource(editorialVideos[0].video.source.url),true), undefined)
})

test('requires recorded permission for publication and validates ordering, captions, and known thumbnail', () => {
  assert.equal(normalize({}).englishTitle,'A London story')
  assert.doesNotThrow(() => normalize({permission:'',permissionConfirmed:false},false))
  for (const change of [{permission:''},{permissionConfirmed:false},{order:'1'},{order:0},{duration:8000},{category:'other'},
    {language:'unknown-123'}, {origin:'random'}, {captions:'assume'}, {program:'Other'},{thumbnail:'https://vimeo.com/image'},
    {url:'https://www.youtube.com/watch?v=bh0uaHpQn9A',embed:true}]) assert.throws(() => normalize(change), JSON.stringify(change))
})

test('keeps permission notes outside the reader response and preserves initial public references', () => {
  const first = editorialVideos[0]
  assert.ok(first.video.permission)
  assert.equal(videoForAudience(first,false).video.permission,undefined)
  assert.equal(videoForAudience(first,false).video.permissionConfirmed,undefined)
  assert.equal(videoForAudience(first,true).video.permission,first.video.permission)
  assert.equal(new Set(editorialVideos.map(post => post.id)).size,editorialVideos.length)
  assert.deepEqual(new Set(editorialVideos.map(post => post.video.program)),new Set(['Orlando','London','Tokyo','']))
  for (const post of editorialVideos) assert.equal(videoEmbedUrl(post.video.source,post.video.embed),undefined)
})

test('featured items go first and positions order videos within that group', () => {
  const [a,b,c] = editorialVideos
  const posts = [{ ...b, video:{ ...b.video, order:1, featured:false }}, { ...a, video:{ ...a.video, order:35 }},
    { ...c, video:{ ...c.video, order:5 }}]
  assert.deepEqual(posts.sort(orderVideos).map(post=>post.id),[c.id,a.id,b.id])
})
