import { useEffect, useRef, useState } from "react";
import { cityOf, floorOf } from "./request.js";

// Starts the 3D picture behind the page and tells it about every change. Without fast WebGL the page works without it.
export function useFilm(canvas, move, load) {
  const film = useRef(null);
  const [state, setState] = useState("waiting"); // then "on" or "off"
  const [isMoving, setMoving] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const latest = useRef(null);
  latest.current = { move, load, isMoving };

  useEffect(() => {
    let isGone = false;
    const root = document.documentElement;
    const top = (selector) => document.querySelector(selector).offsetTop;
    const measure = () => {
      const screen = canvas.current.clientHeight; // as in the film. On a phone innerHeight leaves out what the bar of the browser covers
      const away = top(".questions") / screen;
      const gone = away + document.querySelector(".questions").offsetHeight / screen - 1;
      film.current?.setStops({ from: top(".from") / screen, to: top(".to") / screen, end: top(".request") / screen - 1.12, away, gone });
    };
    const watch = () => film.current?.setVisible(scrollY < top(".request") || scrollY > top(".questions") - canvas.current.clientHeight);

    root.classList.add("has-film");
    import("./film/film.js")
      .then(({ createFilm }) => !isGone && createFilm(canvas.current, { isStill: !latest.current.isMoving }))
      .then((created) => {
        if (isGone) return;
        film.current = created;
        for (const side of ["from", "to"]) {
          created.setPlace(side, cityOf(latest.current.move[side]), floorOf(latest.current.move[`${side}Floor`]));
        }
        measure();
        watch();
        created.setLoad(latest.current.load);
        created.setMoving(latest.current.isMoving);
        root.classList.add("is-ready");
        setState("on");
      })
      .catch((error) => {
        if (isGone) return;
        console.info(`No film: ${error.message}`);
        root.classList.replace("has-film", "no-film");
        setState("off");
      });
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    addEventListener("scroll", watch, { passive: true });
    return () => {
      isGone = true;
      sizes.disconnect();
      removeEventListener("scroll", watch);
    };
  }, [canvas]);

  useEffect(() => { film.current?.setLoad(load); }, [load]);
  useEffect(() => { film.current?.setPlace("from", cityOf(move.from), floorOf(move.fromFloor)); }, [move.from, move.fromFloor]);
  useEffect(() => { film.current?.setPlace("to", cityOf(move.to), floorOf(move.toFloor)); }, [move.to, move.toFloor]);
  useEffect(() => { film.current?.setMoving(isMoving); }, [isMoving]);

  return { isOn: state === "on", isOff: state === "off", isMoving, toggle: () => setMoving(!isMoving) };
}
