// The products a setup tag can be for. The names are each product's own (contract/names.md); check.mjs compares
// Inventory's with the setup program. A new product is one more entry here.
export const HOTSPOT_PASSWORD = "17634843"; // public by design: it only opens the setup page (ADR 0007)
export const START = "http://start.dsdar.com/"; // http on purpose: on its hotspot the Pi answers for it, without https

export const PRODUCTS = {
  inventory: { label: "Home Inventory", open: "Open my inventory", hotspot: "Inventory-Setup", setup: "inventory.setup", home: "inventory" },
  management: { label: "Home Management", open: "Open Home Management", hotspot: "Management-Setup", setup: "management.setup", home: "management" },
};

/** A storage place's address, from what the app puts after the # ("myyard.local/l/12"). Only a home name and a place number. */
export function placeAddress(hash) {
  const found = /^#([a-z](?:[a-z0-9-]{0,28}[a-z0-9])?)\.local\/l\/([1-9][0-9]{0,9})$/.exec(String(hash));
  return found ? `http://${found[1]}.local/l/${found[2]}?t=1` : null;
}

/** What a tag's address says after the #: a product ("inventory"), or one Pi ("inventory-bfca"). Null for anything else. */
export function readTag(hash) {
  const found = /^#?([a-z]{1,20})(?:-([0-9a-f]{4}))?$/.exec(String(hash).toLowerCase());
  if (!found || !Object.hasOwn(PRODUCTS, found[1])) return null;
  const product = PRODUCTS[found[1]];
  const pi = found[2] ? `${found[1]}-${found[2]}` : null;
  return { id: found[1], product, pi, home: `http://${pi ?? product.home}.local/` };
}
