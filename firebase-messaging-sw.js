importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyCdWaxcQTOvZo70dbra2AHR08V1oD-jLkI",
  authDomain: "bacheca-auto.firebaseapp.com",
  projectId: "bacheca-auto",
  storageBucket: "bacheca-auto.firebasestorage.app",
  messagingSenderId: "633473501201",
  appId: "1:633473501201:web:e2a33737f021f05d02c9b0"
});

const messaging = firebase.messaging();

const TEST_PAGE_URL =
  "https://saso-jc14.github.io/bacheca-auto-pwa/test-fcm.html";

messaging.onBackgroundMessage(function(payload) {
  const data = payload.data || {};
  const notification = payload.notification || {};

  const title = notification.title || data.title || "Bacheca Auto";
  const body = notification.body || data.body || "Hai una nuova notifica.";

  const options = {
    body: body,
    icon: "https://saso-jc14.github.io/bacheca-auto-pwa/icons/icon-192.png",
    badge: "https://saso-jc14.github.io/bacheca-auto-pwa/icons/icon-192.png",
    data: {
      url: data.url || TEST_PAGE_URL
    }
  };

  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", function(event) {
  event.notification.close();

  const targetUrl =
    (event.notification.data && event.notification.data.url) || TEST_PAGE_URL;

  event.waitUntil((async function() {
    const windowClients = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    for (const client of windowClients) {
      let clientUrl;
      try {
        clientUrl = new URL(client.url);
      } catch (e) {
        continue;
      }

      if (
        clientUrl.origin === new URL(targetUrl).origin &&
        clientUrl.pathname.endsWith("/test-fcm.html")
      ) {
        if (typeof client.navigate === "function") {
          await client.navigate(targetUrl);
        }
        return client.focus();
      }
    }

    return self.clients.openWindow(targetUrl);
  })());
});
