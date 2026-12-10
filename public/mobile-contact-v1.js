(() => {
  const button = document.getElementById("floating-contact");
  if (!button) return;

  const mobile = window.matchMedia("(width < 40rem)");
  const contact = document.getElementById("final-cta");
  const footer = document.querySelector("footer[role='contentinfo']");
  const root = document.scrollingElement || document.documentElement;
  let frame = 0;
  let consentOpen = false;

  function update() {
    frame = 0;
    const viewport = window.innerHeight;
    const scrollable = root.scrollHeight - viewport;
    const footerVisible = footer && footer.getBoundingClientRect().top < viewport;
    const contactVisible = contact && contact.getBoundingClientRect().top < viewport;
    button.hidden = !mobile.matches || consentOpen || scrollable <= 0 ||
      root.scrollTop * 3 < scrollable || footerVisible || contactVisible;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("pageshow", schedule);
  window.addEventListener("ccm19WidgetOpened", () => { consentOpen = true; schedule(); });
  window.addEventListener("ccm19WidgetClosed", () => { consentOpen = false; schedule(); });
  if ("ResizeObserver" in window) {
    new ResizeObserver(schedule).observe(document.body);
  }
  schedule();
})();
