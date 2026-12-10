/*
 * BACHECA AUTO - Service worker principale PWA + Firebase Cloud Messaging
 * Mantiene la cache del launcher e abilita la ricezione push per il futuro
 * utilizzo dalla PWA principale.
 */

importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

const CACHE_NAME = "bacheca-auto-launcher-v4";
const FILES = ["./", "./index.html", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png"];

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCdWaxcQTOvZo70dbra2AHR08V1oD-jLkI",
  authDomain: "bacheca-auto.firebaseapp.com",
  projectId: "bacheca-auto",
  storageBucket: "bacheca-auto.firebasestorage.app",
  messagingSenderId: "633473501201",
  appId: "1:633473501201:web:e2a33737f021f05d02c9b0"
};

if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
const messaging = firebase.messaging();

function testoValido(valore, predefinito) {
  return typeof valore === "string" && valore.trim() ? valore.trim() : predefinito;
}

function urlDestinazione(data) {
  const base = self.registration.scope;
  const richiesta = data && (data.url || data.link);
  if (!richiesta) return base;
  try {
    const url = new URL(richiesta, base);
    return url.origin === self.location.origin ? url.href : base;
  } catch (e) {
    return base;
  }
}

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith("bacheca-auto-launcher-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && event.request.method === "GET") {
    event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
  }
});

messaging.onBackgroundMessage(function(payload) {
  const data = payload && payload.data ? payload.data : {};
  const notifica = payload && payload.notification ? payload.notification : {};
  const title = testoValido(notifica.title || data.title, "Bacheca Auto");
  const body = testoValido(notifica.body || data.body || data.message, "Hai una nuova notifica.");
  return self.registration.showNotification(title, {
    body: body,
    icon: "./icons/icon-192.png",
    badge: "./icons/icon-192.png",
    data: { ...data, url: urlDestinazione(data) },
    tag: testoValido(data.tag, "bacheca-auto-notifica"),
    renotify: false
  });
});

self.addEventListener("notificationclick", function(event) {
  event.notification.close();
  const destinazione = urlDestinazione(event.notification.data || {});
  event.waitUntil((async function() {
    const finestre = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const finestra of finestre) {
      if (finestra.url.startsWith(self.registration.scope) && "focus" in finestra) {
        if (finestra.url !== destinazione && "navigate" in finestra) await finestra.navigate(destinazione);
        return finestra.focus();
      }
    }
    return self.clients.openWindow(destinazione);
  })());
});
