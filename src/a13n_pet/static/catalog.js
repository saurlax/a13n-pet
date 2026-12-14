import { appText } from "@a13n/harness-ui";

export const DEFAULT_SPECIES_ID = "a13n-chan";

const WALK_CLIP = { columns: 4, rows: 3, frames: 12, frameMs: 67, plants: [0, 6] };
const WAVE_CLIP = { columns: 4, rows: 2, frames: 8, frameMs: 95, once: true };
const STOP_CLIP = {
  file: "pets/a13n-chan/stop-atlas.png",
  columns: 4,
  rows: 2,
  frames: 4,
  frameMs: 64,
};
const REST_CLIP = { file: "pets/a13n-chan/idle-sleep-atlas.png", columns: 4, rows: 4 };
const IDLE_CLIP = { ...REST_CLIP, frames: 4, durations: [2_450, 75, 95, 110] };
const WORK_CLIP = { file: "pets/a13n-chan/read-write-atlas.png", columns: 4, rows: 4, frames: 8 };
const SEARCH_AIR_CLIP = { file: "pets/a13n-chan/search-air-atlas.png", columns: 4, rows: 4, frames: 8 };
const BITE_CLIP = {
  file: "pets/a13n-chan/bite-atlas.png",
  columns: 4,
  rows: 4,
  frames: 8,
  durations: [65, 80, 115, 85, 80, 90, 90, 120],
  once: true,
};

function createAtlasSpecies(id, label, zh, { width, swapWalkRows = false, frontRest = false }) {
  const file = `pets/${id}/actions-atlas.webp`;
  const atlas = { file, columns: 4, rows: 9 };
  const clip = (cells, timing, once = false) => ({
    ...atlas,
    cells,
    frames: cells.length,
    ...(typeof timing === "number" ? { frameMs: timing } : { durations: timing }),
    once,
  });
  const right = frontRest ? 0 : 2;
  const left = 3;
  const startRight = swapWalkRows ? 8 : 4;
  const startLeft = swapWalkRows ? 4 : 8;
  const walk = (start, extra) => ({
    ...clip([start, extra, start + 1, start + 2, extra + 1, start + 3], 98),
    plants: [0, 3],
  });
  const stop = (stand) => ({ ...clip([stand, stand], 82, true), fromPlant: true });
  // The last row blinks in place over the corresponding right/left resting pose.
  const idle = (stand, blink) => clip([stand, blink], [2_590, 100]);
  const wave = (stand, raised) => clip([stand, raised, raised, raised, stand], [70, 110, 125, 110, 130], true);
  const bite = (stand, open) => clip([stand, open, stand, open, stand], [65, 115, 95, 110, 150], true);

  return {
    id,
    name: { en: label, "zh-CN": zh, zh },
    defaultSize: 108,
    minSize: 72,
    maxSize: 180,
    hitboxRatio: { width, height: 0.92 },
    patrolSpeed: 0.036,
    sprites: { idle: `pets/${id}/idle.png` },
    clips: {
      idleRight: idle(right, 32),
      idleLeft: idle(left, 33),
      walkRight: walk(startRight, 24),
      walkLeft: walk(startLeft, 26),
      stopRight: stop(right),
      stopLeft: stop(left),
      waveRight: wave(right, 16),
      waveLeft: wave(left, 17),
      reading: clip([12, 28, 12], [570, 480, 360]),
      writing: clip([13, 29, 13, 30], [85, 105, 85, 105]),
      searching: clip([14, 31, 14], [410, 320, 300]),
      sleep: clip([15], 3_000),
      airborne: clip([20, 21, 20, 21], 100),
      stomp: clip([0, 18, 19, 0], [75, 170, 115, 145], true),
      biteRight: bite(right, 22),
      biteLeft: bite(left, 23),
    },
    reactions: ["wave", "stomp", "bite"],
  };
}

const BUILTIN_SPECIES = [
  {
    id: "a13n-chan",
    portrait: "pets/a13n-chan/portrait.png",
    name: {
      en: "a13n-chan",
      "zh-CN": "a13n 娘",
      zh: "a13n 娘",
    },
    defaultSize: 108,
    minSize: 72,
    maxSize: 180,
    hitboxRatio: { width: 74 / 108, height: 99 / 108 },
    patrolSpeed: 0.036,
    sprites: {
      idle: "pets/a13n-chan/idle.png",
      walk: "pets/a13n-chan/walk.png",
      panic: "pets/a13n-chan/panic.png",
      activity: "pets/a13n-chan/activity.png",
      reactions: "pets/a13n-chan/reactions.png",
    },
    clips: {
      walkRight: { ...WALK_CLIP, file: "pets/a13n-chan/walk-right-atlas.png" },
      walkLeft: { ...WALK_CLIP, file: "pets/a13n-chan/walk-left-atlas.png" },
      stopRight: STOP_CLIP,
      stopLeft: { ...STOP_CLIP, start: 4 },
      waveRight: { ...WAVE_CLIP, file: "pets/a13n-chan/wave-right-atlas.png" },
      waveLeft: { ...WAVE_CLIP, file: "pets/a13n-chan/wave-left-atlas.png" },
      idleRight: IDLE_CLIP,
      idleLeft: { ...IDLE_CLIP, start: 4 },
      sleep: { ...REST_CLIP, start: 8, frames: 8, frameMs: 360 },
      reading: { ...WORK_CLIP, durations: [300, 175, 250, 95, 220, 200, 195, 270] },
      writing: { ...WORK_CLIP, start: 8, frameMs: 95 },
      searching: { ...SEARCH_AIR_CLIP, frameMs: 145 },
      airborne: { ...SEARCH_AIR_CLIP, start: 8, frameMs: 82 },
      stomp: {
        file: "pets/a13n-chan/stomp-atlas.png",
        columns: 4,
        rows: 2,
        frames: 8,
        durations: [70, 100, 100, 155, 60, 85, 95, 105],
        once: true,
      },
      biteRight: BITE_CLIP,
      biteLeft: { ...BITE_CLIP, start: 8 },
    },
    reactions: ["wave", "stomp", "bite"],
  },
  createAtlasSpecies("deepseek", "DeepSeek", "DeepSeek 娘", { width: 0.74, swapWalkRows: true }),
  createAtlasSpecies("gpt", "GPT", "GPT 龙娘", { width: 0.74 }),
  createAtlasSpecies("claude", "Claude", "Claude 娘", { width: 0.65, frontRest: true }),
  createAtlasSpecies("kimi", "Kimi", "Kimi 娘", { width: 0.68, frontRest: true }),
  createAtlasSpecies("qwen", "Qwen", "千问娘", { width: 0.58, frontRest: true }),
  createAtlasSpecies("gemini", "Gemini", "Gemini 娘", { width: 0.65 }),
  createAtlasSpecies("grok", "Grok", "Grok 娘", { width: 0.67 }),
  createAtlasSpecies("minimax", "MiniMax", "MiniMax 娘", { width: 0.58, frontRest: true }),
  createAtlasSpecies("doubao", "Doubao", "豆包", { width: 0.45 }),
];

const speciesRegistry = new Map(
  BUILTIN_SPECIES.map((pack) => [pack.id, Object.freeze(pack)]),
);

export function listSpecies() {
  return Array.from(speciesRegistry.values());
}

export function getSpecies(id) {
  return speciesRegistry.get(id) ?? speciesRegistry.get(DEFAULT_SPECIES_ID);
}

export function speciesName(pack, language) {
  return appText(pack.name, language);
}
