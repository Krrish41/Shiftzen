import { useEffect, useState } from "react";

// Which of the steps is on while a tall section scrolls past, counted from 0.
export function useStep(section, steps) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const read = () => {
      const { top, height } = section.current.getBoundingClientRect();
      const share = Math.max(0, -top / Math.max(1, height - innerHeight));
      setStep(Math.min(steps - 1, Math.floor(share * steps)));
    };
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, [section, steps]);
  return step;
}