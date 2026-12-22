import { HOTSPOT_PASSWORD, PRODUCTS, readTag } from "./products.js";
import { joinTag, openAddress, openTag, writeTag } from "./tag.js";

const $ = (id) => document.getElementById(id);
const canWrite = "NDEFReader" in window && window.isSecureContext;
let chosen = Object.keys(PRODUCTS)[0];
let running = null; // the write waiting for a tag

/** The name the Open tag holds: the product, or this Pi when its name is filled in. Null while the name is wrong. */
function openName() {
  const typed = $("one-pi").open ? $("pi").value.trim().toLowerCase().replace(/^http:\/\//, "").replace(/\/$/, "").replace(/\.local$/, "") : "";
  if (!typed) return chosen;
  const tag = readTag(typed);
  return tag?.pi && tag.id === chosen ? tag.pi : null;
}

function refresh() {
  const name = openName();
  $("hotspot").textContent = PRODUCTS[chosen].hotspot;
  $("address").textContent = name ? openAddress(name) : "…";
  $("pi").placeholder = `${chosen}-a1b2`;
  $("pi-hint").textContent = name ? `Four letters or numbers after ${chosen}-. It stays the same when you rename the Pi.`
    : `That isn't a ${PRODUCTS[chosen].label} Pi's own name. It looks like ${chosen}-a1b2.`;
  $("write-join").disabled = !canWrite;
  $("write-open").disabled = !canWrite || !name;
  for (const button of $("products").children) button.setAttribute("aria-pressed", String(button.dataset.id === chosen));
  for (const button of $("products").children) button.textContent = (button.dataset.id === chosen ? "✓ " : "") + PRODUCTS[button.dataset.id].label;
  if (!canWrite) {
    $("cannot").hidden = false;
    $("cannot").replaceChildren(
      Object.assign(document.createElement("h2"), { textContent: "This device can't write tags from here" }),
      Object.assign(document.createElement("p"), { textContent: "Open this page in Chrome on an Android phone. Or use the NFC Tools app:" }),
      Object.assign(document.createElement("p"), { textContent: `Join setup: a Wi-Fi network record, name ${PRODUCTS[chosen].hotspot}, WPA2, password ${HOTSPOT_PASSWORD}.` }),
      Object.assign(document.createElement("p"), { textContent: `Open: a URL record, ${name ? openAddress(name) : "the address below"}` }));
  }
}

function stop() {
  running?.abort();
  running = null;
}

function problem(error) {
  if (error.name === "NotAllowedError") return "Chrome isn't allowed to use NFC here. Tap the icon beside the address, then Permissions, and allow NFC.";
  if (error.name === "NotSupportedError") return "This phone has no NFC, or the tag can't be used.";
  if (error.name === "NotReadableError") return "NFC is off. Turn it on in your phone's settings, then try again.";
  return "That didn't write. Hold the tag still against the back of the phone and try again.";
}

async function write(which, record, replace = false) {
  stop();
  for (const other of ["join", "open"]) if (other !== which) reset(other);
  const mine = (running = new AbortController());
  const [button, result] = [$(`write-${which}`), $(`result-${which}`)];
  const say = (text, kind = "") => { result.hidden = false; result.className = `result ${kind}`; result.textContent = text; };
  button.textContent = "Cancel";
  button.onclick = () => { stop(); reset(which); };
  say(replace ? "Hold the same tag against the back of the phone…" : "Hold the tag against the back of the phone…");
  try {
    const how = await writeTag(record(), { replace, signal: mine.signal });
    if (running !== mine) return;
    reset(which);
    if (how === "in-use") {
      say("This tag already holds something.", "bad");
      button.textContent = "Replace what's on it";
      button.onclick = () => write(which, record, true);
      return;
    }
    say(how === "checked" ? "✓ Written and checked. Stick it on the Pi's case." : "✓ Written. Tap it once to check it.", "ok");
  } catch (error) {
    if (running !== mine) return;
    reset(which);
    if (error.name !== "AbortError") say(problem(error), "bad");
  }
  if (running === mine) running = null;
}

const JOBS = { join: ["Write the Join setup tag", () => joinTag(chosen)], open: ["Write the Open tag", () => openTag(openName() ?? chosen)] };
function reset(which) {
  $(`write-${which}`).textContent = JOBS[which][0];
  $(`write-${which}`).onclick = () => write(which, JOBS[which][1]);
  $(`result-${which}`).hidden = true;
}

function changed() {
  stop();
  reset("join");
  reset("open");
  refresh();
}
for (const id of Object.keys(PRODUCTS)) {
  const button = Object.assign(document.createElement("button"), { type: "button", className: "button" });
  button.dataset.id = id;
  button.onclick = () => { chosen = id; changed(); };
  $("products").append(button);
}
// #inventory-bfca fills in one Pi (a link from its own app can do that later).
const asked = readTag(location.hash);
if (asked) chosen = asked.id;
if (asked?.pi) { $("one-pi").open = true; $("pi").value = asked.pi; }
$("pi").addEventListener("input", changed);
$("one-pi").addEventListener("toggle", changed);
changed();
