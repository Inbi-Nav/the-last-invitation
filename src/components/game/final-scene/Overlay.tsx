import { useEffect, useRef, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
export function SceneOverlay({ children }: { children: ReactNode }) {
  const root = useRef<Root | null>(null);
  useEffect(() => {
    const element = document.createElement("div");
    element.className = "scene-overlay-root";
    document.body.appendChild(element);
    const instance = createRoot(element);
    root.current = instance;
    return () => {
      root.current = null;
      queueMicrotask(() => {
        instance.unmount();
        element.remove();
      });
    };
  }, []);
  useEffect(() => {
    root.current?.render(children);
  }, [children]);
  return null;
}
