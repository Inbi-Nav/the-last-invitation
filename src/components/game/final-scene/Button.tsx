import type { ButtonHTMLAttributes } from "react";
export function SceneButton({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`scene-button ${className}`} {...props} />
  );
}
