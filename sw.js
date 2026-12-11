const CACHE='atelier-robots-v31';
const ASSETS=["audio/spike-0.wav","audio/spike-1.wav","audio/spike-2.wav","audio/nxt-0.wav","audio/nxt-1.wav","audio/nxt-2.wav","audio/makey-0.wav","audio/makey-1.wav","audio/makey-2.wav","audio/sphero-0.wav","audio/sphero-1.wav","audio/sphero-2.wav","audio/ozobot-0.wav","audio/ozobot-1.wav","audio/ozobot-2.wav","images/spike-transparent.png","images/nxt-transparent.png","images/makey-transparent.png","images/ozobot-transparent.png","images/sphero-transparent.png","blocks/factory.js","blocks/spike.js","blocks/nxt.js","blocks/makey.js","blocks/sphero.js","blocks/ozobot.js","scenarios.js","families.js","drivers.js","makecode.js","audio/wedo-0.wav","audio/wedo-1.wav","audio/wedo-2.wav","audio/ev3-0.wav","audio/ev3-1.wav","audio/ev3-2.wav","audio/mbot-0.wav","audio/mbot-1.wav","audio/mbot-2.wav","images/recit-fp-compact.png","images/wedo-transparent.png","images/ev3-transparent.png","images/mbot-transparent.png","images/CREDITS.txt","./", "index.html", "style.css?v=0.7.4", "engine.js", "simulation.js", "projects.js", "bluetooth.js", "app.js?v=0.7.4", "icon.svg", "manifest.webmanifest", "blocks/mbot.js", "blocks/wedo.js", "blocks/ev3.js", "vendor/blockly/LICENSE", "vendor/blockly/blockly_compressed.js", "vendor/blockly/fr.js", "vendor/blockly/media/disconnect.wav", "vendor/blockly/media/disconnect.ogg", "vendor/blockly/media/pilcrow.png", "vendor/blockly/media/click.mp3", "vendor/blockly/media/handopen.cur", "vendor/blockly/media/resize-handle.svg", "vendor/blockly/media/handdelete.cur", "vendor/blockly/media/delete.mp3", "vendor/blockly/media/foldout-icon.svg", "vendor/blockly/media/disconnect.mp3", "vendor/blockly/media/quote1.png", "vendor/blockly/media/quote0.png", "vendor/blockly/media/1x1.gif", "vendor/blockly/media/sprites.svg", "vendor/blockly/media/delete-icon.svg", "vendor/blockly/media/handclosed.cur", "vendor/blockly/media/click.wav", "vendor/blockly/media/delete.ogg", "vendor/blockly/media/sprites.png", "vendor/blockly/media/delete.wav", "vendor/blockly/media/dropdown-arrow.svg", "vendor/blockly/media/click.ogg"];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('atelier-robots-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Prefer fresh pages/styles; retain offline fallback. Never reload an active robot program.
self.addEventListener('fetch', event => {
 const request = event.request;
 if(request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
 event.respondWith((async () => {
  const cache = await caches.open(CACHE);
  try {
   const response = await fetch(request, {cache:'no-cache'});
   if(response.ok) await cache.put(request, response.clone());
   return response;
  } catch(error) {
   const cached = await cache.match(request, {ignoreSearch:true});
   if(cached) return cached;
   if(request.mode === 'navigate') { const home = await cache.match('index.html'); if(home) return home; }
   throw error;
  }
 })());
});
