// Writes the tag for one place or item, for every DSDAR app (contract/names.md). The app opens it with its page after the # (place.html#myyard.local/l/12): the
// app's own page is http, where a browser can't write tags. The part after # is never sent to this site.
//
// While this page is open it keeps reading tags. Otherwise a touch between two steps is the phone's own, and it opens what
// the sticker holds (owner, 2026-12-25: "i am using the app to try and write it, and it simply just opens the location").
import { inChrome, placeAddress } from "./products.js";
import { bad, good, wake } from "./signal.js";
import { holds, keepReading, nfcAllowed, problem, textOf, writeTag } from "./tag.js";

const $ = (id) => document.getElementById(id);
const address = placeAddress(location.hash);
const record = { recordType: "url", data: address };
const back = address?.replace("?t=1", "?tagged=1"); // the app records the tag as this opens
let running = null; // the write waiting for a sticker
let asking = false; // the sticker holds something: replace it?
let done = false;
let reading = false;

const say = (text, kind = "") => { $("result").hidden = false; $("result").className = `result ${kind}`; $("result").textContent = text; };

function ready(label = "Write the tag", replace = false) {
  $("write").textContent = label;
  $("write").onclick = () => { wake(); void write(replace); };
}

function finished(text) {
  running = null;
  asking = false;
  done = true;
  good();
  $("check").hidden = false;
  ready("Write another one");
  say(`✓ ${text} Lift the phone off it. Taking you back to the app…`, "ok");
  $("back").hidden = false;
  $("back").href = back;
  setTimeout(() => { if (done) location.href = back; }, 2500);
}

/** A sticker was touched while nothing was being written. */
function touched(message) {
  if (running || done) return;
  if (holds(message, record)) { finished("This sticker already opens this page: nothing to write."); return; }
  if (!asking) { say("Not written yet. Tap Write the tag first, then hold the sticker there again.", "bad"); return; }
  const held = textOf(message);
  // The same number under another name can be another Pi's or another app's tag: always ask.
  say(held ? `This sticker now opens ${held}. Replace it?` : "This sticker holds something else. Replace it?", "bad");
}

async function guard() {
  if (reading) return;
  reading = true;
  try { await keepReading(touched); } catch { reading = false; }
}

async function write(replace) {
  const mine = (running = new AbortController());
  asking = done = false;
  $("check").hidden = true;
  $("write").textContent = "Cancel";
  $("write").onclick = () => { mine.abort(); running = null; ready(); $("result").hidden = true; };
  say(replace ? "Now hold the same sticker against the back of the phone…" : "Ready. Hold the sticker against the back of the phone…");
  try {
    const how = await writeTag(record, { replace, signal: mine.signal });
    if (running !== mine || mine.signal.aborted) return;
    if (how !== "in-use") { finished(`Written${how === "checked" ? " and checked" : ""}.`); return; }
    running = null;
    asking = true;
    bad();
    ready("Replace what's on it", true);
    say("This sticker already holds something. Touch it again to see what, or replace it.", "bad");
  } catch (error) {
    if (running !== mine || mine.signal.aborted) return;
    running = null;
    ready();
    bad();
    say(problem(error), "bad");
  } finally {
    if (await nfcAllowed()) void guard();
  }
}

window.addEventListener("hashchange", () => location.reload());
if (!address) {
  $("intro").textContent = "Open this page from the app: choose what the tag is for there, then add an NFC tag.";
} else {
  $("address").textContent = address;
  if ("NDEFReader" in window && window.isSecureContext) {
    $("write").hidden = false;
    ready();
    say("Tap Write the tag first. Then hold the sticker to the back of the phone. It beeps when it's written.");
    // Allowed before: a sticker that is touched too early doesn't open what it holds.
    if (await nfcAllowed()) void guard();
  } else {
    const android = /android/i.test(navigator.userAgent);
    say(android ? "This browser can't write tags. Chrome can." : "This device can't write tags. Open the app in Chrome on an Android phone.", "bad");
    if (android) {
      $("chrome").hidden = false;
      $("chrome").href = inChrome(location.href);
    }
  }
}
