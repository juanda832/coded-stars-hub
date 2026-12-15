import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
const sharp = require(require.resolve('sharp',{paths:[require.resolve('next')]}))
const photos = JSON.parse(readFileSync('lib/visual-photos.json','utf8'))
const previous = readFileSync('lib/destination-photos.json','utf8') + readFileSync('lib/orlando.ts','utf8')

test('All new photos have a unique source, bilingual description and linked license',()=>{
  const sources = new Set()
  const ids = new Set()
  for (const photo of photos) {
    assert.ok(!ids.has(photo.id) && !sources.has(photo.source) && !previous.includes(photo.source),photo.id)
    assert.match(photo.id,/^[a-z0-9-]+$/)
    assert.match(photo.source,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
    assert.ok(photo.author && photo.originalTitle)
    for (const lang of ['es','en']) assert.ok(photo[lang].title && photo[lang].caption)
    assert.match(photo.license,/^(CC0|Public domain|CC BY(-SA)? [234]\.\d)$/)
    assert.match(photo.licenseUrl,/^https:\/\/(creativecommons\.org|www\.nasa\.gov)\//)
    ids.add(photo.id)
    sources.add(photo.source)
  }
  for(const program of ['Orlando','Tokyo','London']) {
    assert.equal(photos.filter(p=>p.program===program).length, {Orlando:16,Tokyo:14,London:13}[program])
  }
})

test('Only compressed, correctly sized WebP assets are shipped, with no location metadata',async()=>{
  const hashes = new Set()
  assert.equal(readdirSync('public/photos/visual').length,photos.length)
  for (const photo of photos) {
    assert.equal(photo.src,'/photos/visual/'+photo.id+'.webp')
    const bytes = readFileSync('public'+photo.src)
    const meta = await sharp(bytes).metadata()
    assert.equal(meta.format,'webp')
    assert.equal(meta.width,photo.width)
    assert.equal(meta.height,photo.height)
    assert.ok(!meta.exif && !meta.xmp && !meta.iptc)
    assert.ok(bytes.length<700000 && meta.width<=1920 && meta.height<=1920,photo.id)
    hashes.add(createHash('sha256').update(bytes).digest('hex'))
  }
  assert.equal(hashes.size,photos.length)
})
