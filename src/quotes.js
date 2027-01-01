export const COSTS = [
  { id: "transport", label: "Transport", unit: "₹" },
  { id: "packing", label: "Packing", unit: "₹" },
  { id: "loading", label: "Loading and unloading", unit: "₹" },
  { id: "insurance", label: "Insurance", unit: "₹" },
  { id: "gst", label: "GST", unit: "%" },
];

export const MOST_QUOTES = 6;

export function emptyQuote(id) {
  return { id, mover: "", transport: "", packing: "", loading: "", insurance: "", gst: "" };
}

export const EMPTY_QUOTES = [emptyQuote(1), emptyQuote(2)];

// Made-up amounts for the first visit: the lower price for transport ends up as the higher total.
export const EXAMPLE_QUOTES = [
  { id: 1, mover: "Mover A", transport: "22,000", packing: "3,500", loading: "2,000", insurance: "660", gst: "18" },
  { id: 2, mover: "Mover B", transport: "28,000", packing: "0", loading: "0", insurance: "0", gst: "5" },
];

// "22,000" is 22000 and an empty field is null. Anything else that is no amount is NaN.
export function readAmount(text) {
  const plain = text.replaceAll(",", "").trim();
  if (plain === "") return null;
  return /^\d+(\.\d{1,2})?$/.test(plain) ? Number(plain) : NaN;
}

export function formatRupees(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// What each part of a price costs in rupees, with a line about it.
export function partsOf(quote) {
  const costs = COSTS.map((cost) => ({ ...cost, value: readAmount(quote[cost.id]) || 0, isNamed: quote[cost.id].trim() !== "" }));
  const net = costs.filter(({ unit }) => unit === "₹").reduce((sum, { value }) => sum + value, 0);
  const amountOf = ({ unit, value }) => (unit === "%" ? (net * value) / 100 : value);
  const total = costs.reduce((sum, cost) => sum + amountOf(cost), 0);
  return costs.map((cost) => {
    const { id, label, unit, value, isNamed } = cost;
    const amount = amountOf(cost);
    const name = unit === "%" && value ? `${label} ${value}%` : label;
    const price = amount ? `${formatRupees(amount)}, ${Math.round((amount / total) * 100)}% of the total` : "included";
    return { id, amount, text: `${name}: ${isNamed ? price : "not named"}` };
  });
}

// A cost that a mover did not name is not free, so only complete quotes can be the lowest.
export function compareQuotes(quotes) {
  const sums = quotes.map((quote) => {
    const amounts = COSTS.map((cost) => ({ ...cost, value: readAmount(quote[cost.id]) }));
    const wrong = amounts.filter((a) => Number.isNaN(a.value) || (a.unit === "%" && a.value > 100));
    const missing = amounts.filter((a) => a.value === null);
    const net = amounts.filter((a) => a.unit === "₹").reduce((sum, a) => sum + (a.value || 0), 0);
    const gst = amounts.find((a) => a.unit === "%").value || 0;
    return {
      id: quote.id,
      isEmpty: missing.length === COSTS.length,
      wrong: wrong.map((a) => a.id),
      missing: missing.map((a) => a.label),
      total: wrong.length ? null : Math.round(net * (1 + gst / 100)),
    };
  });
  const complete = sums.filter((s) => s.total !== null && s.missing.length === 0);
  const lowest = complete.length > 1 ? Math.min(...complete.map((s) => s.total)) : null;
  return sums.map((s) => ({ ...s, isLowest: complete.includes(s) && s.total === lowest }));
}
