import { useLayoutEffect } from "react";

// The load list folds down like the side wall of a truck while the page scrolls through the room below it.
// So it never lies across the picture.
export function useFold(board, room) {
  useLayoutEffect(() => {
    const sheet = board.current;
    const space = room.current;
    let fold = 0;
    // The room is half a screen high, and the list is folded when the end of the room reaches the lower edge.
    const start = () => space.offsetTop - space.offsetHeight * 2;
    const show = () => {
      fold = space.offsetHeight ? Math.min(1, Math.max(0, (scrollY - start()) / space.offsetHeight)) : 0;
      sheet.style.setProperty("--fold", fold);
    };
    const measure = () => {
      sheet.style.setProperty("--tall", `${sheet.offsetHeight}px`);
      show();
    };
    // Whoever comes back with the keyboard finds the list unfolded.
    const unfold = (event) => {
      if (fold < 0.3) return;
      scrollTo({ top: start(), behavior: "instant" });
      show();
      event.target.scrollIntoView({ block: "nearest", behavior: "instant" });
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(sheet);
    sizes.observe(space);
    measure();
    addEventListener("scroll", show, { passive: true });
    sheet.addEventListener("focusin", unfold);
    return () => {
      sizes.disconnect();
      removeEventListener("scroll", show);
      sheet.removeEventListener("focusin", unfold);
    };
  }, [board, room]);
}
