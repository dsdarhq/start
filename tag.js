// What goes on the two setup tags, and how they are written (Web NFC: Chrome on Android, over https).
import { HOTSPOT_PASSWORD, PRODUCTS, readTag, START } from "./products.js";

export const WIFI_TYPE = "application/vnd.wfa.wsc";

/** The Wi-Fi record Android joins from (Wi-Fi Simple Configuration): name, WPA2, password. */
export function wifiRecord(ssid, password) {
  const text = new TextEncoder();
  const field = (id, bytes) => [id >> 8, id & 255, bytes.length >> 8, bytes.length & 255, ...bytes];
  const credential = [
    ...field(0x1026, [1]), // network index
    ...field(0x1045, text.encode(ssid)),
    ...field(0x1003, [0x00, 0x20]), // WPA2 with a password
    ...field(0x100f, [0x00, 0x08]), // AES
    ...field(0x1027, text.encode(password)),
    ...field(0x1020, [255, 255, 255, 255, 255, 255]), // any device
  ];
  return new Uint8Array(field(0x100e, credential));
}

export const joinTag = (id) => ({ recordType: "mime", mediaType: WIFI_TYPE, data: wifiRecord(PRODUCTS[id].hotspot, HOTSPOT_PASSWORD) });
/** One Pi's tag holds that Pi's own address: no page in between (owner, 2026-12-22). A product's tag names no Pi: this site's page. */
export const openAddress = (name) => { const tag = readTag(name); return tag?.pi ? tag.home : `${START}#${name}`; };
export const openTag = (name) => ({ recordType: "url", data: openAddress(name) });

const bytesOf = (data) => (typeof data === "string" ? new TextEncoder().encode(data)
  : data instanceof Uint8Array ? data : new Uint8Array(data.buffer, data.byteOffset, data.byteLength));

/** Does a tag that was read back hold this record? */
export function holds(message, record) {
  const first = message.records[0];
  if (!first?.data || first.recordType !== record.recordType || (record.mediaType && first.mediaType !== record.mediaType)) return false;
  const [a, b] = [bytesOf(first.data), bytesOf(record.data)];
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

let holding = false;
/** From the first write on, something here always reads: the moment nothing does, a phone still held against the new sticker
 *  opens it, over this page and its "Written" (seen 2026-12-25). */
function holdOn() {
  if (holding) return;
  holding = true;
  keepReading(() => {}).catch(() => { holding = false; });
}

/** Writes one tag, then reads it back. Returns "checked", "written" (not read back) or "in-use" (it already holds something). */
export async function writeTag(record, { replace, signal }) {
  const Reader = window.NDEFReader;
  try {
    await new Reader().write({ records: [record] }, { overwrite: replace, signal });
  } catch (error) {
    // The same error means "no permission" and "the tag isn't empty": the permission tells them apart.
    const allowed = error.name === "NotAllowedError" && !replace
      && (await nfcAllowed());
    if (allowed) { holdOn(); return "in-use"; }
    throw error;
  }
  holdOn();
  // Reading on for a moment also keeps the phone from acting on the new tag while it is still being held.
  const stop = new AbortController();
  signal.addEventListener("abort", () => stop.abort());
  return new Promise((resolve) => {
    const end = (how) => { clearTimeout(timer); stop.abort(); resolve(how); };
    const timer = setTimeout(() => end("written"), 4000);
    const reader = new Reader();
    reader.onreading = (event) => end(holds(event.message, record) ? "checked" : "written");
    reader.scan({ signal: stop.signal }).catch(() => end("written"));
  });
}

/** The address or text a tag holds, short enough to show. Null for anything else. */
export function textOf(message) {
  const first = message.records[0];
  return first?.data && first.recordType === "url" ? new TextDecoder().decode(bytesOf(first.data)).slice(0, 80) : null;
}

/** May this page use NFC without asking? */
export const nfcAllowed = async () => (await navigator.permissions.query({ name: "nfc" }).catch(() => null))?.state === "granted";

/** Read every tag that is touched while the page is open, so the phone itself doesn't open what they hold. */
export function keepReading(onRead) {
  const reader = new window.NDEFReader();
  reader.onreading = (event) => onRead(event.message);
  return reader.scan();
}

/** Why writing failed, in plain words. */
export function problem(error) {
  if (error.name === "NotAllowedError") return "Chrome isn't allowed to use NFC here. Tap the icon beside the address, then Permissions, and allow NFC.";
  if (error.name === "NotSupportedError") return "This phone has no NFC, or the tag can't be used.";
  if (error.name === "NotReadableError") return "NFC is off. Turn it on in your phone's settings, then try again.";
  return "That didn't write. Hold the tag still against the back of the phone and try again.";
}
