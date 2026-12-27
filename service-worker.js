/*
 * BACHECA AUTO - Service Worker PWA + Firebase Cloud Messaging
 * Repository: saso-jc14/bacheca-auto-pwa
 * Scope: /bacheca-auto-pwa/
 * Derivato dalla versione v5 di PROVA: mantiene apertura diretta della Bacheca
 * dal clic notifica e le azioni Conferma/Rinvia.
 * Le richieste POST verso Apps Script non vengono intercettate da questo worker.
 */

importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

const CACHE_NAME = "bacheca-auto-pwa-v5";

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

const APP_URL_BACHECA =
  "https://script.google.com/macros/s/AKfycbxVCS8f3BF7G9-lDAgPdU80tifAFBVRarTbyTAyUf1s5V08HReKjl6CfKtNtk_zRsIK/exec";

function testoValido(valore, predefinito) {
  return typeof valore === "string" && valore.trim()
    ? valore.trim()
    : predefinito;
}

/*
 * Accetta soltanto:
 * - pagine della PWA;
 * - endpoint Apps Script della Bacheca originale.
 *
 * Se il collegamento è quello della PWA, lo converte
 * nell'apertura diretta della Bacheca Apps Script originale.
 */
function urlDestinazione(data) {
  const base = self.registration.scope;
  const richiesta = data && (data.url || data.link);

  if (!richiesta) return APP_URL_BACHECA;

  try {
    const url = new URL(richiesta, base);

    if (url.origin === self.location.origin) {
      return APP_URL_BACHECA;
    }

    const appsScriptValido =
      url.protocol === "https:" &&
      url.hostname === "script.google.com" &&
      url.port === "" &&
      url.pathname === new URL(APP_URL_BACHECA).pathname;

    if (appsScriptValido) return url.href;

    return APP_URL_BACHECA;

  } catch (e) {
    return APP_URL_BACHECA;
  }
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          key !== CACHE_NAME &&
          key.startsWith("bacheca-auto-pwa-")
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// Le navigazioni HTML sono network-first.
// Gli asset restano cache-first.
// Le POST verso Apps Script non vengono intercettate.

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  const isNavigation =
    request.mode === "navigate" ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/");

  if (isNavigation) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request, { cache: "no-store" });

        if (response && response.ok) {
          const cleanIndexUrl =
            new URL("./index.html", self.registration.scope).href;

          await cache.put(cleanIndexUrl, response.clone());
        }

        return response;

      } catch (error) {
        const cleanIndexUrl =
          new URL("./index.html", self.registration.scope).href;

        const cleanRootUrl =
          new URL("./", self.registration.scope).href;

        const cached =
          await cache.match(cleanIndexUrl) ||
          await cache.match(cleanRootUrl);

        if (cached) return cached;

        throw error;
      }
    })());

    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);

    if (cached) {
      event.waitUntil(
        fetch(request)
          .then(response => {
            if (response && response.ok) {
              return cache.put(request, response.clone());
            }
          })
          .catch(() => {})
      );

      return cached;
    }

    const response = await fetch(request);

    if (response && response.ok) {
      await cache.put(request, response.clone());
    }

    return response;
  })());
});

messaging.onBackgroundMessage(function(payload) {
  const data = payload && payload.data ? payload.data : {};
  const notification = payload && payload.notification
    ? payload.notification
    : {};

  const title = testoValido(
    notification.title || data.title,
    "Bacheca Auto"
  );

  const body = testoValido(
    notification.body || data.body || data.message,
    "Hai una nuova notifica."
  );

  const options = {
    body: body,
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
    renotify: false,
    silent: data.sound === "none"
  };

  if (data.sound === "vibrate") {
    options.vibrate = [200, 100, 200];
  }

  if (
    data.actionsEnabled === "true" &&
    data.movementId &&
    data.actionKey &&
    (
      data.notificationType === "departure" ||
      data.notificationType === "return"
    )
  ) {
    options.actions = [
      { action: "CONFERMA", title: "Conferma" },
      { action: "RINVIA", title: "Rinvia 10 minuti" }
    ];
  }

  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", function(event) {
  event.notification.close();

  const data = event.notification.data || {};
  const target = new URL(urlDestinazione(data));

  if (data.movementId && data.actionKey) {
    target.searchParams.set(
      "baAction",
      event.action || "APRI"
    );

    target.searchParams.set(
      "baMovementId",
      String(data.movementId)
    );

    target.searchParams.set(
      "baActionKey",
      String(data.actionKey)
    );

    if (data.notificationType) {
      target.searchParams.set(
        "baNotificationType",
        String(data.notificationType)
      );
    }
  }

  const destination = target.href;

  // Per Apps Script apriamo una nuova finestra direttamente.
  // Non navighiamo la finestra GitHub Pages già aperta.
  if (target.origin !== self.location.origin) {
    event.waitUntil(
      self.clients.openWindow(destination)
    );
    return;
  }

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

      if (
        clientUrl.origin === self.location.origin &&
        clientUrl.pathname.startsWith(
          new URL(self.registration.scope).pathname
        ) &&
        "focus" in client
      ) {
        if (
          client.url !== destination &&
          "navigate" in client
        ) {
          await client.navigate(destination);
        }

        return client.focus();
      }
    }

    return self.clients.openWindow(destination);
  })());
});
