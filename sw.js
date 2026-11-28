/* =====================================================================
   sw.js — Service worker: guarda la app en el dispositivo para que
   funcione sin internet una vez instalada. No envía ni recibe datos.
   Al publicar una versión nueva, cambie VERSION para actualizar la copia.
   ===================================================================== */
"use strict";

const VERSION = "pilotes-ec3-v1.2";
const ARCHIVOS = [
  "./", "./index.html", "./manifest.webmanifest", "./css/estilos.css",
  "./js/tablas.js", "./js/suelo.js", "./js/capacidad.js", "./js/grupo.js", "./js/asentamiento.js",
  "./js/transferencia.js", "./js/prueba_carga.js", "./js/validacion.js", "./js/graficos.js",
  "./js/reporte.js", "./js/caso_ejemplo.js", "./js/app.js", "./pruebas/pruebas.html",
  "./iconos/icono-192.png", "./iconos/icono-512.png", "./iconos/icono-maskable-512.png",
  "./iconos/apple-touch-icon.png", "./iconos/favicon.png"
];

self.addEventListener("install", ev => {
  ev.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", ev => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Primero la red (siempre la versión más nueva si hay internet); sin conexión, la copia guardada.
self.addEventListener("fetch", ev => {
  if (ev.request.method !== "GET" || new URL(ev.request.url).origin !== self.location.origin) return;
  ev.respondWith(fetch(ev.request).then(resp => {
    if (resp.ok) { const copia = resp.clone(); caches.open(VERSION).then(c => c.put(ev.request, copia)); }
    return resp;
  }).catch(() => caches.match(ev.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html"))));
});
