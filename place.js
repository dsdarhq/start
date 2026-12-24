// Writes the tag for one storage place or item. The app opens it with its page after the # (place.html#myyard.local/l/12): the
// app's own page is http, where a browser can't write tags. The part after # is never sent to this site.
import { inChrome, placeAddress } from "./products.js";
import { problem, writeTag } from "./tag.js";

const $ = (id) => document.getElementById(id);
const address = placeAddress(location.hash);
const back = address?.replace("?t=1", "?tagged=1"); // the inventory records the tag as this opens
let running = null;

const say = (text, kind = "") => { $("result").hidden = false; $("result").className = `result ${kind}`; $("result").textContent = text; };

function ready(label = "Write the tag", replace = false) {
  $("write").textContent = label;
  $("write").onclick = () => write(replace);
}

async function write(replace) {
  const mine = (running = new AbortController());
  $("write").textContent = "Cancel";
  $("write").onclick = () => { mine.abort(); ready(); $("result").hidden = true; };
  say(replace ? "Hold the same tag against the back of the phone…" : "Hold the tag against the back of the phone…");
  try {
    const how = await writeTag({ recordType: "url", data: address }, { replace, signal: mine.signal });
    if (running !== mine || mine.signal.aborted) return;
    if (how === "in-use") {
      ready("Replace what's on it", true);
      say("This tag already holds something.", "bad");
      return;
    }
    ready("Write another one");
    say(`✓ Written${how === "checked" ? " and checked" : ""}. Taking you back to your inventory…`, "ok");
    $("back").hidden = false;
    $("back").href = back;
    setTimeout(() => { if (running === mine) location.href = back; }, 1500);
  } catch (error) {
    if (running !== mine || mine.signal.aborted) return;
    ready();
    say(problem(error), "bad");
  }
}

window.addEventListener("hashchange", () => location.reload());
if (!address) {
  $("intro").textContent = "Open this page from your inventory: a storage location or an item, NFC tag, Add a tag.";
} else {
  $("address").textContent = address;
  if ("NDEFReader" in window && window.isSecureContext) {
    $("write").hidden = false;
    ready();
  } else {
    const android = /android/i.test(navigator.userAgent);
    say(android ? "This browser can't write tags. Chrome can." : "This device can't write tags. Open your inventory in Chrome on an Android phone.", "bad");
    if (android) {
      $("chrome").hidden = false;
      $("chrome").href = inChrome(location.href);
    }
  }
}
