import React, { useEffect, useRef, useState } from "react";
import { DUST2_LOCATIONS } from "../dust2/locations";
import type { CameraTelemetry } from "../dust2/types";

interface MinimapProps {
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  registerTelemetryListener: (fn: ((t: CameraTelemetry) => void) | null) => void;
  cutawayActive: boolean;
}

const u = (x: number) => ((x + 48) / 96) * 100;
const v = (z: number) => ((z + 48) / 96) * 100;

function rectProps(x0: number, x1: number, z0: number, z1: number) {
  return {
    x: u(x0),
    y: v(z0),
    width: u(x1) - u(x0),
    height: v(z1) - v(z0),
  };
}

export const Minimap: React.FC<MinimapProps> = ({
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  registerTelemetryListener,
  cutawayActive,
}) => {
  const coneRef = useRef<SVGGElement | null>(null);
  const targetRef = useRef<SVGGElement | null>(null);
  const [localHoverName, setLocalHoverName] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    registerTelemetryListener((t) => {
      if (targetRef.current) {
        const tx = Math.min(96, Math.max(4, u(t.targetX)));
        const tz = Math.min(96, Math.max(4, v(t.targetZ)));
        targetRef.current.setAttribute("transform", `translate(${tx.toFixed(2)}, ${tz.toFixed(2)})`);
      }
      if (coneRef.current) {
        // Clamp camera indicator near the outer frame so cone stays visible even zoomed far out
        const cx = Math.min(95, Math.max(5, u(t.x)));
        const cz = Math.min(95, Math.max(5, v(t.z)));
        const deg = (t.yaw * 180) / Math.PI;
        coneRef.current.setAttribute(
          "transform",
          `translate(${cx.toFixed(2)}, ${cz.toFixed(2)}) rotate(${deg.toFixed(1)})`
        );
      }
    });
    return () => registerTelemetryListener(null);
  }, [registerTelemetryListener]);

  const activeName =
    localHoverName ??
    DUST2_LOCATIONS.find((l) => l.id === hoveredId)?.shortName ??
    DUST2_LOCATIONS.find((l) => l.id === selectedId)?.shortName ??
    "DE_DUST2";

  return (
    <div className="hud-panel tactical-corner rounded-sm overflow-hidden transition-all duration-200 w-[132px] sm:w-[176px]">
      {/* Header strip */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between px-2.5 py-1.5 text-[10px] tracking-[0.14em] uppercase font-display font-semibold text-[#d6be9b] border-b border-[#dab37c]/20 hover:bg-[#3a2b1e]/45 transition-colors cursor-pointer"
        title={collapsed ? "Expand Radar" : "Collapse Radar"}
      >
        <span className="flex items-center gap-1.5 truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-[#7aa37c] shrink-0" />
          <span className="truncate">{activeName}</span>
        </span>
        <span className="text-[#a88e6b] text-[9px] ml-1">{collapsed ? "+" : "—"}</span>
      </button>

      {!collapsed && (
        <div className="relative aspect-square w-full bg-[#17110c]">
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full block"
            role="img"
            aria-label="Dust2 tactical minimap"
          >
            <defs>
              <pattern
                id="tunnelHatch"
                width="3"
                height="3"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="3" height="3" fill={cutawayActive ? "#6d5840" : "#3b2f23"} />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="3"
                  stroke="#9c7e58"
                  strokeWidth="0.9"
                  strokeOpacity={cutawayActive ? "0.45" : "0.28"}
                />
              </pattern>
              <radialGradient id="coneGrad" cx="50%" cy="100%" r="100%">
                <stop offset="0%" stopColor="#8ec091" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#8ec091" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Subtle tactical grid */}
            <g stroke="#dab37c" strokeOpacity="0.06" strokeWidth="0.4">
              {[25, 50, 75].map((p) => (
                <React.Fragment key={p}>
                  <line x1={p} y1={0} x2={p} y2={100} />
                  <line x1={0} y1={p} x2={100} y2={p} />
                </React.Fragment>
              ))}
            </g>

            {/* Outer map perimeter shadow */}
            <rect
              {...rectProps(-44, 44.5, -43, 43.5)}
              fill="#241b13"
              stroke="#5c4732"
              strokeWidth="0.6"
            />

            {/* PLAYABLE LANES (exact Dust2 geometry from buildMap.ts!) */}
            <g fill="#7c6244">
              {/* T Spawn & Outside Tunnels & Outside Long */}
              <rect {...rectProps(-38, 6, 34, 42)} />
              <rect {...rectProps(-38, -18, 20, 34)} />
              <rect {...rectProps(6, 29.5, 32, 40)} />
              {/* Suicide & T-East & Top Mid */}
              <rect {...rectProps(-6.5, -1.5, 22, 34)} />
              <rect {...rectProps(4, 11, 20, 32)} />
              <rect {...rectProps(-12, 8, 12, 22)} />
              {/* Mid */}
              <rect {...rectProps(-10, 2, -14, 12)} />
              {/* CT Mid & CT Spawn */}
              <rect {...rectProps(-19, 10, -35, -14)} />
              <rect {...rectProps(10, 35, -25, -16)} fill="#5f4b34" />
              {/* A Long, Long Corner & Pit */}
              <rect {...rectProps(30, 43, -20, 26)} />
              <rect {...rectProps(29, 43, 16, 26)} />
              <rect {...rectProps(29, 43, 26, 39)} fill="#664f36" />
              {/* A Ramp & A Site */}
              <rect {...rectProps(35, 43, -34, -18)} />
              <rect {...rectProps(16, 43, -41, -34)} fill="#8f724f" />
              <rect {...rectProps(16, 35, -34, -25)} fill="#8f724f" />
              {/* B Site & Back Plat */}
              <rect {...rectProps(-42, -19, -41, -14)} fill="#8f724f" />
              <rect {...rectProps(-42, -37, -41, -22)} fill="#a4845d" />
            </g>

            {/* COVERED TUNNELS & LONG DOORS HOUSE (hatched / brightened in cutaway) */}
            <g fill="url(#tunnelHatch)" stroke="#b39268" strokeWidth="0.45" strokeOpacity="0.55">
              {/* Upper Tunnels */}
              <rect {...rectProps(-38, -26, -14, 20)} />
              {/* Tunnel Stairs */}
              <rect {...rectProps(-26, -18, 4, 11)} />
              {/* Lower Tunnels */}
              <rect {...rectProps(-18, -10, -10, 11)} />
              {/* Long Doors House */}
              <rect {...rectProps(20, 29, 20, 32)} />
            </g>

            {/* CATWALK & A SHORT OVERPASS (drawn above CT Spawn!) */}
            <g fill="#a6865e" stroke="#d8bc93" strokeWidth="0.35" strokeOpacity="0.6">
              <rect {...rectProps(2, 8, -16, 12)} />
              <rect {...rectProps(8, 16, -16, -10)} />
              <rect {...rectProps(10, 16, -32, -16)} />
            </g>

            {/* Solid divider wall separating Outside Long from Pit (must enter via Long Doors!) */}
            <line
              x1={u(29.15)}
              y1={v(32)}
              x2={u(29.15)}
              y2={v(40.2)}
              stroke="#241b13"
              strokeWidth="1.8"
            />

            {/* Iconic Double Door accent bars */}
            <g stroke="#e08038" strokeWidth="1.2" strokeLinecap="round">
              {/* Mid Doors */}
              <line x1={u(-7.8)} y1={v(-14)} x2={u(-1.2)} y2={v(-14)} strokeDasharray="2.2 1.1" />
              {/* B Doors */}
              <line x1={u(-19)} y1={v(-22.6)} x2={u(-19)} y2={v(-17.4)} strokeDasharray="2 1" />
              {/* B Window opening */}
              <line x1={u(-19)} y1={v(-31.2)} x2={u(-19)} y2={v(-27.8)} stroke="#f2c48d" strokeWidth="1.0" />
              {/* A Long Doors */}
              <line x1={u(29)} y1={v(22.2)} x2={u(29)} y2={v(28.2)} strokeDasharray="2 1" />
            </g>

            {/* Subtle Bombsite highlight rectangles */}
            <rect
              {...rectProps(22.5, 31.8, -36.8, -28.8)}
              fill="#df762d"
              fillOpacity="0.28"
              stroke="#ef8a3c"
              strokeWidth="0.6"
            />
            <rect
              {...rectProps(-36.2, -27.5, -34.2, -26.5)}
              fill="#df762d"
              fillOpacity="0.28"
              stroke="#ef8a3c"
              strokeWidth="0.6"
            />

            {/* Live camera focus target reticle */}
            <g ref={targetRef} pointerEvents="none" opacity="0.65">
              <circle r="1.4" fill="none" stroke="#94c897" strokeWidth="0.55" />
            </g>

            {/* Live camera direction cone */}
            <g ref={coneRef} pointerEvents="none">
              <path d="M 0 0 L -9 -18 A 20 20 0 0 1 9 -18 Z" fill="url(#coneGrad)" />
              <circle r="1.9" fill="#7cb37f" stroke="#18120c" strokeWidth="0.6" />
            </g>

            {/* Clickable Location Pins */}
            {DUST2_LOCATIONS.map((loc) => {
              const cx = u(loc.position[0]);
              const cy = v(loc.position[2]);
              const isSite = loc.category === "bombsite";
              const isSelected = loc.id === selectedId;
              const isHovered = loc.id === hoveredId;

              if (isSite) {
                const letter = loc.id === "a-site" ? "A" : "B";
                return (
                  <g
                    key={loc.id}
                    className="cursor-pointer"
                    onClick={() => onSelect(loc.id)}
                    onMouseEnter={() => {
                      setLocalHoverName(loc.name);
                      onHover(loc.id);
                    }}
                    onMouseLeave={() => {
                      setLocalHoverName(null);
                      onHover(null);
                    }}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected || isHovered ? 6.2 : 5.0}
                      fill={isSelected ? "#e87828" : "#c75d1a"}
                      stroke={isSelected || isHovered ? "#fff2dc" : "#ffbe88"}
                      strokeWidth={isSelected ? "1.0" : "0.65"}
                    />
                    <text
                      x={cx}
                      y={cy + 2.3}
                      textAnchor="middle"
                      fontSize="6.8"
                      fontWeight="700"
                      fill="#fff8ee"
                      className="font-display select-none pointer-events-none"
                    >
                      {letter}
                    </text>
                  </g>
                );
              }

              const dotColor =
                loc.id === "ct-spawn"
                  ? "#73a688"
                  : loc.id === "t-spawn"
                  ? "#e0a53c"
                  : loc.category === "tunnel"
                  ? "#d69454"
                  : "#efe0c4";

              return (
                <g
                  key={loc.id}
                  className="cursor-pointer"
                  onClick={() => onSelect(loc.id)}
                  onMouseEnter={() => {
                    setLocalHoverName(loc.name);
                    onHover(loc.id);
                  }}
                  onMouseLeave={() => {
                    setLocalHoverName(null);
                    onHover(null);
                  }}
                >
                  {/* Generous invisible hit circle */}
                  <circle cx={cx} cy={cy} r="5.2" fill="transparent" />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 3.2 : isHovered ? 2.8 : 2.1}
                    fill={isSelected || isHovered ? "#ef8434" : dotColor}
                    stroke="#1a130c"
                    strokeWidth="0.7"
                  />
                </g>
              );
            })}

            {/* Subtle compass N marker */}
            <text
              x="93"
              y="9"
              textAnchor="middle"
              fontSize="5.4"
              fontWeight="700"
              fill="#bfa582"
              fillOpacity="0.65"
              className="font-display pointer-events-none"
            >
              N
            </text>
          </svg>
        </div>
      )}
    </div>
  );
};
