/*
 * BACHECA AUTO PROVA - Service Worker PWA + Firebase Cloud Messaging
 * Repository: saso-jc14/bacheca-auto-prova-pwa
 * Scope: /bacheca-auto-prova-pwa/
 *
 * Questo worker è separato da quello della PWA originale:
 * usa una cache autonoma e gestisce notifiche/azioni per Bacheca Auto PROVA.
 */
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

const CACHE_NAME = "bacheca-auto-prova-pwa-v2";
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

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
    // Le notifiche di questa PWA possono aprire soltanto pagine dello stesso host.
    return url.origin === self.location.origin ? url.href : base;
  } catch (e) {
    return base;
  }
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(key => key.startsWith("bacheca-auto-prova-pwa-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && event.request.method === "GET") {
    event.respondWith(
      caches.match(event.request).then(cached => cached || fetch(event.request))
    );
  }
});

messaging.onBackgroundMessage(function(payload) {
  const data = payload && payload.data ? payload.data : {};
  const notification = payload && payload.notification ? payload.notification : {};

  const title = testoValido(notification.title || data.title, "Bacheca Auto PROVA");
  const body = testoValido(
    notification.body || data.body || data.message,
    "Hai una nuova notifica."
  );

  const options = {
    body: body,
    icon: "./icons/icon-192.png",
    badge: "./icons/icon-192.png",
    data: { ...data, url: urlDestinazione(data) },
    tag: testoValido(data.tag, "bacheca-auto-prova-notifica"),
    renotify: false,
    silent: data.sound === "none"
  };

  if (data.sound === "vibrate") options.vibrate = [200, 100, 200];

  if (data.actionsEnabled === "true" && data.movementId && data.actionKey) {
    if (data.notificationType === "missedBooking") {
      options.actions = [
        { action: "CONFERMA", title: "CONFERMA PARTENZA" },
        { action: "ELIMINA", title: "ELIMINA" }
      ];
    } else {
      options.actions = [
        { action: "CONFERMA", title: "Conferma" },
        { action: "RINVIA", title: "Rinvia 10 minuti" }
      ];
    }
  }

  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", function(event) {
  event.notification.close();

  const data = event.notification.data || {};
  const target = new URL(urlDestinazione(data));

  if (data.movementId && data.actionKey) {
    target.searchParams.set("baAction", event.action || "APRI");
    target.searchParams.set("baMovementId", String(data.movementId));
    target.searchParams.set("baActionKey", String(data.actionKey));
    if (data.notificationType) target.searchParams.set("baNotificationType", String(data.notificationType));
  }

  const destination = target.href;

  event.waitUntil((async function() {
    const windows = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    for (const client of windows) {
      let clientUrl;
      try {
        clientUrl = new URL(client.url);
      } catch (e) {
        continue;
      }

      // Riutilizza soltanto una finestra appartenente alla nuova PWA.
      if (
        clientUrl.origin === self.location.origin &&
        clientUrl.pathname.startsWith(new URL(self.registration.scope).pathname) &&
        "focus" in client
      ) {
        if (client.url !== destination && "navigate" in client) {
          await client.navigate(destination);
        }
        return client.focus();
      }
    }

    return self.clients.openWindow(destination);
  })());
});
