export const CONFIG = {
  // Viewport (logical, scales to fill screen via Phaser.Scale.FIT)
  VIEWPORT_WIDTH:  1280,
  VIEWPORT_HEIGHT: 720,

  // World — side-scrolling cross-section (surface on top, tunnel below)
  WORLD_WIDTH:  5120,
  WORLD_HEIGHT: 2160,

  // y < SURFACE_HEIGHT = dangerous surface zone
  SURFACE_HEIGHT: 720,

  // Players
  PLAYER_SPEED:  220,   // px/s
  PLAYER_WIDTH:  28,
  PLAYER_HEIGHT: 42,
  P1_COLOR:  0x4fc3f7,  // light blue
  P2_COLOR:  0xf39c12,  // amber

  // Bond mechanic
  BOND_RADIUS_BASE:     320,  // px — decreases each round
  BOND_RADIUS_DECREASE:  40,
  BOND_RADIUS_MIN:      160,

  // Civilians
  ESCORT_RADIUS:         120,  // how close a player must be to pick up a civilian
  CIVILIAN_FOLLOW_SPEED:  90,  // px/s
  CIVILIAN_WIDTH:  20,
  CIVILIAN_HEIGHT: 32,
  CIVILIAN_COLOR:  0xf1c40f,  // yellow

  // Hazards (static red rectangles in the surface zone)
  HAZARD_WIDTH:  90,
  HAZARD_HEIGHT: 60,
  HAZARD_COLOR:  0xe74c3c,

  // Health (shared pool)
  HEALTH_MAX:           100,
  HEALTH_DRAIN_SURFACE:   5,   // hp/s while any player is on the surface
  HEALTH_DRAIN_HAZARD:   12,   // hp/s while touching a hazard (additive)
  HEALTH_REGEN_TUNNEL:    7,   // hp/s while BOTH players are in the tunnel

  // Scoring
  POINTS_PER_CIVILIAN:     100,
  ROUND_COMPLETION_BONUS:  250,
  SPEED_BONUS_MAX:         500,
  SPEED_BONUS_SECONDS:      90,  // complete a round under this time for full bonus

  // Tunnel hub — delivery zone in the underground (where civilians are escorted)
  TUNNEL_HUB_X:      2360,
  TUNNEL_HUB_Y:       820,
  TUNNEL_HUB_WIDTH:   400,
  TUNNEL_HUB_HEIGHT:  140,

  // Camera lerp (smooth follow)
  CAMERA_LERP: 0.1,

  // Escalation per round
  CIVILIANS_BASE:       2,
  CIVILIANS_PER_ROUND:  1,
  HAZARDS_BASE:         2,
  HAZARDS_PER_ROUND:    1,

  // Underground corridor walls: rectangles defined by top-left (x,y), width (w), height (h).
  // Layout: three horizontal barrier rows with gaps, creating a navigable maze below the hub.
  // Hub zone (x=2360–2760, y=820–960) and the 100px entry passage (y=720–820) are kept clear.
  TUNNEL_WALLS: [
    // Row A (y=1080): first barrier below hub, passages on both sides of hub
    { x: 0,    y: 1080, w: 1400, h: 35 },  // left section  — gap at x 1400–2360
    { x: 2900, y: 1080, w: 2220, h: 35 },  // right section — gap at x 2760–2900

    // Row B (y=1400): mid-underground
    { x: 300,  y: 1400, w: 1100, h: 35 },  // gap left
    { x: 1900, y: 1400, w: 1200, h: 35 },  // gap center: x 3100–3700
    { x: 3700, y: 1400, w: 1200, h: 35 },  // gap right

    // Row C (y=1750): lower underground
    { x: 0,    y: 1750, w: 800,  h: 35 },  // gap: x 800–1400
    { x: 1400, y: 1750, w: 1500, h: 35 },  // gap: x 2900–3600
    { x: 3600, y: 1750, w: 1520, h: 35 },
  ] as const,
} as const;
