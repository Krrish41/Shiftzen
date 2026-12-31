import MoveForm from "./components/MoveForm.jsx";
import QuoteComparison from "./components/QuoteComparison.jsx";
import RequestMessage from "./components/RequestMessage.jsx";
import { EMPTY_QUOTES, EXAMPLE_QUOTES } from "./quotes.js";
import { EMPTY_MOVE, exampleMove } from "./request.js";
import { useSaved } from "./useSaved.js";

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

export default function App() {
  const [entries, setEntries] = useSaved("shiftzen", START);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-b border-line py-4">
        <a href="./" className="text-lg font-bold text-text no-underline">
          ShiftZen
        </a>
        <nav aria-label="Sections" className="flex gap-5">
          <a href="#request">Request</a>
          <a href="#quotes">Quotes</a>
          <a href="#questions">Questions</a>
        </nav>
      </header>

      <main>
        <section id="request" className="pt-10 pb-14">
          <h1>Write your move down once, ask every mover the same</h1>
          <p className="mt-3 max-w-2xl text-lg">
            Fill in both places and the list. You get one message to send to as many packers and
            movers as you like, so that their quotes answer the same question.
          </p>
          <p className="mt-3 max-w-2xl">
            This is a demo project, not a moving company. The page sends nothing to anyone. What you
            type stays in this browser.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" className="button" onClick={() => setEntries(EMPTY)}>
              Empty all fields
            </button>
            {entries.isExample && <p>The page starts with an example. Its movers and prices are made up.</p>}
          </div>
          <div className="mt-6 grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
            <MoveForm move={entries.move} onChange={(move) => setEntries({ ...entries, move })} />
            <RequestMessage move={entries.move} />
          </div>
        </section>

        <section id="quotes" className="border-t border-line py-14">
          <QuoteComparison quotes={entries.quotes} onChange={(quotes) => setEntries({ ...entries, quotes })} />
        </section>

        <section id="questions" className="border-t border-line py-14">
          <h2>Ask this before you pay anything</h2>
          <ul className="mt-4 max-w-2xl list-disc space-y-2 pl-5">
            {QUESTIONS.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="flex justify-between gap-4 border-t border-line py-6 text-muted">
        <p>ShiftZen</p>
        <a href="https://github.com/Krrish41/Shiftzen">Code on GitHub</a>
      </footer>
    </div>
  );
}
