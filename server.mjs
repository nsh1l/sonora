const port = Number(Bun.env.PORT || 4178);
const types = {'.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.webmanifest':'application/manifest+json', '.png':'image/png', '.jpg':'image/jpeg', '.mp3':'audio/mpeg'};
const files = new Map(['samples/september-14.mp3','index.html','privacy.html','support.html','i18n.js', 'native-bridge.js','pwa.mjs','hls.light.min.js','sw.js','manifest.webmanifest','og.jpg','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','src/app.css','src/fullscreen.js','src/ui.js','src/audio.js','src/main.js','src/link.js','src/adoption.js','src/styles/bloom.js','src/styles/orbit.js','src/styles/cymatic.js','src/styles/tide.js','src/styles/velvet.js','src/styles/enso.js','src/styles/dice.js','src/styles/dub.js','src/styles/datamosh.js'].map(name => ['/'+name,name]));
files.set('/', 'index.html');
Bun.serve({port, fetch(req) {
  const name = files.get(new URL(req.url).pathname);
  if (!name) return new Response('Not found', {status:404});
  const type = types[name.slice(name.lastIndexOf('.'))];
  return new Response(Bun.file(new URL(name, import.meta.url)), {headers:{'Content-Type':type, 'Cache-Control':'no-cache'}});
}});
console.log(`SONORA listening on http://localhost:${port}`);
