/** Lets a 3D render loop skip drawing while its canvas is off-screen or the tab is hidden. */
export function watchVisibility(el: Element) {
  let onScreen = true;
  const observer = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
  });
  observer.observe(el);
  return {
    isVisible: () => onScreen && !document.hidden,
    stop: () => observer.disconnect(),
  };
}
