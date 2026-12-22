import { HOTSPOT_PASSWORD, PRODUCTS, readTag } from "./products.js";

const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const link = (text, href, primary) => make("a", { className: primary ? "button primary" : "button", href, textContent: text });

function setupSteps({ product }) {
  return make("ol", {},
    make("li", {}, make("b", { textContent: "Plug in the Pi and wait about 2 minutes. " }), "It needs to start first."),
    make("li", {}, make("p", {}, make("b", { textContent: `Join the Wi-Fi called ${product.hotspot}. ` }),
      "Touch the Join setup tag, or use your phone's Wi-Fi settings. Password ", make("code", { textContent: HOTSPOT_PASSWORD }), "."),
      make("p", { className: "muted", textContent: "Not in the list yet? Give it another minute. If your phone says there's no internet, stay connected: that's normal." })),
    make("li", {}, make("p", {}, make("b", { textContent: "Touch the Open tag again, " }), "or use this button."),
      link("Open the setup page", `http://${product.setup}/`),
      make("p", { className: "muted", textContent: "If that doesn't open, your phone may be using mobile data. Turn mobile data off for a moment and try again." })));
}

function pagesFor(tag) {
  if (!tag) {
    return [make("h1", { textContent: "Which one would you like to open?" }),
      make("div", { className: "stack" }, ...Object.entries(PRODUCTS).map(([id, p]) => link(p.label, `#${id}`)))];
  }
  const { product, pi, home } = tag;
  const open = make("section", { className: "card" },
    make("h2", { textContent: pi ? "On your home Wi-Fi" : "Already set up?" }),
    link(product.open, home, Boolean(pi)),
    make("p", { className: "muted", textContent: pi ? `Opens this Pi (${pi}). Your phone must be on your home Wi-Fi: right after setup it may still be on another one.`
      : `Opens ${home.slice(0, -1)} on your home Wi-Fi. If you chose another name, open that one instead.` }));
  if (pi) {
    return [make("h1", { textContent: product.label }), open,
      make("details", { className: "card" }, make("summary", { textContent: "It doesn't open, or I changed my Wi-Fi" }),
        make("p", { textContent: `Check that the Pi is plugged in and your phone is on your home Wi-Fi. If the Pi can't find your Wi-Fi, it starts its own, called ${product.hotspot}:` }),
        setupSteps(tag))];
  }
  return [make("h1", { textContent: `Set up ${product.label}` }),
    make("section", { className: "card" }, make("h2", { textContent: "New Pi?" }), setupSteps(tag)), open];
}

// One Pi's own tag goes straight there (owner, 2026-12-22: "When can we finalize this to take us to the correct page").
// Away from home the browser shows its own error and this page is gone, and a page can't see that coming: the same tag
// touched again within AGAIN_SECONDS shows the help instead. A product's tag names no Pi, so it keeps its page.
const AGAIN_SECONDS = 20;
function goesStraight({ pi }) {
  if (!pi) return false;
  const key = `opened-${pi}`;
  try {
    const since = Date.now() - Number(localStorage.getItem(key));
    if (since >= 0 && since < AGAIN_SECONDS * 1000) {
      localStorage.removeItem(key); // the next touch goes straight again
      return false;
    }
    localStorage.setItem(key, String(Date.now()));
    return true;
  } catch {
    return false; // nothing can be kept here: the button, so a phone away from home still finds the help
  }
}

function show() {
  const tag = readTag(location.hash);
  const straight = tag !== null && goesStraight(tag);
  document.getElementById("page").replaceChildren(...(straight
    ? [make("h1", { textContent: `Opening ${tag.product.label}…` }),
      make("section", { className: "card" }, make("p", { textContent: "Nothing opens? Touch the tag again for help." }),
        link(tag.product.open, tag.home, true))]
    : pagesFor(tag)));
  window.scrollTo(0, 0);
  if (straight) location.replace(tag.home);
}
window.addEventListener("hashchange", show);
show();
