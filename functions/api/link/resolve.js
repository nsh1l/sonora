// Pages Function: resolve a SoundCloud link to a proxied HLS playlist the browser can actually analyse.
// shortcut: SoundCloud only — Mixcloud exposes no public stream API, so it keeps widget playback-position art., upgrade if Mixcloud publishes stream endpoints.
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
// The official widget's own client id; the site app id and a scraped one stay as rotation fallbacks.
const WIDGET_CLIENT_ID = 'gqKBMSuBw5rbN9rDRYPqKNvF17ovlObu';
const SITE_CLIENT_ID = 'wWpjnJprPZHR7iMxKjkXiVEcOEGPrC6t';
let scrapedClientId = '';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}});
}

// Same trust boundary as the client: https SoundCloud/Mixcloud links with at least a user/slug path.
function parseLink(raw) {
  let url;
  try { url = new URL(raw); } catch (_) { return null; }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname;
  const soundcloud = host === 'soundcloud.com' || host.endsWith('.soundcloud.com');
  const mixcloud = host === 'mixcloud.com' || host.endsWith('.mixcloud.com');
  if (!soundcloud && !mixcloud) return null;
  if (url.pathname.split('/').filter(Boolean).length < 2) return null;
  return {platform: soundcloud ? 'soundcloud' : 'mixcloud', href: url.href};
}

// The widget resolves through api-widget with format=json; api-v2 mints media urls that 404.
async function resolveTrack(href, clientId) {
  const response = await fetch('https://api-widget.soundcloud.com/resolve?url=' + encodeURIComponent(href) + '&format=json&client_id=' + clientId, {headers: {'user-agent': UA}});
  if (!response.ok) return null;
  const track = await response.json();
  if (track.kind !== 'track' || !track.media?.transcodings?.length) return null;
  return track;
}

// mp4a HLS renditions answer; the audio/mpegurl entry is listed but currently dead, so it is the last resort.
function ordered(transcodings) {
  return [...transcodings].sort((a, b) => (/mpegurl/i.test(a.format?.mime_type || '') ? 1 : 0) - (/mpegurl/i.test(b.format?.mime_type || '') ? 1 : 0));
}

async function signedPlaylist(transcodings, clientId) {
  for (const entry of ordered(transcodings)) {
    const response = await fetch(entry.url + '?client_id=' + clientId, {headers: {'user-agent': UA}});
    if (!response.ok) continue;
    const data = await response.json().catch(() => null);
    if (data?.url) return data.url;
  }
  return null;
}

async function scrapeClientId() {
  if (scrapedClientId) return scrapedClientId;
  try {
    const page = await fetch('https://soundcloud.com/', {headers: {'user-agent': UA}});
    const html = await page.text();
    const assets = [...new Set([...html.matchAll(/https:\/\/a-v2\.sndcdn\.com\/assets\/[^"\\]+\.js/g)].map(m => m[0]))].slice(0, 24);
    const bodies = await Promise.all(assets.map(asset => fetch(asset, {headers: {'user-agent': UA}}).then(r => r.text()).catch(() => '')));
    for (const body of bodies) {
      const match = body.match(/client_id[":=\\]+["']?([a-zA-Z0-9]{32})/);
      if (match) { scrapedClientId = match[1]; return scrapedClientId; }
    }
  } catch (_) { /* fall through to the committed ids */ }
  return SITE_CLIENT_ID;
}

export async function onRequestGet({request}) {
  const raw = new URL(request.url).searchParams.get('url') || '';
  const parsed = parseLink(raw);
  if (!parsed) return json({error: 'unsupported'}, 400);
  if (parsed.platform !== 'soundcloud') return json({error: 'widget-only'}, 422);

  // The widget id works today; the site id and a freshly scraped one cover rotation.
  const ids = [WIDGET_CLIENT_ID, SITE_CLIENT_ID, await scrapeClientId()];
  let track = null, clientId = '';
  for (const id of [...new Set(ids)]) {
    track = await resolveTrack(parsed.href, id);
    if (track) { clientId = id; break; }
  }
  if (!track) return json({error: 'unresolved'}, 502);

  const playlist = await signedPlaylist(track.media.transcodings, clientId);
  if (!playlist) return json({error: 'playlist'}, 502);

  return json({
    platform: 'soundcloud',
    title: String(track.title || '').slice(0, 160),
    artist: String(track.user?.username || '').slice(0, 80),
    duration: Math.max(0, Number(track.duration) || 0) / 1000,
    hls: '/api/link/stream?u=' + encodeURIComponent(playlist),
  });
}

export {parseLink, ordered, json};
