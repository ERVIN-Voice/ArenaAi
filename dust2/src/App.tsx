import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Compass, Eye, EyeOff, Layers, RotateCcw } from "lucide-react";
import { Dust2Engine } from "./dust2/Dust2Engine";
import { DUST2_LOCATIONS, LOCATION_BY_ID } from "./dust2/locations";
import type { CameraTelemetry } from "./dust2/types";
import { Minimap } from "./components/Minimap";
import { LocationPanel } from "./components/LocationPanel";

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Dust2Engine | null>(null);
  const labelNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const telemetryListenerRef = useRef<((t: CameraTelemetry) => void) | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [manualCutaway, setManualCutaway] = useState(false);
  const [markersVisible, setMarkersVisible] = useState(true);

  const registerTelemetryListener = useCallback(
    (fn: ((t: CameraTelemetry) => void) | null) => {
      telemetryListenerRef.current = fn;
    },
    []
  );

  // Mount Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new Dust2Engine(container, {
      onHoverChange: (id) => setHoveredId(id),
      onSelectChange: (id) => setSelectedId(id),
      onTelemetry: (t) => {
        telemetryListenerRef.current?.(t);
      },
    });
    engineRef.current = engine;

    // Bind any label elements already mounted
    for (const [id, el] of labelNodesRef.current.entries()) {
      engine.registerLabelElement(id, el);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const setLabelRef = useCallback((id: string) => {
    return (el: HTMLDivElement | null) => {
      if (el) {
        labelNodesRef.current.set(id, el);
      } else {
        labelNodesRef.current.delete(id);
      }
      engineRef.current?.registerLabelElement(id, el);
    };
  }, []);

  const handleSelectLocation = useCallback((id: string) => {
    engineRef.current?.selectLocation(id, true);
  }, []);

  const handleHoverExternal = useCallback((id: string | null) => {
    setHoveredId(id);
    engineRef.current?.setExternalHover(id);
  }, []);

  const handleClosePanel = useCallback(() => {
    engineRef.current?.selectLocation(null, false);
  }, []);

  const handleResetCamera = useCallback(() => {
    engineRef.current?.resetCamera(true);
  }, []);

  const handleToggleCutaway = useCallback(() => {
    setManualCutaway((prev) => {
      const next = !prev;
      engineRef.current?.setManualCutaway(next);
      return next;
    });
  }, []);

  const handleToggleMarkers = useCallback(() => {
    setMarkersVisible((prev) => {
      const next = !prev;
      engineRef.current?.setMarkersVisible(next);
      return next;
    });
  }, []);

  const handleStepLocation = useCallback((dir: -1 | 1) => {
    setSelectedId((curr) => {
      const idx = curr ? DUST2_LOCATIONS.findIndex((l) => l.id === curr) : -1;
      const nextIdx =
        idx === -1
          ? 0
          : (idx + dir + DUST2_LOCATIONS.length) % DUST2_LOCATIONS.length;
      const nextId = DUST2_LOCATIONS[nextIdx].id;
      engineRef.current?.selectLocation(nextId, true);
      return nextId;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "escape") {
        handleClosePanel();
      } else if (key === "r") {
        handleResetCamera();
      } else if (key === "c") {
        handleToggleCutaway();
      } else if (key === "1") {
        handleSelectLocation("a-site");
      } else if (key === "2") {
        handleSelectLocation("b-site");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClosePanel, handleResetCamera, handleToggleCutaway, handleSelectLocation]);

  const selectedLocation = useMemo(
    () => (selectedId ? LOCATION_BY_ID[selectedId] ?? null : null),
    [selectedId]
  );

  const effectiveCutaway = manualCutaway || Boolean(selectedLocation?.needsCutaway);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1b140e]">
      {/* Full-viewport interactive Three.js 3D canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle warm vignette around extreme viewport corners for crisp HUD contrast */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 58%, rgba(18, 12, 7, 0.34) 100%)",
        }}
      />

      {/* Projected 3D-to-2D Zoom-Aware Location Labels (DOM-updated at 60 FPS) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {DUST2_LOCATIONS.map((loc) => {
          const isSite = loc.category === "bombsite";
          const isActive = loc.id === selectedId || loc.id === hoveredId;
          const letter = loc.id === "a-site" ? "A" : loc.id === "b-site" ? "B" : null;
          return (
            <div
              key={loc.id}
              ref={setLabelRef(loc.id)}
              className="map-label"
              style={{ opacity: 0 }}
            >
              <div
                className={`flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-display text-[11px] font-bold tracking-[0.09em] uppercase shadow-lg ${
                  isActive
                    ? "bg-[#df762d]/95 border-[#ffd3a6] text-[#fffaf2]"
                    : isSite
                    ? "bg-[#1d150e]/88 border-[#e58134]/80 text-[#ffecd4]"
                    : "bg-[#1b140e]/80 border-[#dab37c]/35 text-[#efe0c6]"
                }`}
              >
                {letter && (
                  <span
                    className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[1px] text-[10px] leading-none font-bold ${
                      isActive
                        ? "bg-[#fff4e4] text-[#b44e12]"
                        : "bg-[#df762d] text-[#fff8ee]"
                    }`}
                  >
                    {letter}
                  </span>
                )}
                <span>{loc.shortName}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* TOP BAR + INFO PANEL: Keeps title & controls crisp on top across all screen sizes */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex flex-col items-start gap-2.5">
        <div className="w-full flex flex-wrap items-start justify-between gap-2">
          {/* Title Badge */}
          <div className="hud-panel tactical-corner pointer-events-auto rounded-sm px-2.5 py-1.5 sm:px-3 sm:py-2 flex items-center gap-2 sm:gap-2.5">
            <div className="w-2.5 h-2.5 rotate-45 bg-[#df762d] border border-[#ffd0a1]/80 shadow-[0_0_10px_rgba(223,118,45,0.65)] shrink-0" />
            <div className="leading-none">
              <h1 className="font-display text-[14px] sm:text-[17px] font-bold tracking-[0.13em] text-[#fff5e4] uppercase whitespace-nowrap">
                DUST2 <span className="text-[#df762d] mx-0.5">—</span> LOW POLY WORLD
              </h1>
              <p className="mt-0.5 sm:mt-1 text-[9px] sm:text-[9.5px] font-medium tracking-[0.16em] text-[#bfa582] uppercase whitespace-nowrap">
                Counter-Strike 2 • Interactive 3D Map
              </p>
            </div>
          </div>

          {/* Quick A/B Bombsite Buttons + Cutaway + Markers + Reset Camera */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {/* A / B Bombsite selection */}
          <div className="flex items-center gap-1 mr-0.5">
            <button
              type="button"
              onClick={() => handleSelectLocation("a-site")}
              className={`hud-btn rounded-sm h-8 sm:h-9 px-2 sm:px-3 font-display text-[13px] font-bold tracking-[0.08em] uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                selectedId === "a-site" ? "hud-btn-active" : ""
              }`}
              title="Focus Bombsite A (Key: 1)"
            >
              <span
                className={`w-4 h-4 rounded-[2px] text-[11px] flex items-center justify-center leading-none border ${
                  selectedId === "a-site"
                    ? "bg-[#fff6e8] text-[#b44d12] border-transparent"
                    : "bg-[#df762d]/25 border-[#e88a42]/70 text-[#ffb77a]"
                }`}
              >
                A
              </span>
              <span className="hidden sm:inline">Site</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectLocation("b-site")}
              className={`hud-btn rounded-sm h-8 sm:h-9 px-2 sm:px-3 font-display text-[13px] font-bold tracking-[0.08em] uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                selectedId === "b-site" ? "hud-btn-active" : ""
              }`}
              title="Focus Bombsite B (Key: 2)"
            >
              <span
                className={`w-4 h-4 rounded-[2px] text-[11px] flex items-center justify-center leading-none border ${
                  selectedId === "b-site"
                    ? "bg-[#fff6e8] text-[#b44d12] border-transparent"
                    : "bg-[#df762d]/25 border-[#e88a42]/70 text-[#ffb77a]"
                }`}
              >
                B
              </span>
              <span className="hidden sm:inline">Site</span>
            </button>
          </div>

          {/* Roof Cutaway toggle (reveals Upper/Lower Tunnels & Long Doors interiors) */}
          <button
            type="button"
            onClick={handleToggleCutaway}
            className={`hud-btn rounded-sm h-8 sm:h-9 px-2 sm:px-2.5 font-display text-[12px] font-semibold tracking-[0.09em] uppercase inline-flex items-center gap-1.5 cursor-pointer ${
              effectiveCutaway ? "hud-btn-green" : ""
            }`}
            title="Toggle Tunnel Roof Cutaway (Key: C)"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Tunnels</span>
          </button>

          {/* Toggle 3D Markers & Labels */}
          <button
            type="button"
            onClick={handleToggleMarkers}
            className="hud-btn rounded-sm h-8 w-8 sm:h-9 sm:w-9 inline-flex items-center justify-center cursor-pointer"
            title={markersVisible ? "Hide Map Markers" : "Show Map Markers"}
            aria-label={markersVisible ? "Hide Map Markers" : "Show Map Markers"}
          >
            {markersVisible ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-[#9d8565]" />
            )}
          </button>

          {/* Reset Camera */}
          <button
            type="button"
            onClick={handleResetCamera}
            className="hud-btn rounded-sm h-8 sm:h-9 px-2 sm:px-2.5 font-display text-[12px] font-semibold tracking-[0.09em] uppercase inline-flex items-center gap-1.5 cursor-pointer"
            title="Reset Camera to Overview (Key: R)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          </div>
        </div>

        {selectedLocation && (
          <LocationPanel
            location={selectedLocation}
            cutawayActive={manualCutaway}
            onToggleCutaway={handleToggleCutaway}
            onClose={handleClosePanel}
            onStep={handleStepLocation}
          />
        )}
      </div>

      {/* BOTTOM-RIGHT (above bottom nav on narrow mobile): Tactical Minimap */}
      <div className="absolute bottom-[78px] right-3 md:bottom-4 md:right-4 z-20">
        <Minimap
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelect={handleSelectLocation}
          onHover={handleHoverExternal}
          registerTelemetryListener={registerTelemetryListener}
          cutawayActive={effectiveCutaway}
        />
      </div>

      {/* BOTTOM LOCATION NAVIGATION BAR + CONTROL HINT */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 md:bottom-4 md:left-4 md:right-[204px] z-20 flex flex-col items-center gap-1.5">
        <nav
          aria-label="Dust2 location navigation"
          className="hud-panel pointer-events-auto rounded-sm max-w-full px-1.5 py-1 flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={handleResetCamera}
            className={`shrink-0 rounded-[2px] px-2 py-1 font-display text-[11px] font-semibold tracking-[0.08em] uppercase inline-flex items-center gap-1 transition-colors cursor-pointer ${
              selectedId === null
                ? "bg-[#527654]/85 text-[#f4fbf4] border border-[#96c498]/60"
                : "text-[#cbb391] hover:text-[#fff3e0] hover:bg-[#3a2a1d]/80 border border-transparent"
            }`}
          >
            <Compass className="w-3 h-3" />
            <span>Overview</span>
          </button>

          <span className="w-px h-4 bg-[#dab37c]/20 shrink-0 mx-0.5" />

          {DUST2_LOCATIONS.map((loc) => {
            const isSelected = loc.id === selectedId;
            const isHovered = loc.id === hoveredId;
            const dotClass =
              loc.category === "bombsite"
                ? "bg-[#df762d]"
                : loc.id === "ct-spawn"
                ? "bg-[#6f9f82]"
                : loc.id === "t-spawn"
                ? "bg-[#dfa23a]"
                : loc.category === "tunnel"
                ? "bg-[#c88848]"
                : "bg-[#d5be9c]/70";

            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleSelectLocation(loc.id)}
                onMouseEnter={() => handleHoverExternal(loc.id)}
                onMouseLeave={() => handleHoverExternal(null)}
                className={`shrink-0 rounded-[2px] px-2 py-1 font-display text-[11px] font-semibold tracking-[0.07em] uppercase inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  isSelected
                    ? "bg-[#df762d]/92 text-[#fff9f0] border-[#ffc692]/75"
                    : isHovered
                    ? "bg-[#433122]/90 text-[#fff3e0] border-[#df762d]/55"
                    : "text-[#dfd0b8] hover:text-[#fff4e2] hover:bg-[#38291c]/80 border-transparent"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isSelected ? "bg-[#fff6e8]" : dotClass
                  }`}
                />
                <span>{loc.shortName}</span>
              </button>
            );
          })}
        </nav>

        {/* Subtle Control Hint */}
        <div
          className="text-[10.5px] sm:text-[11px] font-medium tracking-[0.04em] text-[#f5e7cf]/90 px-2.5 py-0.5 rounded-full bg-[#19120c]/55 backdrop-blur-xs border border-[#dab37c]/14"
          style={{ textShadow: "0 1px 2px rgba(0,0,0,0.65)" }}
        >
          Drag to rotate • Scroll to zoom • Right-click to pan
        </div>
      </div>
    </div>
  );
}

export default App;
