import * as THREE from "three";

export type LocationCategory =
  | "bombsite"
  | "spawn"
  | "lane"
  | "chokepoint"
  | "tunnel";

export type ControlSide = "T-Favored" | "CT-Favored" | "Contested";

export interface ZoneBounds {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

export interface MapLocation {
  id: string;
  name: string;
  shortName: string;
  badge: string;
  category: LocationCategory;
  controlSide: ControlSide;
  tacticalRole: string;
  summary: string;
  keyCallouts: string[];
  position: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  bounds: ZoneBounds;
  highlightPads?: Array<{ x: number; y: number; z: number; w: number; d: number }>;
  needsCutaway?: boolean;
}

export interface CameraTelemetry {
  x: number;
  z: number;
  yaw: number; // radians, 0 = looking North (-Z)
  targetX: number;
  targetZ: number;
  distance: number;
}

export interface AnimatedCloth {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  width: number;
  height: number;
  phase: number;
  axis: "x" | "y";
  amplitude: number;
}

export interface CutawayEntry {
  object: THREE.Object3D;
  baseY: number;
  liftHeight: number;
  materials: THREE.Material[];
}

export interface EngineCallbacks {
  onHoverChange: (locationId: string | null) => void;
  onSelectChange: (locationId: string | null) => void;
  onTelemetry: (telemetry: CameraTelemetry) => void;
  onCutawayAutoChange?: (active: boolean) => void;
}
