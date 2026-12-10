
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

messaging.onBackgroundMessage(function(payload) {
  const notificationTitle =
    payload.notification?.title || "Bacheca Auto";

  const notificationOptions = {
    body: payload.notification?.body || "Hai una nuova notifica.",
    icon: "./icons/icon-192.png",
    data: payload.data || {}
  };

  self.registration.showNotification(
    notificationTitle,
    notificationOptions
  );
});
