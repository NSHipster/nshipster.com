import { afterEach, describe, expect, it } from "vite-plus/test";
import { setUpScrollableRegions } from "../../src/scripts/scrollable-regions.ts";

let observer: ResizeObserver | undefined;

/** Waits for the ResizeObserver callbacks that follow a layout change. */
const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

function listing(text: string, attributes = ""): HTMLElement {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<pre class="highlight" style="width: 200px; overflow: auto; white-space: pre"${attributes}><code>${text}</code></pre>`,
  );
  return document.body.lastElementChild as HTMLElement;
}

afterEach(() => {
  observer?.disconnect();
  document.body.innerHTML = "";
});

describe("scrollable regions", () => {
  it("puts only listings that scroll in the tab order", async () => {
    const wide = listing("x".repeat(200));
    const narrow = listing("x");
    observer = setUpScrollableRegions();
    await nextFrames();
    expect(wide.tabIndex).toBe(0);
    expect(narrow.hasAttribute("tabindex")).toBe(false);
  });

  it("updates the tab order when a listing's width changes", async () => {
    const element = listing("x".repeat(40));
    observer = setUpScrollableRegions();
    await nextFrames();
    expect(element.tabIndex).toBe(0);
    element.style.width = "2000px";
    await nextFrames();
    expect(element.hasAttribute("tabindex")).toBe(false);
  });

  it("leaves listings in tab panels alone", async () => {
    const panel = listing("x", ' role="tabpanel" tabindex="0"');
    observer = setUpScrollableRegions();
    await nextFrames();
    expect(panel.tabIndex).toBe(0);
  });

  it("puts only table containers that scroll in the tab order", async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div class="table-scroll" style="width: 200px; overflow-x: auto"><table style="width: 400px"><tr><td>x</td></tr></table></div>
      <div class="table-scroll" style="width: 200px; overflow-x: auto"><table style="width: 100px"><tr><td>x</td></tr></table></div>`,
    );
    const [wide, narrow] = document.querySelectorAll<HTMLElement>(".table-scroll");
    observer = setUpScrollableRegions();
    await nextFrames();
    expect(wide!.tabIndex).toBe(0);
    expect(narrow!.hasAttribute("tabindex")).toBe(false);
  });

  it("updates the tab order when a table grows in a container of the same size", async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div class="table-scroll" style="width: 200px; overflow-x: auto"><table style="width: 100px"><tr><td>x</td></tr></table></div>`,
    );
    const container = document.querySelector<HTMLElement>(".table-scroll")!;
    observer = setUpScrollableRegions();
    await nextFrames();
    expect(container.hasAttribute("tabindex")).toBe(false);
    container.querySelector("table")!.style.width = "400px";
    await nextFrames();
    expect(container.tabIndex).toBe(0);
  });
});
