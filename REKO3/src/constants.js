/**
 * REKO3 Exact Original 640x400 logical coordinate system (rendered at 2x = 1280x800).
 * Coordinates measured directly from PACKGRP.R3 #1 (Battle Frame) & frame_battle_hd.png.
 */
export const LOGICAL_W = 640;
export const LOGICAL_H = 400;
export const SCALE = 4; // 2560x1600 4K crisp output (sharp pixel art + native 4K Chinese typography)

export const LAYOUT = {
  // Left battlefield viewport cutout inside frame_battle_hd.png
  MAP_VIEW: { x: 14, y: 30, w: 418, h: 354 },
  // Top-left "功能" button hitbox inside frame_battle_hd.png
  FUNC_BTN: { x: 14, y: 6, w: 66, h: 20 },
  // Top-center recessed navy title bar
  TITLE_BAR: { x: 223, y: 7, w: 178, h: 18 },
  // Right-top recessed navy turn/info box (left of 我軍/敵軍 buttons)
  RIGHT_TOP_BOX: { x: 448, y: 34, w: 78, h: 28 },
  // Original top-right "我軍", "敵軍" and Weather buttons on frame_battle_hd.png
  ALLY_BTN: { x: 528, y: 34, w: 30, h: 28 },
  ENEMY_BTN: { x: 560, y: 34, w: 30, h: 28 },
  WEATHER_BOX: { x: 593, y: 34, w: 30, h: 28 },
  // Right sidebar dark-navy unit stats panel
  RIGHT_PANEL: { x: 447, y: 72, w: 178, h: 199 },
  // Bottom-right permanent live battlefield minimap box inside frame_battle_hd.png
  MINIMAP_BOX: { x: 448, y: 282, w: 176, h: 100 },
  // Dialogue / battle message overlay inside bottom of battlefield viewport
  DIALOGUE_BOX: { x: 20, y: 292, w: 406, h: 86 },
};

export const UI_COLORS = {
  BG_BLACK: '#000000',
  FRAME_OUTER: '#554433',
  FRAME_LIGHT: '#ddcc99',
  FRAME_MID: '#998055',
  FRAME_DARK: '#221810',
  PANEL_BG_DARK: '#0d1a3a',
  TEXT_WHITE: '#f4f4ee',
  TEXT_YELLOW: '#ffee66',
  TEXT_CYAN: '#77ddff',
  TEXT_GREEN: '#77ee77',
  CURSOR_YELLOW: '#ffee44',
};
