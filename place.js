// Writes the tag for one storage place. The app opens it with the place after the # (place.html#myyard.local/l/12): the
// app's own page is http, where a browser can't write tags. The part after # is never sent to this site.
import { placeAddress } from "./products.js";
import { problem, writeTag } from "./tag.js";

const $ = (id) => document.getElementById(id);
const address = placeAddress(location.hash);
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
    say(`✓ Written${how === "checked" ? " and checked" : ""}. Go back to your inventory and tap “I wrote it”.`, "ok");
  } catch (error) {
    if (running !== mine || mine.signal.aborted) return;
    ready();
    say(problem(error), "bad");
  }
}

window.addEventListener("hashchange", () => location.reload());
if (!address) {
  $("intro").textContent = "Open this page from your inventory: a storage location, NFC tags, Add a tag.";
} else {
  $("address").textContent = address;
  if ("NDEFReader" in window && window.isSecureContext) {
    $("write").hidden = false;
    ready();
  } else {
    say("This device can't write tags. Open your inventory in Chrome on an Android phone.", "bad");
  }
}
