/*
 * BACHECA AUTO - Firebase Cloud Messaging service worker di test
 * Scope: /bacheca-auto-pwa/fcm/
 * Gestisce notifiche in background e apertura della PWA al tocco.
 */

importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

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
  const richiesta = data && (data.url || data.link);
  const base = self.location.origin + "/bacheca-auto-pwa/";
  if (!richiesta) return base;
  try {
    const url = new URL(richiesta, base);
    // Per sicurezza si aprono soltanto indirizzi dello stesso sito.
    return url.origin === self.location.origin ? url.href : base;
  } catch (e) {
    return base;
  }
}

messaging.onBackgroundMessage(function(payload) {
  const data = payload && payload.data ? payload.data : {};
  const notifica = payload && payload.notification ? payload.notification : {};
  const title = testoValido(notifica.title || data.title, "Bacheca Auto");
  const body = testoValido(notifica.body || data.body || data.message, "Hai una nuova notifica.");
  const options = {
    body: body,
    icon: "../icons/icon-192.png",
    badge: "../icons/icon-192.png",
    data: {
      url: urlDestinazione(data),
      ...data
    },
    tag: testoValido(data.tag, "bacheca-auto-notifica"),
    renotify: false
  };
  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", function(event) {
  event.notification.close();
  const destinazione = urlDestinazione(event.notification.data || {});
  event.waitUntil((async function() {
    const finestre = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const finestra of finestre) {
      if (finestra.url.startsWith(self.location.origin + "/bacheca-auto-pwa/") && "focus" in finestra) {
        if (finestra.url !== destinazione && "navigate" in finestra) {
          await finestra.navigate(destinazione);
        }
        return finestra.focus();
      }
    }
    return self.clients.openWindow(destinazione);
  })());
});
