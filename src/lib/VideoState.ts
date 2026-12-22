import { StateObject } from "./definitions";
import {
  getBackButton,
  getNextButton,
  getPlayPauseButton,
  getVideo,
} from "./getters";

export function isVideoPlaying() {
  const ytShorts = getVideo();
  if (ytShorts === null) return false;

  return ytShorts.currentTime > 0.5 && ytShorts.duration > 1;
}

export function hasVideoEnded() {
  const ytShorts = getVideo();
  if (ytShorts === null) return false;

  return (
    ytShorts.duration > 0 && ytShorts.currentTime >= ytShorts.duration - 0.25
  );
}

export function skipShort() {
  getNextButton()?.click();
}
export function goToNextShort() {
  getNextButton()?.click();
}

export function goToPreviousShort() {
  getBackButton()?.click();
}

export function restartShort(state: StateObject) {
  const ytShorts = getVideo();
  if (ytShorts === null) return false;

  state.endedId = null;
  ytShorts.currentTime = 0;
}

export function togglePlayPause(state: StateObject) {
  const ytShorts = getVideo();
  if (ytShorts === null) return;

  state.endedId = null;

  if (ytShorts.paused && (ytShorts.ended || hasVideoEnded())) {
    ytShorts.currentTime = 0;
    ytShorts.play().catch(() => {});
    return;
  }

  const playPauseButton = getPlayPauseButton();
  if (playPauseButton) {
    playPauseButton.click();
    return;
  }

  if (ytShorts.paused) ytShorts.play().catch(() => {});
  else ytShorts.pause();
}
