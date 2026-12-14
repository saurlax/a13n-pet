const decodedAtlases = new Map();
const IDLE_KEYS = ["idleLeft", "idleRight"];
const POSE_KEYS = {
  idle: IDLE_KEYS,
  waiting: IDLE_KEYS,
  error: IDLE_KEYS,
  wave: ["waveLeft", "waveRight"],
  bite: ["biteLeft", "biteRight"],
  dragging: ["walkLeft", "walkRight", "airborne"],
  falling: ["airborne"],
};

export function preloadAtlas(url) {
  let loading = decodedAtlases.get(url);
  if (!loading) {
    const image = new Image();
    image.src = url;
    loading = image.decode().then(() => image).catch((error) => {
      decodedAtlases.delete(url);
      throw error;
    });
    decodedAtlases.set(url, loading);
  }
  return loading;
}

export function poseClipKeys(pose) {
  return POSE_KEYS[pose] ?? [pose];
}

export function poseClip(clips, pose, direction, airborne) {
  const [left, right] = poseClipKeys(pose);
  if (pose === "dragging" && airborne) return clips.airborne;
  return clips[right && direction > 0 ? right : left];
}

export function clipDuration(clip) {
  return clip.durations?.reduce((total, duration) => total + duration, 0)
    ?? clip.frames * clip.frameMs;
}

export function clipFrame(clip, elapsed, loop = false) {
  const index = Math.floor(elapsed / clip.frameMs);
  return loop ? index % clip.frames : Math.min(index, clip.frames - 1);
}

export function sampleClip(clip, elapsed) {
  const duration = clipDuration(clip);
  if (clip.once && elapsed >= duration) return null;
  const time = elapsed % duration;
  if (!clip.durations) {
    return { index: clipFrame(clip, time), delay: clip.frameMs - (time % clip.frameMs) };
  }

  let boundary = 0;
  for (const [index, frameMs] of clip.durations.entries()) {
    boundary += frameMs;
    if (boundary > time) return { index, delay: boundary - time };
  }
}

export function nextPlantTime(clip, elapsed) {
  const duration = clipDuration(clip);
  const cycleStart = elapsed - (elapsed % duration);
  for (const index of clip.plants) {
    const at = cycleStart + index * clip.frameMs;
    if (at >= elapsed) return at;
  }
  return cycleStart + duration;
}

export function clipBackground(clip, frame) {
  const index = clip.cells?.[frame] ?? (clip.start ?? 0) + frame;
  const col = index % clip.columns;
  const row = Math.floor(index / clip.columns);
  const x = 100 * col / Math.max(1, clip.columns - 1);
  const y = 100 * row / Math.max(1, clip.rows - 1);
  return `url("${clip.url}") ${x}% ${y}% / ${clip.columns * 100}% ${clip.rows * 100}% no-repeat`;
}

export function paintClip(element, clip, frame) {
  element.style.background = clipBackground(clip, frame);
  element.hidden = false;
}
