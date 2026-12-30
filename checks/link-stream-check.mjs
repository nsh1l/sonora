import {strict as assert} from 'node:assert';

// Link relay: the Pages Functions that resolve a SoundCloud link to a proxied HLS playlist and relay
// CDN traffic. Everything runs against mocked fetch — no network, no Wrangler.
const calls = [];
let responder = null;
globalThis.fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input.url ?? String(input);
  calls.push({url, headers: init?.headers ?? {}});
  const next = responder(url);
  if (!next) throw Error('unexpected fetch: ' + url);
  return Promise.resolve(typeof next === 'function' ? next() : next);
};
const {onRequestGet: resolve} = await import('../functions/api/link/resolve.js');
const {onRequestGet: stream, allowed} = await import('../functions/api/link/stream.js');
const req = path => new Request('https://sonora.test' + path);
const body = async response => JSON.parse(await response.text());

// (1) resolve.js trust boundary mirrors the client rules.
assert.equal((await body(await resolve({request: req('/api/link/resolve?url=' + encodeURIComponent('https://evil.test/a/b'))}))).error, 'unsupported');
assert.equal((await resolve({request: req('/api/link/resolve?url=' + encodeURIComponent('javascript:alert(1)'))})).status, 400);
assert.equal((await body(await resolve({request: req('/api/link/resolve?url=' + encodeURIComponent('https://www.mixcloud.com/user/cloudcast/'))}))).error, 'widget-only', 'Mixcloud must stay on widget playback, not the relay');

// (2) SoundCloud happy path: the widget's own client id resolves through api-widget, and the live
// mp4a HLS rendition is probed first — the listed audio/mpegurl entry answers 404 on the real service.
const WIDGET_ID = 'gqKBMSuBw5rbN9rDRYPqKNvF17ovlObu';
const track = kind => ({kind, title: 'Flickermood', duration: 213886, user: {username: 'Forss'}, media: {transcodings: [
  {format: {mime_type: 'audio/mp4; codecs="mp4a.40.2"'}, url: 'https://api-widget.soundcloud.com/media/soundcloud:tracks:293/live1/stream/hls'},
  {format: {mime_type: 'audio/mp4; codecs="mp4a.40.2"'}, url: 'https://api-widget.soundcloud.com/media/soundcloud:tracks:293/live2/stream/hls'},
  {format: {mime_type: 'audio/mpegurl'}, url: 'https://api-widget.soundcloud.com/media/soundcloud:tracks:293/dead/stream/hls'},
]}});
responder = url => {
  if (url.startsWith('https://api-widget.soundcloud.com/resolve?')) {
    assert.match(url, /format=json/, 'the widget endpoint needs format=json');
    assert.match(url, new RegExp('client_id=' + WIDGET_ID), 'the widget client id must be tried first');
    return {ok: true, json: async () => track('track')};
  }
  if (url.includes('/live1/stream/hls')) return {ok: true, json: async () => ({url: 'https://cf-media.sndcdn.com/x.m3u8?Policy=1'})};
  return null;
};
const resolved = await resolve({request: req('/api/link/resolve?url=' + encodeURIComponent('https://soundcloud.com/forss/flickermood'))});
assert.equal(resolved.status, 200);
const data = await body(resolved);
assert.equal(data.platform, 'soundcloud');
assert.equal(data.title, 'Flickermood');
assert.equal(data.artist, 'Forss');
assert.ok(Math.abs(data.duration - 213.886) < 1e-9);
assert.equal(data.hls, '/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/x.m3u8?Policy=1'));
assert.ok(!calls.some(c => c.url.includes('/dead/stream/hls')), 'the dead mpegurl rendition must be probed last');
assert.ok(calls.some(c => c.url.includes('/live1/stream/hls')), 'the first live mp4a rendition must be probed first');

// (2b) Both mp4a renditions dead → the mpegurl fallback is still reachable.
responder = url => {
  if (url.startsWith('https://api-widget.soundcloud.com/resolve?')) return {ok: true, json: async () => track('track')};
  if (url.includes('/live1/stream/hls') || url.includes('/live2/stream/hls')) return {ok: false, status: 404, json: async () => ({})};
  if (url.includes('/dead/stream/hls')) return {ok: true, json: async () => ({url: 'https://cf-media.sndcdn.com/fallback.m3u8'})};
  return null;
};
const fallback = await body(await resolve({request: req('/api/link/resolve?url=' + encodeURIComponent('https://soundcloud.com/forss/flickermood'))}));
assert.equal(fallback.hls, '/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/fallback.m3u8'), 'a listed-but-last rendition must still serve when the live ones fail');

// (3) Client-id rotation: widget id and site id rejected → one scrape-and-retry with the scraped id.
calls.length = 0;
const FRESH = 'FreshScrapedId' + '0'.repeat(18); // exactly the 32 chars the scraper accepts
responder = url => {
  if (url.startsWith('https://api-widget.soundcloud.com/resolve?')) {
    if (url.includes('client_id=' + FRESH)) {
      assert.match(url, new RegExp('client_id=' + FRESH), 'the scraped client id must resolve');
      return {ok: true, json: async () => ({kind: 'track', title: 'T', duration: 1000, media: {transcodings: [{format: {mime_type: 'audio/mp4'}, url: 'https://api-widget.soundcloud.com/media/soundcloud:tracks:293/fresh/stream/hls'}]}})};
    }
    return {ok: false, status: 401, json: async () => ({})};
  }
  if (url === 'https://soundcloud.com/') return {ok: true, text: async () => '<script crossorigin src="https://a-v2.sndcdn.com/assets/55-deadbeef.js"></script>'};
  if (url === 'https://a-v2.sndcdn.com/assets/55-deadbeef.js') return {ok: true, text: async () => 'config={client_id:"' + FRESH + '"}'};
  if (url.includes('/fresh/stream/hls')) {
    assert.match(url, new RegExp('client_id=' + FRESH), 'playlist request must use the scraped client id');
    return {ok: true, json: async () => ({url: 'https://cf-media.sndcdn.com/y.m3u8'})};
  }
  return null;
};
const rotated = await resolve({request: req('/api/link/resolve?url=' + encodeURIComponent('https://m.soundcloud.com/forss/flickermood'))});
assert.equal(rotated.status, 200, 'scrape-and-retry must recover a rotated client id');

// (4) stream.js host allowlist: never a general proxy.
assert.equal((await stream({request: req('/api/link/stream?u=' + encodeURIComponent('https://evil.test/x'))})).status, 403);
assert.equal((await stream({request: req('/api/link/stream?u=' + encodeURIComponent('http://cf-media.sndcdn.com/x'))})).status, 403, 'plain http targets must be refused');
assert.equal((await stream({request: req('/api/link/stream?u=not-a-url')})).status, 400);
assert.equal(allowed(new URL('https://cf-media.sndcdn.com/a')), true);
assert.equal(allowed(new URL('https://api-v2.soundcloud.com/a')), true);
assert.equal(allowed(new URL('https://playback.media-streaming.soundcloud.cloud/a/playlist.m3u8')), true, 'signed HLS playlists live on soundcloud.cloud');
assert.equal(allowed(new URL('https://sndcdn.com.evil.test/a')), false, 'suffix tricks must not pass');

// (5) Segment relay: Range passes through, bytes stream back, cookies never do.
calls.length = 0;
responder = () => ({ok: true, status: 206, headers: new Headers({'content-type': 'audio/mp4', 'set-cookie': 'secret=1'}), body: 'BYTES'});
const seg = await stream({request: new Request('https://sonora.test/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/seg1.m4s'), {headers: {range: 'bytes=0-99'}})});
assert.equal(seg.status, 206);
assert.equal(await seg.text(), 'BYTES');
assert.equal(calls[0].headers.range, 'bytes=0-99', 'Range header must reach the CDN');
assert.equal(seg.headers.get('set-cookie'), null, 'upstream cookies must be dropped');

// (6) Playlist relay rewrites every segment URI to this endpoint so native HLS and hls.js share one path,
// including URIs inside tag attributes (#EXT-X-MAP/#EXT-X-KEY) that the CDN serves without CORS headers.
responder = () => ({ok: true, status: 200, headers: new Headers({'content-type': 'application/vnd.apple.mpegurl'}), text: async () => '#EXTM3U\n#EXT-X-MAP:URI="init.mp4"\n#EXT-X-KEY:METHOD=NONE,URI="key.bin"\nseg1.m4s\nhttps://cf-media.sndcdn.com/abs.m4s\nhttps://evil.test/keep.m4s\n#EXT-X-ENDLIST'});
const playlist = await stream({request: req('/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/x/x.m3u8'))});
const text = await playlist.text();
const lines = text.split('\n');
assert.match(playlist.headers.get('content-type'), /mpegurl/);
assert.equal(lines[0], '#EXTM3U');
assert.equal(lines[1], '#EXT-X-MAP:URI="/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/x/init.mp4') + '"', 'the init segment URI attribute must be proxied');
assert.equal(lines[2], '#EXT-X-KEY:METHOD=NONE,URI="/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/x/key.bin') + '"', 'key URI attributes must be proxied too');
assert.equal(lines[3], '/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/x/seg1.m4s'), 'relative segments resolve against the playlist');
assert.equal(lines[4], '/api/link/stream?u=' + encodeURIComponent('https://cf-media.sndcdn.com/abs.m4s'));
assert.equal(lines[5], 'https://evil.test/keep.m4s', 'non-CDN lines stay untouched instead of being proxied');
assert.equal(lines[6], '#EXT-X-ENDLIST');

console.log('PASS: link relay resolve trust boundary, committed/scraped client-id rotation, signed HLS playlist handoff, stream host allowlist, Range/cookie hygiene, playlist segment rewriting');
