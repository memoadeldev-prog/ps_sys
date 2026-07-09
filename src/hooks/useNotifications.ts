"use client";

import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

interface NotificationPayload {
  title: string;
  body: string;
  type: "info" | "warning" | "success" | "error";
}

let socket: Socket | null = null;

export function useNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>("default");

  useEffect(() => {
    if ("Notification" in window) {
      setPermission(Notification.permission);
      if (Notification.permission === "default") {
        Notification.requestPermission().then(setPermission);
      }
    }

    if (!socket) {
      socket = io({ path: "/socket.io" });
    }

    const handleNotification = (data: NotificationPayload) => {
      // Create system notification if allowed
      if (Notification.permission === "granted") {
        new Notification(data.title, {
          body: data.body,
          icon: "/icons/icon-192.png", // Ensure this exists from PWA setup
        });
      }

      // Play sound notification
      try {
        const audio = new Audio('/audio/notification.mp3');
        audio.play().catch(e => console.log('Audio play failed', e));
      } catch (e) {
        console.log('Audio initialization failed', e);
      }
    };

    socket.on("notification", handleNotification);

    return () => {
      socket?.off("notification", handleNotification);
    };
  }, []);

  return { permission, socket };
}
