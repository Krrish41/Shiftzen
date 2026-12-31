import { COSTS, MOST_QUOTES, compareQuotes, emptyQuote, formatRupees } from "../quotes.js";

function describeResult(result) {
  if (result.isEmpty) return "Enter the amounts from the quote.";
  if (result.wrong.length) return "Correct the marked amounts. Write numbers such as 22,000, and at most 100% GST.";
  if (result.missing.length) {
    return `At least ${formatRupees(result.total)}. Still ask about: ${result.missing.join(", ")}.`;
  }
  return `${formatRupees(result.total)} in total${result.isLowest ? ", the lowest complete quote" : ""}`;
}

export default function QuoteComparison({ quotes, onChange }) {
  const results = compareQuotes(quotes);
  const setField = (id, field, value) =>
    onChange(quotes.map((quote) => (quote.id === id ? { ...quote, [field]: value } : quote)));
  const addQuote = () => onChange([...quotes, emptyQuote(Math.max(...quotes.map((q) => q.id)) + 1)]);

  return (
    <>
      <h2>Compare what the quotes really cost</h2>
      <p className="mt-3 max-w-2xl">
        A low price can leave something out. Enter 0 for what is included, and leave a field empty if
        the mover didn&apos;t name it.
      </p>
      <div className="mt-6 divide-y divide-line border-y border-line">
        {quotes.map((quote, index) => {
          const result = results[index];
          const name = quote.mover.trim() || `Mover ${index + 1}`;
          return (
            <fieldset key={quote.id} className={`px-3 py-5 ${result.isLowest ? "bg-tint" : ""}`}>
              <legend className="sr-only">{name}</legend>
              <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-3 lg:grid-cols-6">
                <label className="block space-y-1">
                  <span className="block text-sm">Mover</span>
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
                  <label key={cost.id} className="block space-y-1">
                    <span className="block text-sm">
                      {cost.label} ({cost.unit})
                    </span>
                    <input
                      className="field text-right"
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
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <output className={result.wrong.length ? "text-error" : "font-medium"}>
                  {describeResult(result)}
                </output>
                <button
                  type="button"
                  className="button max-w-full wrap-anywhere"
                  disabled={quotes.length === 1}
                  onClick={() => onChange(quotes.filter((q) => q.id !== quote.id))}
                >
                  Remove {name}
                </button>
              </div>
            </fieldset>
          );
        })}
      </div>
      <button type="button" className="button mt-5" disabled={quotes.length === MOST_QUOTES} onClick={addQuote}>
        Add a quote
      </button>
    </>
  );
}
