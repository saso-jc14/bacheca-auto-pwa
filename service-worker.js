
/*
 * BACHECA AUTO
 * SERVICE WORKER PRINCIPALE
 * PWA + FIREBASE CLOUD MESSAGING
 *
 * Questo è l'unico Service Worker da utilizzare
 * per la PWA e per le notifiche.
 */

importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
);

const CACHE_NAME = "bacheca-auto-launcher-v6";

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
   DESTINAZIONE PRINCIPALE DELLA PWA
-------------------------------------------------- */

function destinazionePWA(data) {
  const base = self.registration.scope;

  const richiesta =
    data && (data.url || data.link)
      ? data.url || data.link
      : base;

  try {
    const url = new URL(richiesta, base);

    // La notifica può aprire soltanto pagine
    // appartenenti al dominio della PWA.
    if (url.origin !== self.location.origin) {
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
   CACHE
-------------------------------------------------- */

self.addEventListener("fetch", event => {

  const richiesta = event.request;
  const url = new URL(richiesta.url);

  if (
    url.origin !== self.location.origin ||
    richiesta.method !== "GET"
  ) {
    return;
  }

  event.respondWith(
    caches.match(richiesta).then(risposta => {
      return risposta || fetch(richiesta);
    })
  );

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

  const titolo =
    notifica.title ||
    data.title ||
    "Bacheca Auto";

  const testo =
    notifica.body ||
    data.body ||
    data.message ||
    "Hai una nuova notifica.";

  return self.registration.showNotification(titolo, {

    body: testo,

    icon: "./icons/icon-192.png",

    badge: "./icons/icon-192.png",

    tag: data.tag || "bacheca-auto-notifica",

    renotify: false,

    data: {
      url: destinazionePWA(data)
    }

  });

});

/* --------------------------------------------------
   TOCCO SULLA NOTIFICA
-------------------------------------------------- */

self.addEventListener("notificationclick", event => {

  event.notification.close();

  const destinazione = destinazionePWA(
    event.notification.data || {}
  );

  event.waitUntil((async () => {

    /*
     * Cerchiamo prima eventuali finestre della PWA.
     * Escludiamo esplicitamente la pagina di test.
     */

    const finestre = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    for (const finestra of finestre) {

      const urlFinestra = new URL(finestra.url);

      if (
        urlFinestra.origin === self.location.origin &&
        !urlFinestra.pathname.endsWith("/test-fcm.html") &&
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

    /*
     * Se non esiste una finestra utilizzabile,
     * chiediamo al browser di aprire la PWA
     * dalla sua pagina iniziale.
     */

    return self.clients.openWindow(destinazione);

  })());

});
