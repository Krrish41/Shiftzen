import { onlyDigits } from "../onlyDigits.js";
import { TRUCK } from "../packing.js";
import { ITEMS, cleanCount, countOf } from "../request.js";

function describeLoad({ placed, trucks, used }) {
  if (!placed.length) return "The truck is empty";
  if (trucks === null) return "Too many things to count the trucks";
  if (trucks > 1) return `${trucks} trucks of ${TRUCK.longest} m each`;
  return `${used.toFixed(1)} m of the truck`;
}

export default function LoadList({ move, load, onChange }) {
  const setCount = (id, value) => onChange((now) => ({ ...now, items: { ...now.items, [id]: String(value) } }));
  const addTo = (id, step) => onChange((now) => {
    const count = Math.min(999, Math.max(0, countOf(now, id) + step));
    return { ...now, items: { ...now.items, [id]: String(count) } };
  });

  return (
    <form className="things" aria-label="What has to be moved" onSubmit={(event) => event.preventDefault()}>
      {ITEMS.map(({ id, one, many }) => {
        const count = countOf(move, id);
        return (
          <div className="thing" key={id}>
            <label htmlFor={`item-${id}`}>{many}</label>
            <button type="button" aria-label={`Remove one ${one}`} disabled={count === 0} onClick={() => addTo(id, -1)}>
              −
            </button>
            <input
              id={`item-${id}`}
              type="number"
              min="0"
              max="999"
              placeholder="0"
              value={move.items[id] ?? ""}
              onBeforeInput={onlyDigits}
              onChange={(event) => setCount(id, cleanCount(event.target.value))}
            />
            <button type="button" aria-label={`Add one ${one}`} disabled={count >= 999} onClick={() => addTo(id, 1)}>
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
