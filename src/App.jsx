import { useMemo, useRef } from "react";
import DayField from "./components/DayField.jsx";
import LoadList from "./components/LoadList.jsx";
import LoadPlan from "./components/LoadPlan.jsx";
import Place from "./components/Place.jsx";
import QuoteComparison from "./components/QuoteComparison.jsx";
import RequestMessage from "./components/RequestMessage.jsx";
import { packTruck } from "./packing.js";
import { EMPTY_QUOTES, EXAMPLE_QUOTES } from "./quotes.js";
import { EMPTY_MOVE, cityOf, describeDate, exampleMove, isPast } from "./request.js";
import { useFilm } from "./useFilm.js";
import { useFold } from "./useFold.js";
import { useSaved } from "./useSaved.js";
import { useStep } from "./useStep.js";

const QUESTIONS = [
  "Is this price fixed, or can it change once my things are on the truck?",
  "Is it your own truck and crew, or do you hand the move to another company?",
  "Do my things travel alone, or together with other loads?",
  "Which company insures the move, up to which amount, and what is not covered?",
  "On which day does it arrive, and what happens if it is late?",
  "How much do I pay in advance, and do I get a receipt with your address and GST number?",
];

const START = { move: exampleMove(), quotes: EXAMPLE_QUOTES, isExample: true };
const EMPTY = { move: EMPTY_MOVE, quotes: EMPTY_QUOTES, isExample: false };

function describeDay(date) {
  if (!date) return "Choose a day";
  if (isPast(date)) return "This day is over. Choose a later one.";
  return describeDate(date, { weekday: "long" });
}

export default function App() {
  const [entries, setEntries] = useSaved("shiftzen", START);
  const { move, quotes, isExample } = entries;
  // Every change starts from the newest entries, so that quick clicks in a row all count.
  const change = (part, update) => setEntries((now) => ({ ...now, [part]: update(now[part]) }));
  const changeMove = (update) => change("move", update);
  const set = (field, value) =>
    changeMove((now) => ({ ...now, [field]: typeof value === "function" ? value(now[field]) : value }));
  const load = useMemo(() => packTruck({ items: move.items }), [move.items]);
  const canvas = useRef(null);
  const film = useFilm(canvas, move, load);
  const board = useRef(null);
  const room = useRef(null);
  useFold(board, room);
  const questions = useRef(null);
  const asked = useStep(questions, QUESTIONS.length);

  return (
    <>
      <canvas id="film" ref={canvas} aria-hidden="true" />
      <header>
        <a href="./" className="name">ShiftZen</a>
        <nav aria-label="Sections">
          <a href="#request">Message</a>
          <a href="#quotes">Quotes</a>
          {film.isOn && (
            <button type="button" onClick={film.toggle}>{film.isMoving ? "Pause" : "Play"}</button>
          )}
        </nav>
      </header>

      <main>
        <section className="pack" id="things">
          {film.isOff && <LoadPlan load={load} />}
          <div className="board" ref={board}>
            <div className="intro">
              <h1>Write your move down once, ask every mover the same</h1>
              <p>
                This is a demo project, not a moving company. The page sends nothing to anyone. What you type
                stays in this browser.
              </p>
              <div className="empty">
                <button type="button" className="button" onClick={() => setEntries(EMPTY)}>Empty all fields</button>
                {isExample && <p>The page starts with an example. Its movers and prices are made up.</p>}
              </div>
            </div>
            <LoadList move={move} load={load} onChange={changeMove} />
          </div>
          <div className="room" ref={room} />
        </section>

        <section className="stop from" id="leave">
          <Place title="From" side="from" move={move} set={set} />
        </section>

        <section className="road">
          <div className="sign">
            <h2>{cityOf(move.to) || "The new home"}</h2>
            <label htmlFor="date">Day of the move</label>
            <DayField id="date" aria-describedby="day" value={move.date} onChange={(date) => set("date", date)} />
            <p id="day">{describeDay(move.date)}</p>
          </div>
        </section>

        <section className="stop to" id="arrive">
          <Place title="To" side="to" move={move} set={set} />
        </section>

        <section className="request" id="request">
          <div className="extra">
            <h2>One message for every mover</h2>
            <p>Send it to as many packers and movers as you like. Their quotes then answer the same question.</p>
            <label htmlFor="notes">Anything the movers should know</label>
            <textarea
              id="notes"
              className="field"
              rows="4"
              maxLength={600}
              placeholder="Fragile or heavy things, narrow stairs, times when trucks may not enter"
              value={move.notes}
              onChange={(event) => set("notes", event.target.value)}
            />
            <label htmlFor="name">Your name (optional)</label>
            <input id="name" className="field" autoComplete="name" maxLength={80} value={move.name} onChange={(event) => set("name", event.target.value)} />
          </div>
          <RequestMessage move={move} />
        </section>

        <section className="quotes" id="quotes">
          <QuoteComparison quotes={quotes} onChange={(update) => change("quotes", update)} />
        </section>

        <section className="questions" id="questions" ref={questions}>
          <div className="list">
            <h2>Ask this before you pay anything</h2>
            <ul>
              {QUESTIONS.map((question, i) => <li key={question} className={i === asked ? "is-asked" : undefined}>{question}</li>)}
            </ul>
          </div>
        </section>
      </main>

      <footer>
        <p>ShiftZen</p>
        <a href="https://github.com/Krrish41/Shiftzen">Code on GitHub</a>
      </footer>
    </>
  );
}
