/*
 * BACHECA AUTO
 * SERVICE WORKER PRINCIPALE PWA + FIREBASE CLOUD MESSAGING
 *
 * Gestisce:
 * - Cache della PWA
 * - Ricezione notifiche Firebase in background
 * - Apertura della PWA principale quando si tocca una notifica
 */

importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"
);
importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
);

const CACHE_NAME = "bacheca-auto-launcher-v5";

const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCdWaxcQTOvZo70dbra2AHR08V1oD-jLk",
  authDomain: "bacheca-auto.firebaseapp.com",
  projectId: "bacheca-auto",
  storageBucket: "bacheca-auto.firebasestorage.app",
  messagingSenderId: "633473501201",
  appId: "1:633473501201:web:e2a33737f021f05d02c9b0"
};

if (!firebase.apps.length) {
  firebase.initializeApp(FIREBASE_CONFIG);
}

const messaging = firebase.messaging();

/* --------------------------------------------------
   FUNZIONI DI SUPPORTO
-------------------------------------------------- */

function testoValido(valore, predefinito) {
  return typeof valore === "string" && valore.trim()
    ? valore.trim()
    : predefinito;
}

function urlPrincipalePWA() {
  return self.registration.scope;
}

function urlDestinazione(data) {
  const base = urlPrincipalePWA();
  const richiesta = data && (data.url || data.link);

  if (!richiesta) {
    return base;
  }

  try {
    const url = new URL(richiesta, base);

    // Non consentiamo destinazioni esterne alla PWA.
    if (
      url.origin !== self.location.origin ||
      !url.href.startsWith(base)
    ) {
      return base;
    }

    return url.href;

  } catch (errore) {
    return base;
  }
}

/* --------------------------------------------------
   INSTALLAZIONE
-------------------------------------------------- */

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(FILES);
    })
  );

  self.skipWaiting();
});

/* --------------------------------------------------
   ATTIVAZIONE
-------------------------------------------------- */

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key =>
            key.startsWith("bacheca-auto-launcher-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );
    })
  );

  self.clients.claim();
});

/* --------------------------------------------------
   CACHE PWA
-------------------------------------------------- */

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);

  if (
    url.origin === self.location.origin &&
    event.request.method === "GET"
  ) {
    event.respondWith(
      caches.match(event.request).then(cached => {
        return cached || fetch(event.request);
      })
    );
  }
});

/* --------------------------------------------------
   NOTIFICHE FIREBASE IN BACKGROUND
-------------------------------------------------- */

messaging.onBackgroundMessage(payload => {

  const data = payload && payload.data
    ? payload.data
    : {};

  const notifica = payload && payload.notification
    ? payload.notification
    : {};

  const titolo = testoValido(
    notifica.title || data.title,
    "Bacheca Auto"
  );

  const testo = testoValido(
    notifica.body || data.body || data.message,
    "Hai una nuova notifica."
  );

  return self.registration.showNotification(titolo, {

    body: testo,

    icon: "./icons/icon-192.png",

    badge: "./icons/icon-192.png",

    data: {
      ...data,
      url: urlDestinazione(data)
    },

    tag: testoValido(
      data.tag,
      "bacheca-auto-notifica"
    ),

    renotify: false
  });

});

/* --------------------------------------------------
   TOCCO SULLA NOTIFICA
   APERTURA DELLA PWA PRINCIPALE
-------------------------------------------------- */

self.addEventListener("notificationclick", event => {

  event.notification.close();

  const destinazione = urlDestinazione(
    event.notification.data || {}
  );

  event.waitUntil((async () => {

    const finestre = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    // Se la PWA è già aperta, la riportiamo in primo piano.
    for (const finestra of finestre) {

      if (
        finestra.url.startsWith(self.registration.scope) &&
        "focus" in finestra
      ) {

        if (
          finestra.url !== destinazione &&
          "navigate" in finestra
        ) {
          await finestra.navigate(destinazione);
        }

        return finestra.focus();
      }
    }

    // Se la PWA non è aperta, chiediamo al sistema di aprirla.
    return self.clients.openWindow(destinazione);

  })());

});
