export const ITEMS = [
  { id: "bed", one: "bed", many: "beds" },
  { id: "mattress", one: "mattress", many: "mattresses" },
  { id: "wardrobe", one: "wardrobe", many: "wardrobes" },
  { id: "sofa", one: "sofa", many: "sofas" },
  { id: "table", one: "dining table", many: "dining tables" },
  { id: "chair", one: "chair", many: "chairs" },
  { id: "desk", one: "desk", many: "desks" },
  { id: "fridge", one: "fridge", many: "fridges" },
  { id: "washer", one: "washing machine", many: "washing machines" },
  { id: "tv", one: "TV", many: "TVs" },
  { id: "ac", one: "air conditioner", many: "air conditioners" },
  { id: "carton", one: "carton", many: "cartons" },
  { id: "bike", one: "motorbike or scooter", many: "motorbikes or scooters" },
  { id: "car", one: "car", many: "cars" },
];

export const EMPTY_MOVE = {
  name: "",
  from: "",
  fromFloor: "0",
  fromLift: false,
  to: "",
  toFloor: "0",
  toLift: false,
  date: "",
  items: {},
  notes: "",
};

// The first visit starts with this move, 30 days from now.
export function exampleMove() {
  const day = new Date();
  day.setDate(day.getDate() + 30);
  return {
    ...EMPTY_MOVE,
    from: "Indiranagar, Bangalore",
    fromFloor: "3",
    to: "Kothrud, Pune",
    toFloor: "2",
    toLift: true,
    date: asField(day),
    items: { bed: "2", wardrobe: "1", fridge: "1", carton: "14" },
  };
}

// Whole numbers from 0 up to the most that a field takes. "-5" counts as 0 and "1.5" as 1.
const MOST = { things: 999, floor: 99 };
const readWhole = (text, most) => Math.min(most, Math.max(0, Math.trunc(Number(text)) || 0));
export const countOf = (move, id) => readWhole(move.items[id], MOST.things);
export const floorOf = (text) => readWhole(text, MOST.floor);

// What a field shows is what counts. An empty field stays empty.
export const cleanCount = (text) => (text === "" ? "" : String(readWhole(text, MOST.things)));
export const cleanFloor = (text) => (text === "" ? "" : String(floorOf(text)));

// Swedish writes a date as 2027-01-30, which is what a date field needs.
const asField = (day) => day.toLocaleDateString("sv-SE");
export const today = () => asField(new Date());
export const isPast = (date) => date !== "" && date < today();

function describePlace(place, floor, lift) {
  const level = floorOf(floor) === 0 ? "ground floor" : `floor ${floorOf(floor)}, ${lift ? "with a lift" : "no lift"}`;
  return `${place.trim() || "..."} (${level})`;
}

// "Kothrud, Pune" is in Pune.
export const cityOf = (place) => place.split(",").at(-1).trim();

export function describeDate(date, extra) {
  if (!date) return "...";
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...extra,
  });
}

export function listItems(move) {
  return ITEMS.filter((item) => countOf(move, item.id) > 0).map((item) => {
    const count = countOf(move, item.id);
    return `${count} ${count === 1 ? item.one : item.many}`;
  });
}

// The first thing that still has to be filled in, or null.
export function findGap(move) {
  if (!move.from.trim()) return { field: "from", message: "Enter where the move starts." };
  if (!move.to.trim()) return { field: "to", message: "Enter where the move goes." };
  if (!move.date) return { field: "date", message: "Choose the day of the move." };
  if (isPast(move.date)) return { field: "date", message: "The day of the move is over. Choose a later one." };
  if (listItems(move).length === 0 && !move.notes.trim()) {
    return { field: "item-bed", message: "Enter how many of at least one thing you want to move." };
  }
  return null;
}

export function writeRequest(move) {
  const items = listItems(move);
  const lines = [
    "Hello, please send me a quote for this move.",
    "",
    `From: ${describePlace(move.from, move.fromFloor, move.fromLift)}`,
    `To: ${describePlace(move.to, move.toFloor, move.toLift)}`,
    `Date: ${describeDate(isPast(move.date) ? "" : move.date)}`,
    "",
  ];
  if (items.length) lines.push("To move:", ...items.map((item) => `- ${item}`), "");
  if (move.notes.trim()) lines.push(`Please note: ${move.notes.trim()}`, "");
  lines.push(
    "Please give the price of each of these, or write that it is included: transport, packing, loading and unloading, insurance, GST.",
    "Please also tell me what could still be added to the price on the day.",
  );
  if (move.name.trim()) lines.push("", move.name.trim());
  return lines.join("\n");
}
