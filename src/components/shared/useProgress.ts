import { useSyncExternalStore } from "react";
import { progress } from "../../game/progress/store";

export const useProgress = () => useSyncExternalStore(progress.subscribe, progress.get);
