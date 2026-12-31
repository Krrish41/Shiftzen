import { TRUCK } from "../packing.js";
import { ITEMS, countOf } from "../request.js";

function describeLoad({ placed, trucks, used }) {
  if (!placed.length) return "The truck is empty";
  if (trucks === null) return "Too many things to count the trucks";
  if (trucks > 1) return `More than one truck: ${trucks} of ${TRUCK.longest} m`;
  return `${used.toFixed(1)} m of the truck`;
}

export default function LoadList({ move, load, onChange }) {
  const setCount = (id, value) => onChange({ ...move, items: { ...move.items, [id]: String(value) } });

  return (
    <form className="things" aria-label="What has to be moved" onSubmit={(event) => event.preventDefault()}>
      {ITEMS.map(({ id, one, many }) => {
        const count = countOf(move, id);
        return (
          <div className="thing" key={id}>
            <label htmlFor={`item-${id}`}>{many}</label>
            <button type="button" aria-label={`Remove one ${one}`} disabled={count === 0} onClick={() => setCount(id, count - 1)}>
              −
            </button>
            <input
              id={`item-${id}`}
              type="number"
              min="0"
              max="999"
              placeholder="0"
              value={move.items[id] ?? ""}
              onChange={(event) => setCount(id, event.target.value)}
            />
            <button type="button" aria-label={`Add one ${one}`} disabled={count >= 999} onClick={() => setCount(id, count + 1)}>
              +
            </button>
          </div>
        );
      })}
      <output id="volume">
        <strong>{load.volume.toFixed(1)} m³</strong>
        <span>{describeLoad(load)}</span>
      </output>
    </form>
  );
}
