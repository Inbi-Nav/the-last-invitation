import { Component, type ReactNode } from "react";

export default class AssetBoundary extends Component<
  { fallback: ReactNode; label: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn(`Model "${this.props.label}" is unavailable`, error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
