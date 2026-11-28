const VERSION = 'superkids-compartido-offline-20261128-v222';
const NOTIF_OWNER_CACHE_V222='superkids-notification-session-v222';
const NOTIF_OWNER_URL_V222=new URL('./__notification_owner',self.location.href).href;
let notificationSessionWritesV222=Promise.resolve();
async function notificationOwnerV222(){await notificationSessionWritesV222;const cache=await caches.open(NOTIF_OWNER_CACHE_V222);const r=await cache.match(NOTIF_OWNER_URL_V222);return r?await r.text():'';}
self.addEventListener('message',event=>{
  if(event.data?.type!=='SUPERKIDS_NOTIF_SESSION')return;
  const uid=event.data.uid==='F2SHGFQYSuMWlkbQKV8yrKAXgaH3'?event.data.uid:'';
  notificationSessionWritesV222=notificationSessionWritesV222.catch(()=>{}).then(async()=>{const cache=await caches.open(NOTIF_OWNER_CACHE_V222);await cache.put(NOTIF_OWNER_URL_V222,new Response(uid));const notices=await self.registration.getNotifications();for(const n of notices)if(n.data?.targetUid&&n.data.targetUid!==uid)n.close();});
  event.waitUntil(notificationSessionWritesV222);
});
// Mostrar los avisos de Sofía una sola vez y esperar su publicación.
self.addEventListener('push', event => {
  let payload;try{payload=event.data?.json();}catch{return;}
  const notice=payload?.notification;
  if(notice?.title!=='SuperKids · Sofía'||typeof notice.body!=='string')return;
  event.stopImmediatePropagation();
  event.waitUntil((async()=>{
    const data=payload.data||{};
    if(data.type==='cliente_mensaje'&&(!data.targetUid||await notificationOwnerV222()!==data.targetUid))return;
    await self.registration.showNotification(notice.title,{
    body:notice.body.slice(0,500),
    tag:payload.webpush?.notification?.tag||'sofia-equipo',
    renotify:true,silent:false,vibrate:[200,100,200],
    icon:new URL('./icons/icon-192.png',self.location.href).href,
    data:{sofia:true,url:new URL('./pedidos.html',self.location.href).href,targetUid:data.targetUid||'',conversationId:/^[a-f0-9]{64}$/.test(data.conversationId||'')?data.conversationId:''}
    });
  })());
});
self.addEventListener('notificationclick', event => {
  if(!event.notification.data?.sofia)return;
  event.stopImmediatePropagation();event.notification.close();
  const base=new URL('./pedidos.html',self.location.href).href;
  const conversationId=event.notification.data.conversationId||'';
  const url=base+'#whatsapp-equipo'+(conversationId?'='+conversationId:'');
  event.waitUntil((async()=>{
    if(event.notification.data.targetUid&&await notificationOwnerV222()!==event.notification.data.targetUid)return;
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const existing=windows.find(w=>w.url.split('?')[0].split('#')[0]===base);
    if(existing){await existing.focus();existing.postMessage({type:'SUPERKIDS_ABRIR_WHATSAPP_EQUIPO',conversationId});return;}
    return self.clients.openWindow(url);
  })());
});
try {
  importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:'AIzaSyBn5zp89TGHUj6OkA8jyKm_ROfEazCRgUc',projectId:'superkidsbabys-222b0',messagingSenderId:'564588158910',appId:'1:564588158910:web:d478f56a15aa1c3f3223ef'});
  firebase.messaging();
} catch(error) {console.warn('FCM no disponible; modo offline conservado');}
const CACHE_APP = VERSION + '-app';
const CACHE_RECURSOS = VERSION + '-recursos';
const ARCHIVOS_APP = ['./', './index.html', './pedidos.html', './manifest.json', './manifest-admin.json', './pwa.js?v=20261128-v222', './sofia-gestion-v43.js?v=222', './icons/icon-192.png', './icons/icon-512.png'];
const LIBRERIAS = [
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js'
];

self.addEventListener('install', event => event.waitUntil((async () => {
  const app = await caches.open(CACHE_APP);
  // La nueva versión solo se activa cuando la portada quedó guardada. Esto
  // evita reemplazar una caché funcional por otra vacía durante un corte.
  await app.add(new Request('./index.html', { cache: 'reload' }));
  await Promise.allSettled(ARCHIVOS_APP.filter(url => url !== './index.html').map(url => app.add(url)));
  const recursos = await caches.open(CACHE_RECURSOS);
  await Promise.allSettled(LIBRERIAS.map(url => recursos.add(url)));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  const nombres = await caches.keys();
  await Promise.all(nombres.filter(n => (n.startsWith('superkids-compartido-offline-') || n.startsWith('superkids-gestion-offline-')) && n !== CACHE_APP && n !== CACHE_RECURSOS).map(n => caches.delete(n)));
  await self.clients.claim();
})()));

self.addEventListener('message', event => {
  const datos = event.data || {};
  if (datos.tipo !== 'GUARDAR_PANTALLA' || !datos.url) return;
  event.waitUntil((async () => {
    try {
      const respuesta = await fetch(datos.url, { cache: 'reload' });
      if (respuesta && respuesta.ok) {
        const cache = await caches.open(CACHE_APP);
        await cache.put(datos.url, respuesta.clone());
      }
    } catch (e) {}
  })());
});

async function navegacion(request) {
  const cache = await caches.open(CACHE_APP);
  try {
    const respuesta = await fetch(request);
    if (respuesta.ok) await cache.put(request, respuesta.clone());
    return respuesta;
  } catch (e) {
    return (await cache.match(request, { ignoreSearch:true })) ||
      (await cache.match(new URL(request.url).pathname.endsWith('pedidos.html') ? './pedidos.html' : './index.html')) ||
      (await cache.match('./')) ||
      new Response('<h2 style="font-family:sans-serif;text-align:center;margin-top:20vh">Sin conexión. Abre la aplicación una vez con internet para guardarla.</h2>', { headers:{'Content-Type':'text/html; charset=utf-8'} });
  }
}

async function cachePrimero(request) {
  const cache = await caches.open(CACHE_RECURSOS);
  const guardada = await cache.match(request);
  if (guardada) return guardada;
  const respuesta = await fetch(request);
  if (respuesta && (respuesta.ok || respuesta.type === 'opaque')) await cache.put(request, respuesta.clone());
  return respuesta;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') return event.respondWith(navegacion(request));
  if (url.hostname === 'www.gstatic.com' && url.pathname.includes('/firebasejs/')) return event.respondWith(cachePrimero(request));
  // Las fotos del catálogo viven en R2 y ya usan la caché del CDN/navegador.
  // No interceptarlas evita conservar respuestas externas fallidas.
  if (request.destination === 'image' && url.origin !== self.location.origin) return;
  if (request.destination === 'image') return event.respondWith(cachePrimero(request));
  if (url.origin === self.location.origin) return event.respondWith(cachePrimero(request));
});

