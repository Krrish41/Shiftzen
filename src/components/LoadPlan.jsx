import { TRUCK } from "../packing.js";

const COLORS = {
  car: "#1f56c9", wardrobe: "#a8622d", fridge: "#e4eef0", mattress: "#f6efe2", sofa: "#e2391b", bed: "#0f8f97", bike: "#e2391b",
  table: "#a8622d", desk: "#1f56c9", washer: "#eef2f4", tv: "#1d1a18", ac: "#f7f8f8", chair: "#ffc21a", carton: "#d3a066",
};

// The loaded truck from the side, for computers that cannot draw the 3D picture.
export default function LoadPlan({ load }) {
  const { length, placed } = load;
  const top = 0.35;
  const floor = top + TRUCK.height;
  // Things at the far wall are drawn first.
  const boxes = [...placed].sort((a, b) => a.z - b.z);
  return (
    <svg className="plan" viewBox={`${-length - 0.4} 0 ${length + 2.8} 3.6`} role="img" aria-label="The truck from the side with everything in its place">
      <rect x={-length - 0.08} y={top - 0.1} width={length + 0.16} height={TRUCK.height + 0.2} fill="#ffd98a" stroke="#e2391b" strokeWidth="0.08" />
      {boxes.map((box) => (
        <rect
          key={box.key}
          x={-(box.x + box.length)}
          y={floor - box.y - box.height}
          width={box.length}
          height={box.height}
          rx="0.04"
          fill={COLORS[box.id]}
          stroke="#1d1a18"
          strokeWidth="0.025"
        />
      ))}
      <rect x={-length - 0.1} y={floor + 0.1} width={length + 2.2} height="0.22" fill="#1d1a18" />
      <path d={`M0.18 ${floor + 0.2} V0.7 Q0.18 0.5 0.4 0.5 H1.6 L2.05 1.5 V${floor + 0.2} Z`} fill="#e2391b" />
      <path d="M0.75 0.78 H1.48 L1.78 1.5 H0.75 Z" fill="#24394a" />
      <rect x="0.18" y="1.72" width="1.87" height="0.14" fill="#ffc21a" />
      {[1.1, -length + 0.6, ...(length > 4 ? [-length + 1.6] : [])].map((x) => (
        <g key={x}>
          <circle cx={x} cy={floor + 0.55} r="0.46" fill="#23211f" />
          <circle cx={x} cy={floor + 0.55} r="0.24" fill="#ffc21a" />
        </g>
      ))}
    </svg>
  );
}
