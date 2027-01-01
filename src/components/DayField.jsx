import { useEffect, useRef, useState } from "react";
import { addDays, addMonths, weekdayOf, weeksOf } from "../calendar.js";
import { describeDate, isPast, today } from "../request.js";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// How far each key moves the chosen day.
const KEYS = {
  ArrowLeft: (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp: (day) => addDays(day, -7),
  ArrowDown: (day) => addDays(day, 7),
  PageUp: (day) => addMonths(day, -1),
  PageDown: (day) => addMonths(day, 1),
  Home: (day) => addDays(day, -weekdayOf(day)),
  End: (day) => addDays(day, 6 - weekdayOf(day)),
};

export default function DayField({ id, value, onChange, ...rest }) {
  const button = useRef(null);
  const dialog = useRef(null);
  const [isOpen, setOpen] = useState(false);
  const wantsFocus = useRef(false);
  // The day that the keyboard stands on. Its month is the one that is shown.
  const [day, setDay] = useState(today);
  const isFirstMonth = day.slice(0, 7) <= today().slice(0, 7);

  const go = (next) => setDay(next < today() ? today() : next);
  function open() {
    go(value || today());
    wantsFocus.current = true;
    setOpen(true);
  }
  function choose(next) {
    onChange(next);
    close();
  }
  // The browser reports a closed dialog a moment later. By then a quick Enter may have opened the calendar again.
  function close() {
    dialog.current.close();
    setOpen(false);
  }

  // The calendar opens below the field, or as far down as the window has room.
  useEffect(() => {
    if (!isOpen) return undefined;
    const sheet = dialog.current;
    const place = () => {
      const field = button.current.getBoundingClientRect();
      const most = { left: document.documentElement.clientWidth - sheet.offsetWidth - 8, top: innerHeight - sheet.offsetHeight - 8 };
      sheet.style.left = `${Math.max(8, Math.min(field.left, most.left))}px`;
      sheet.style.top = `${Math.max(8, Math.min(field.bottom + 8, most.top))}px`;
    };
    sheet.showModal();
    place();
    addEventListener("scroll", place, { passive: true });
    addEventListener("resize", place);
    return () => {
      removeEventListener("scroll", place);
      removeEventListener("resize", place);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !wantsFocus.current) return;
    wantsFocus.current = false;
    dialog.current.querySelector("[tabindex='0']").focus({ preventScroll: true });
  }, [isOpen, day]);

  function press(event) {
    const move = KEYS[event.key];
    if (!move) return;
    event.preventDefault();
    wantsFocus.current = true;
    go(move(day));
  }

  return (
    <>
      <button
        {...rest}
        type="button"
        id={id}
        ref={button}
        className={`field day-field ${isPast(value) ? "is-over" : ""}`}
        aria-haspopup="dialog"
        onClick={open}
      >
        {value ? describeDate(value, { weekday: "short" }) : "Choose a day"}
      </button>
      <dialog
        ref={dialog}
        className="calendar"
        aria-label="Day of the move"
        onCancel={(event) => { event.preventDefault(); close(); }}
        onClose={() => !dialog.current.open && setOpen(false)}
        onClick={(event) => event.target === dialog.current && close()}
      >
        {isOpen && (
          <div className="leaf">
            <div className="month">
              <button type="button" aria-label="Month before" disabled={isFirstMonth} onClick={() => go(addMonths(day, -1))}>‹</button>
              <strong aria-live="polite">{describeDate(day, { day: undefined })}</strong>
              <button type="button" aria-label="Next month" onClick={() => go(addMonths(day, 1))}>›</button>
            </div>
            <table role="grid" aria-label={describeDate(day, { day: undefined })} onKeyDown={press}>
              <thead>
                <tr>{WEEKDAYS.map((name) => <th key={name} scope="col" abbr={name}>{name.slice(0, 2)}</th>)}</tr>
              </thead>
              <tbody key={day.slice(0, 7)}>
                {weeksOf(day).map((week, i) => (
                  <tr key={i}>
                    {week.map((date, k) => (
                      <td key={k} aria-selected={date ? date === value : undefined}>
                        {date && (
                          <button
                            type="button"
                            tabIndex={date === day ? 0 : -1}
                            disabled={isPast(date)}
                            aria-label={describeDate(date, { weekday: "long" })}
                            aria-current={date === today() ? "date" : undefined}
                            onClick={() => choose(date)}
                          >
                            {Number(date.slice(8))}
                          </button>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </dialog>
    </>
  );
}
