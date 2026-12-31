import { useEffect, useState } from "react";

// State that is still there after a reload. It is kept in this browser only.
export function useSaved(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be full or switched off. The page works without it.
    }
  }, [key, value]);

  return [value, setValue];
}
