import { tryToggleFullscreen } from "./HandleFullscreen";
import {
  goToNextShort,
  goToPreviousShort,
  restartShort,
  togglePlayPause,
} from "./VideoState";
import { VOLUME_INCREMENT_AMOUNT } from "./declarations";
import {
  BooleanDictionary,
  StateObject,
  PolyDictionary,
  StringDictionary,
} from "./definitions";
import { getCaptionsButton, getVideo } from "./getters";
import { getVolume, setVolume } from "./Volume";

const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

function isEditableElement(element: Element | null): boolean {
  if (!element) return false;
  if (
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  )
    return true;
  if (element instanceof HTMLInputElement)
    return !NON_TEXT_INPUT_TYPES.has((element.type || "text").toLowerCase());

  return element instanceof HTMLElement && element.isContentEditable;
}

export function handleKeyEvent(
  e: KeyboardEvent,
  features: BooleanDictionary,
  keybinds: StringDictionary,
  settings: PolyDictionary,
  options: PolyDictionary,
  state: StateObject,
) {
  if (window.location.toString().indexOf("youtube.com/shorts/") < 0) return;

  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (isEditableElement(document.activeElement)) return; // Avoids using keys while the user interacts with any text input, like search and comment.

  if (features !== null && !features["keybinds"]) return;
  if (!keybinds) return;

  const ytShorts = getVideo();
  if (!ytShorts) return;

  const key = e.code;
  const keyAlt = e.key.toLowerCase(); // for legacy keybinds

  let command;
  for (const [cmd, keybind] of Object.entries(keybinds as object))
    if (key === keybind || keyAlt === keybind) command = cmd;

  if (!command) return;

  switch (command) {
    case "togglePlayPause":
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) togglePlayPause(state);
      break;

    case "seekBackward":
      state.endedId = null;
      ytShorts.currentTime -= options.seekAmount as number;
      break;

    case "seekForward":
      state.endedId = null;
      ytShorts.currentTime += options.seekAmount as number;
      break;

    case "decreaseSpeed":
      if (ytShorts.playbackRate > 0.25) ytShorts.playbackRate -= 0.25;
      break;

    case "resetSpeed":
      ytShorts.playbackRate = 1;
      break;

    case "increaseSpeed":
      if (ytShorts.playbackRate < 16) ytShorts.playbackRate += 0.25;
      break;

    case "increaseVolume": {
      const current = getVolume() ?? ytShorts.volume * 100;
      setVolume(current + VOLUME_INCREMENT_AMOUNT * 100);
      break;
    }

    case "decreaseVolume": {
      const current = getVolume() ?? ytShorts.volume * 100;
      setVolume(current - VOLUME_INCREMENT_AMOUNT * 100);
      break;
    }

    case "toggleCaptions": {
      getCaptionsButton()?.click();
      break;
    }

    case "toggleFullScreen": {
      tryToggleFullscreen();
      break;
    }

    case "previousFrame":
      if (ytShorts.paused) {
        state.endedId = null;
        ytShorts.currentTime -= 0.04;
      }
      break;

    case "nextFrame":
      if (ytShorts.paused) {
        state.endedId = null;
        ytShorts.currentTime += 0.04;
      }
      break;

    case "nextShort":
      goToNextShort();
      break;

    case "previousShort":
      goToPreviousShort();
      break;

    case "restartShort":
      restartShort(state);
      break;
  }

  state.playbackRate = ytShorts.playbackRate;
}
