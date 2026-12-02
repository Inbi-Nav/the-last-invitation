import { useEffect } from "react";

export function useRelock(when: boolean) {
  useEffect(() => {
    if (!when) return;
    const id = window.setTimeout(() => {
      if (document.pointerLockElement) document.dispatchEvent(new Event("pointerlockchange"));
    }, 60);
    return () => window.clearTimeout(id);
  }, [when]);
}
