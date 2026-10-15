import { useCallback, useState } from "react";

function load(storageKey: string): boolean {
  try {
    return window.localStorage.getItem(storageKey) === "1";
  } catch {
    return false;
  }
}

/** An on/off panel preference, off by default, kept in `localStorage` under `storageKey`. */
export function useStoredToggle(storageKey: string): [boolean, () => void] {
  const [on, setOn] = useState(() => load(storageKey));
  const toggle = useCallback(() => {
    setOn((current) => {
      try {
        window.localStorage.setItem(storageKey, current ? "0" : "1");
      } catch {
        // storage unavailable: the choice lasts for this session only
      }
      return !current;
    });
  }, [storageKey]);
  return [on, toggle];
}
