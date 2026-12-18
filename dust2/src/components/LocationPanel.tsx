import React from "react";
import { ChevronLeft, ChevronRight, Layers, X } from "lucide-react";
import type { MapLocation } from "../dust2/types";

interface LocationPanelProps {
  location: MapLocation;
  cutawayActive: boolean;
  onToggleCutaway: () => void;
  onClose: () => void;
  onStep: (dir: -1 | 1) => void;
}

export const LocationPanel: React.FC<LocationPanelProps> = ({
  location,
  cutawayActive,
  onToggleCutaway,
  onClose,
  onStep,
}) => {
  const sideBadgeClass =
    location.controlSide === "CT-Favored"
      ? "bg-[#53785a]/30 text-[#a5cfa9] border-[#7aa37f]/45"
      : location.controlSide === "T-Favored"
      ? "bg-[#b98229]/28 text-[#f2ca7d] border-[#e0a642]/45"
      : "bg-[#c86624]/28 text-[#f7b17c] border-[#e27e38]/45";

  const isSite = location.category === "bombsite";

  return (
    <aside
      key={location.id}
      className="hud-panel tactical-corner animate-panel-in rounded-sm w-[calc(100vw-24px)] max-w-[300px] p-3.5 text-[#f3e6cf] pointer-events-auto"
    >
      {/* Top badges & close */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`font-display text-[10px] font-bold tracking-[0.14em] uppercase px-1.5 py-0.5 rounded-[2px] border ${
              isSite
                ? "bg-[#df762d]/90 text-[#fff8ee] border-[#ffc490]/80"
                : "bg-[#3d2e20]/90 text-[#e8d2b0] border-[#dab37c]/30"
            }`}
          >
            {location.badge}
          </span>
          <span
            className={`font-display text-[10px] font-semibold tracking-[0.1em] uppercase px-1.5 py-0.5 rounded-[2px] border ${sideBadgeClass}`}
          >
            {location.controlSide}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 -mr-1 text-[#b89f7d] hover:text-[#fff3e0] hover:bg-[#3f2f21]/70 rounded-sm transition-colors cursor-pointer"
          aria-label="Close location details"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Location Title & Role */}
      <h2 className="font-display text-[22px] font-bold leading-tight tracking-[0.03em] text-[#fff4e2]">
        {location.name}
      </h2>
      <p className="text-[11px] font-medium text-[#e09352] tracking-[0.02em] mb-2">
        {location.tacticalRole}
      </p>

      {/* Summary */}
      <p className="text-[12px] leading-[1.52] text-[#dfd0b8]/92 mb-3">
        {location.summary}
      </p>

      {/* Key Callouts */}
      <div className="mb-3">
        <div className="font-display text-[10px] font-semibold tracking-[0.14em] uppercase text-[#a88e6b] mb-1.5">
          Key Callouts
        </div>
        <div className="flex flex-wrap gap-1">
          {location.keyCallouts.map((c) => (
            <span
              key={c}
              className="text-[10.5px] px-1.5 py-0.5 rounded-[2px] bg-[#2f2318]/90 border border-[#dab37c]/20 text-[#e7d6ba]"
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* Optional Cutaway note for interior roofed areas */}
      {location.needsCutaway && (
        <div className="mb-3 flex items-center justify-between gap-2 px-2 py-1.5 rounded-[2px] bg-[#527654]/20 border border-[#7ea880]/35">
          <span className="text-[10.5px] text-[#b9d9bc]">
            Roof lifted for interior view
          </span>
          <button
            type="button"
            onClick={onToggleCutaway}
            className="inline-flex items-center gap-1 text-[10px] font-display font-semibold uppercase tracking-[0.08em] text-[#e5f5e6] hover:text-white cursor-pointer"
          >
            <Layers className="w-3 h-3" />
            {cutawayActive ? "Pin On" : "Keep Open"}
          </button>
        </div>
      )}

      {/* Footer Prev / Next tour step */}
      <div className="flex items-center justify-between pt-2 border-t border-[#dab37c]/16">
        <button
          type="button"
          onClick={() => onStep(-1)}
          className="inline-flex items-center gap-1 text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#cbb391] hover:text-[#fff2de] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>
        <span className="text-[10px] font-display tracking-[0.14em] uppercase text-[#8f7859]">
          ESC to close
        </span>
        <button
          type="button"
          onClick={() => onStep(1)}
          className="inline-flex items-center gap-1 text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#cbb391] hover:text-[#fff2de] transition-colors cursor-pointer"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
