export const NODE_TYPES = {
  TRIGGER: "trigger",
  ACTION: "action",
} as const;

export const NODE_FAMILIES = {
  TRIGGER: "Trigger Nodes",
  ACTION: "Action Nodes",
} as const;

export const NODE_STATES = {
  ACTIVE: "active",
  DEFAULT: "Default",
} as const;

export const NODE_IDS = {
  TRIGGER: "trigger-node",
} as const;

export const NODE_DIMENSIONS = {
  WIDTH: 240,
  HEIGHT: 70,
} as const;

// Loop Edge properties
export const EDGE_PROPERTIES = {
  ARROW_SIZE: 10,
  STROKE_WIDTH: 2,
  MIN_VERTICAL_OFFSET: 50,
  MIN_HORIZONTAL_OFFSET: 100,
  DEFAULT_VERTICAL_OFFSET: 120,
  DEFAULT_HORIZONTAL_OFFSET: 500,
  HANDLER_HORIZONTAL_OFFSET: 300,
  HANDLER_VERTICAL_OFFSET: 23,
  END_HANDLER_HORIZONTAL_OFFSET: 200,
} as const;

// Marker properties
export const MARKER_PROPERTIES = {
  WIDTH: 20,
  HEIGHT: 20,
} as const;

// Loop Handle suffixes
export const HANDLE_SUFFIXES = {
  LOOP_END: "-loop-end-handle",
  LOOP_START: "-loop-start-handle",
  LOOP_TOP: "-loop-top",
  LOOP_BOTTOM: "-loop-bottom",
} as const;

// Chart types
export const CHART_TYPES = {
  BAR: "bar",
  LINE: "line",
  PIE: "pie",
  STACKED_BAR: "stacked_bar",
} as const;

// Re-export ROLES from shared auth package
export { ROLES } from "@workspace/shared-lib/auth";
