// A beep and a buzz: the phone's screen is hard to see while it is held against a sticker (owner, 2026-12-25: "the app needs
// to give a beep or something that the tag was written"). A browser plays sound only after a tap on the page: call wake() in it.
let audio = null;

export function wake() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch { audio = null; }
}

function tones(list) {
  if (!audio || audio.state !== "running") return;
  let at = audio.currentTime + 0.02;
  for (const [pitch, seconds] of list) {
    const [sound, volume] = [audio.createOscillator(), audio.createGain()];
    sound.frequency.value = pitch;
    volume.gain.setValueAtTime(0.3, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    sound.connect(volume).connect(audio.destination);
    sound.start(at);
    sound.stop(at + seconds);
    at += seconds;
  }
}

/** Written: two rising beeps and a short buzz. */
export function good() { tones([[880, 0.12], [1320, 0.25]]); navigator.vibrate?.(120); }
/** Not written: one low tone and two buzzes. */
export function bad() { tones([[220, 0.4]]); navigator.vibrate?.([80, 80, 80]); }
