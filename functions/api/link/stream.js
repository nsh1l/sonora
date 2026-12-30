// Pages Function: relay SoundCloud CDN HLS playlists and segments so the browser media pipeline
// can reach them same-origin. Strict host allowlist — this is never a general proxy.
// shortcut: segment URLs inside playlists are rewritten to this same endpoint so native HLS (Safari)
// and hls.js share one path; Range requests pass through for byte-accurate seeks., no upgrade planned
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const HOSTS = ['sndcdn.com', 'soundcloud.com', 'media-streaming.soundcloud.cloud'];

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}});
}

function allowed(url) {
  return url.protocol === 'https:' && HOSTS.some(host => url.hostname === host || url.hostname.endsWith('.' + host));
}

export async function onRequestGet({request}) {
  const raw = new URL(request.url).searchParams.get('u') || '';
  let target;
  try { target = new URL(raw); } catch (_) { return json({error: 'bad-target'}, 400); }
  if (!allowed(target)) return json({error: 'forbidden-host'}, 403);

  const headers = {'user-agent': UA};
  const range = request.headers.get('range');
  if (range) headers.range = range;
  const upstream = await fetch(target.href, {headers});
  if (!upstream.ok && upstream.status !== 206) return json({error: 'upstream', status: upstream.status}, 502);

  const contentType = upstream.headers.get('content-type') || '';
  if (/mpegurl/i.test(contentType)) {
    const base = target.href;
    const rewrite = raw => {
      try {
        const absolute = new URL(raw, base);
        return allowed(absolute) ? '/api/link/stream?u=' + encodeURIComponent(absolute.href) : raw;
      } catch (_) { return raw; }
    };
    const rewritten = (await upstream.text()).split('\n').map(line => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        // Attribute URIs (#EXT-X-MAP/#EXT-X-KEY) need the same relay or the browser fetches them cross-origin.
        return line.replace(/URI="([^"]+)"/g, (_, uri) => 'URI="' + rewrite(uri) + '"');
      }
      return rewrite(trimmed);
    }).join('\n');
    return new Response(rewritten, {status: 200, headers: {'content-type': 'application/vnd.apple.mpegurl', 'cache-control': 'no-store'}});
  }

  const out = new Headers(upstream.headers);
  out.delete('set-cookie');
  out.delete('set-cookie2');
  out.set('cache-control', 'no-store');
  return new Response(upstream.body, {status: upstream.status, headers: out});
}

export {allowed, HOSTS};
