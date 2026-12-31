import { ITEMS } from "../request.js";

function Place({ title, side, move, set }) {
  const floor = `${side}Floor`;
  const lift = `${side}Lift`;
  return (
    <div className="space-y-3 p-4">
      <label className="block font-bold" htmlFor={side}>
        {title}
      </label>
      <input
        id={side}
        className="field"
        autoComplete="off"
        maxLength={120}
        placeholder="Area and city"
        value={move[side]}
        onChange={(event) => set(side, event.target.value)}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <label className="flex items-center gap-2">
          Floor
          <input
            className="field w-20"
            type="number"
            min="0"
            max="99"
            aria-label={`Floor, ${title.toLowerCase()}`}
            value={move[floor]}
            onChange={(event) => set(floor, event.target.value)}
          />
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input
            className="size-5 accent-action"
            type="checkbox"
            aria-label={`Lift, ${title.toLowerCase()}`}
            checked={move[lift]}
            onChange={(event) => set(lift, event.target.checked)}
          />
          Lift
        </label>
      </div>
    </div>
  );
}

export default function MoveForm({ move, onChange }) {
  const set = (field, value) => onChange({ ...move, [field]: value });
  const setCount = (id, value) => set("items", { ...move.items, [id]: value });

  return (
    <form className="space-y-8" aria-label="Your move" onSubmit={(event) => event.preventDefault()}>
      <div className="border-2 border-text">
        <div className="grid divide-y-2 divide-text sm:grid-cols-2 sm:divide-x-2 sm:divide-y-0">
          <Place title="From" side="from" move={move} set={set} />
          <Place title="To" side="to" move={move} set={set} />
        </div>
        <div className="grid gap-4 border-t-2 border-text p-4 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="block font-bold">Day of the move</span>
            <input
              id="date"
              className="field"
              type="date"
              value={move.date}
              onChange={(event) => set("date", event.target.value)}
            />
          </label>
          <label className="block space-y-2">
            <span className="block font-bold">Your name (optional)</span>
            <input
              className="field"
              autoComplete="name"
              maxLength={80}
              value={move.name}
              onChange={(event) => set("name", event.target.value)}
            />
          </label>
        </div>
      </div>

      <fieldset>
        <legend className="text-lg font-bold">What has to be moved</legend>
        <div className="mt-3 grid gap-x-8 sm:grid-cols-2">
          {ITEMS.map((item) => (
            <label key={item.id} className="flex items-center justify-between gap-4 border-b border-line py-1.5">
              <span className="first-letter:uppercase">{item.many}</span>
              <input
                id={`item-${item.id}`}
                className="field w-20 text-right"
                type="number"
                min="0"
                max="999"
                placeholder="0"
                value={move.items[item.id] ?? ""}
                onChange={(event) => setCount(item.id, event.target.value)}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block space-y-2">
        <span className="block font-bold">Anything the movers should know</span>
        <textarea
          className="field"
          rows="3"
          maxLength={600}
          placeholder="Fragile or heavy things, narrow stairs, times when trucks may not enter"
          value={move.notes}
          onChange={(event) => set("notes", event.target.value)}
        />
      </label>
    </form>
  );
}
