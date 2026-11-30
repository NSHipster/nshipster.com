/**
 * Puts code listings and table containers that scroll in the tab order,
 * so that keyboard users can focus them and scroll with the arrow keys.
 * Ones that fit stay out of the tab order. Listings in tab panels are always in the tab order.
 */
export function setUpScrollableRegions(root: ParentNode = document): ResizeObserver {
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      // A table can grow, such as when fonts load, while its container keeps its size.
      const region = (target.matches("table") ? target.parentElement : target) as HTMLElement;
      const scrolls = region.scrollWidth > region.clientWidth || region.scrollHeight > region.clientHeight;
      if (scrolls) region.tabIndex = 0;
      else region.removeAttribute("tabindex");
    }
  });
  for (const region of root.querySelectorAll<HTMLElement>('pre:not([role="tabpanel"]), .table-scroll')) {
    observer.observe(region);
  }
  for (const table of root.querySelectorAll(".table-scroll > table")) observer.observe(table);
  return observer;
}
