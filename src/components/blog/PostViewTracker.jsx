"use client";

import { useEffect, useRef } from "react";

export default function PostViewTracker({ postId }) {
  const sentRef = useRef(false);

  useEffect(() => {
    if (!postId || sentRef.current) return;

    const storageKey = `viewed_post_${postId}`;
    try {
      if (sessionStorage.getItem(storageKey)) {
        sentRef.current = true;
        return;
      }
      sessionStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage access restrictions
    }

    sentRef.current = true;
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId }),
    }).catch(() => {});
  }, [postId]);

  return null;
}
