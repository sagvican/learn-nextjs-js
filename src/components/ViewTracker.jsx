"use client";

import { useEffect } from "react";

/**
 * Counts one view per browser session. Doing this from the client (instead of
 * during server render) stops prefetches, refreshes and bots-without-JS from
 * inflating the number.
 */
export function ViewTracker({ postId }) {
  useEffect(() => {
    const key = `inkwell:viewed:${postId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: fall through and count once per mount.
    }
    fetch(`/api/posts/${postId}/view`, { method: "POST", keepalive: true }).catch(
      () => {},
    );
  }, [postId]);

  return null;
}
