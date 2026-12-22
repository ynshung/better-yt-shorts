import { handleAutoplay } from "./Autoplay";
import { BooleanDictionary, PolyDictionary, StateObject } from "./definitions";
import { getCurrentId, getShortsPlayer, getVideo } from "./getters";

interface LoopContext {
  state: StateObject;
  settings: PolyDictionary;
  options: PolyDictionary;
  features: BooleanDictionary;
}

let latestContext: LoopContext | null = null;
const handledVideos = new WeakSet<HTMLVideoElement>();
const handledPlayers = new WeakSet<HTMLElement>();

const AUTO_REPLAY_GUARD_MS = 500;

function shouldLoop(ctx: LoopContext): boolean {
  if (!ctx.options?.disableLooping) return true;
  return Boolean(ctx.features?.autoplay && ctx.settings?.autoplay);
}

function applyLoop(video: HTMLVideoElement) {
  if (!latestContext) return;
  const loop = shouldLoop(latestContext);
  if (video.loop !== loop) video.loop = loop;
}

export function refreshVideoLoop() {
  const video = getVideo();
  if (video) applyLoop(video);
}

export function syncVideoLoop(
  state: StateObject,
  settings: PolyDictionary,
  options: PolyDictionary,
  features: BooleanDictionary,
) {
  latestContext = { state, settings, options, features };

  const video = getVideo();
  const currentId = getCurrentId();
  if (video === null || currentId === null) return;

  if (state.currentId !== currentId) {
    state.currentId = currentId;
    state.endedId = null;
    state.endedAt = 0;
    state.skippedId = null;
  }

  applyLoop(video);
}

export function attachLoopHandlers(video: HTMLVideoElement) {
  const player = getShortsPlayer();
  if (player && !handledPlayers.has(player)) {
    handledPlayers.add(player);
    player.addEventListener(
      "pointerdown",
      () => {
        if (latestContext) latestContext.state.endedId = null;
      },
      true,
    );
  }

  if (handledVideos.has(video)) return;
  handledVideos.add(video);

  new MutationObserver(() => applyLoop(video)).observe(video, {
    attributes: true,
    attributeFilter: ["loop"],
  });

  video.addEventListener("ended", () => {
    if (!latestContext) return;
    const { state, settings, features } = latestContext;

    if (features?.autoplay && settings?.autoplay) {
      handleAutoplay(state, settings, features["autoplay"]);
      return;
    }

    if (shouldLoop(latestContext)) return;

    state.endedId = getCurrentId();
    state.endedAt = Date.now();
    if (!video.paused) video.pause();
  });

  video.addEventListener("play", () => {
    if (!latestContext) return;
    const { state } = latestContext;
    const currentId = getCurrentId();

    if (
      !shouldLoop(latestContext) &&
      currentId !== null &&
      state.endedId === currentId &&
      Date.now() - (state.endedAt as number) < AUTO_REPLAY_GUARD_MS
    ) {
      video.pause();
      return;
    }

    state.endedId = null;
  });
}
