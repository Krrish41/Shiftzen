import { onlyDigits } from "../onlyDigits.js";
import { cleanFloor, floorOf } from "../request.js";

export default function Place({ title, side, move, set }) {
  const floor = `${side}Floor`;
  const lift = `${side}Lift`;
  const count = floorOf(move[floor]);
  const climb = (step) => set(floor, (now) => String(floorOf(floorOf(now) + step)));
  const name = title.toLowerCase();
  return (
    <div className="place">
      <label className="title" htmlFor={side}>{title}</label>
      <input
        id={side}
        className="field"
        autoComplete="off"
        maxLength={120}
        placeholder="Area and city"
        value={move[side]}
        onChange={(event) => set(side, event.target.value)}
      />
      <div className="floor">
        <label htmlFor={floor}>Floor</label>
        <button type="button" aria-label={`One floor down, ${name}`} disabled={count === 0} onClick={() => climb(-1)}>−</button>
        <input
          id={floor}
          type="number"
          min="0"
          max="99"
          aria-label={`Floor, ${name}`}
          value={move[floor]}
          onBeforeInput={onlyDigits}
          onChange={(event) => set(floor, cleanFloor(event.target.value))}
        />
        <button type="button" aria-label={`One floor up, ${name}`} disabled={count >= 99} onClick={() => climb(1)}>+</button>
        <label className="lift">
          <input type="checkbox" aria-label={`Lift, ${name}`} checked={move[lift]} onChange={(event) => set(lift, event.target.checked)} />
          Lift
        </label>
      </div>
    </div>
  );
}
