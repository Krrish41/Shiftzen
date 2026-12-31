import { COSTS, MOST_QUOTES, compareQuotes, emptyQuote, formatRupees, readAmount } from "../quotes.js";

function describeResult(result) {
  if (result.isEmpty) return "Enter the amounts from the quote.";
  if (result.wrong.length) return "Correct the marked amounts. Write numbers such as 22,000, and at most 100% GST.";
  if (result.missing.length) {
    return `At least ${formatRupees(result.total)}. Still ask about: ${result.missing.join(", ")}.`;
  }
  return `${formatRupees(result.total)} in total${result.isLowest ? ", the lowest complete quote" : ""}`;
}

// The parts of a price in the colours of the truck. GST is what comes on top of the others.
const COLORS = { transport: "#17130f", packing: "#e2391b", loading: "#0f7a53", insurance: "#fff6e2", gst: "#8a4a1c" };

function Bar({ quote, highest }) {
  const amounts = COSTS.map(({ id }) => ({ id, value: readAmount(quote[id]) || 0 }));
  const net = amounts.filter(({ id }) => id !== "gst").reduce((sum, { value }) => sum + value, 0);
  return (
    <div className="bar" aria-hidden="true">
      {amounts.map(({ id, value }) => (
        <span key={id} style={{ background: COLORS[id], width: `${((id === "gst" ? (net * value) / 100 : value) / highest) * 100}%` }} />
      ))}
    </div>
  );
}

export default function QuoteComparison({ quotes, onChange }) {
  const results = compareQuotes(quotes);
  const highest = Math.max(1, ...results.map((result) => result.total ?? 0));
  const setField = (id, field, value) =>
    onChange((now) => now.map((quote) => (quote.id === id ? { ...quote, [field]: value } : quote)));
  const addQuote = () => onChange((now) =>
    now.length < MOST_QUOTES ? [...now, emptyQuote(Math.max(...now.map((q) => q.id)) + 1)] : now);
  const removeQuote = (id) => onChange((now) => (now.length > 1 ? now.filter((q) => q.id !== id) : now));

  return (
    <>
      <h2>Compare what the quotes really cost</h2>
      <p>
        A low price can leave something out. Enter 0 for what is included, and leave a field empty if
        the mover didn&apos;t name it.
      </p>
      <div>
        {quotes.map((quote, index) => {
          const result = results[index];
          const name = quote.mover.trim() || `Mover ${index + 1}`;
          return (
            <fieldset key={quote.id} className="quote">
              <legend>{name}</legend>
              <div className="costs">
                <label>
                  Mover
                  <input
                    className="field"
                    autoComplete="off"
                    maxLength={60}
                    placeholder={`Mover ${index + 1}`}
                    value={quote.mover}
                    onChange={(event) => setField(quote.id, "mover", event.target.value)}
                  />
                </label>
                {COSTS.map((cost) => (
                  <label key={cost.id}>
                    <i style={{ background: COLORS[cost.id] }} />
                    {cost.label} ({cost.unit})
                    <input
                      className="field"
                      inputMode="decimal"
                      autoComplete="off"
                      maxLength={12}
                      aria-invalid={result.wrong.includes(cost.id)}
                      value={quote[cost.id]}
                      onChange={(event) => setField(quote.id, cost.id, event.target.value)}
                    />
                  </label>
                ))}
              </div>
              {!result.wrong.length && <Bar quote={quote} highest={highest} />}
              <div className="result">
                <output className={result.wrong.length ? "is-wrong" : undefined}>
                  {describeResult(result)}
                </output>
                <button
                  type="button"
                  className="button"
                  disabled={quotes.length === 1}
                  onClick={() => removeQuote(quote.id)}
                >
                  Remove {name}
                </button>
              </div>
            </fieldset>
          );
        })}
      </div>
      <button type="button" className="button" disabled={quotes.length === MOST_QUOTES} onClick={addQuote}>
        Add a quote
      </button>
    </>
  );
}
