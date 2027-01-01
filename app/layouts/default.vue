<script setup lang="ts">
const nuxtApp = useNuxtApp();
const direction = useScrollDirection();
const { navigate, canNavigate } = await useScrollChainNavigation();

function isAtBottom() {
  return (
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 2
  );
}

function isAtTop() {
  return window.scrollY <= 0;
}

// Reaching a boundary shouldn't be enough on its own to trigger a page
// change — that fires on the very first wheel tick after arriving, which
// feels accidental (e.g. the last tick of a normal scroll that happened to
// land you at the bottom). Instead, require some continued scroll intent
// *past* the boundary before treating it as "the user wants to move on."
const BOUNDARY_TRIGGER_PX = 250;
const BOUNDARY_IDLE_RESET_MS = 600;

let boundaryAccum = 0;
let boundaryDir: "down" | "up" | null = null;
let lastWheelTime = 0;

function resetBoundaryAccum() {
  boundaryAccum = 0;
  boundaryDir = null;
}

// A wheel gesture that changes the page ends there: it can't scroll the page
// it lands on, or carry through short pages and skip them. A Magic Mouse or
// trackpad keeps firing wheel events for a second or more after the finger
// lifts (macOS momentum). preventDefault() can't stop those: Chromium makes
// the rest of a scroll gesture uncancelable once its first event went through.
// So the page is made unscrollable instead, until the wheel goes quiet or a
// new flick starts. Momentum steps are about 16ms apart.
const MOMENTUM_END_MS = 200;
const flick = createFlickDetector();
let wheelLocked = false;
let unlockTimer: ReturnType<typeof setTimeout> | undefined;

function lockWheel(delta: number) {
  wheelLocked = true;
  flick.follow(delta);
  document.documentElement.style.overflowY = "hidden";
  unlockWhenQuiet();
}

function unlockWhenQuiet() {
  clearTimeout(unlockTimer);
  unlockTimer = setTimeout(() => {
    // `direction` is set for as long as the pages are sliding.
    if (direction.value) unlockWhenQuiet();
    else unlockWheel();
  }, MOMENTUM_END_MS);
}

function unlockWheel() {
  clearTimeout(unlockTimer);
  wheelLocked = false;
  document.documentElement.style.overflowY = "";
  resetBoundaryAccum();
}

function changePage(dir: "down" | "up", delta: number) {
  if (!canNavigate(dir)) return resetBoundaryAccum();
  lockWheel(delta);
  nuxtApp.runWithContext(() => navigate(dir));
}

function onWheel(event: WheelEvent) {
  if (wheelLocked) {
    if (direction.value) flick.follow(event.deltaY);
    else if (flick.isNewFlick(event.deltaY)) unlockWheel();
    if (wheelLocked) {
      unlockWhenQuiet();
      return;
    }
  }
  const now = Date.now();
  if (now - lastWheelTime > BOUNDARY_IDLE_RESET_MS) {
    resetBoundaryAccum();
  }
  lastWheelTime = now;

  if (event.deltaY > 0 && isAtBottom()) {
    if (boundaryDir !== "down") resetBoundaryAccum();
    boundaryDir = "down";
    boundaryAccum += event.deltaY;
    if (boundaryAccum >= BOUNDARY_TRIGGER_PX) {
      changePage("down", event.deltaY);
    }
  } else if (event.deltaY < 0 && isAtTop()) {
    if (boundaryDir !== "up") resetBoundaryAccum();
    boundaryDir = "up";
    boundaryAccum += -event.deltaY;
    if (boundaryAccum >= BOUNDARY_TRIGGER_PX) {
      changePage("up", event.deltaY);
    }
  } else {
    resetBoundaryAccum();
  }
}

let touchStartY = 0;

function onTouchStart(event: TouchEvent) {
  touchStartY = event.touches[0]?.clientY ?? 0;
}

function onTouchEnd(event: TouchEvent) {
  const endY = event.changedTouches[0]?.clientY ?? 0;
  const delta = touchStartY - endY;
  const SWIPE_THRESHOLD = 120;

  if (delta > SWIPE_THRESHOLD && isAtBottom()) {
    nuxtApp.runWithContext(() => navigate("down"));
  } else if (delta < -SWIPE_THRESHOLD && isAtTop()) {
    nuxtApp.runWithContext(() => navigate("up"));
  }
}

onMounted(() => {
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
});

onBeforeUnmount(() => {
  unlockWheel();
  window.removeEventListener("wheel", onWheel);
  window.removeEventListener("touchstart", onTouchStart);
  window.removeEventListener("touchend", onTouchEnd);
});

let frozenScroll = 0;

const pageTransition = computed(() => ({
  name:
    direction.value === "down"
      ? "scroll-next"
      : direction.value === "up"
        ? "scroll-prev"
        : "fade",
  // The leave-active class pins the leaving page to the viewport
  // (position: fixed; overflow: hidden), which resets the window scroll to 0.
  // Read the scroll position before that happens, then scroll the page box
  // itself to the same offset, so the slide-out starts from exactly what the
  // user was looking at and moves one viewport, in step with the entering page.
  onBeforeLeave() {
    frozenScroll = window.scrollY;
  },
  onLeave(el: Element) {
    el.scrollTop = frozenScroll;
    // Scrolling the box also moves the fixed project background inside it;
    // ProjectBackground uses this to stay in place.
    if (direction.value) {
      (el as HTMLElement).style.setProperty("--leave-scroll", `${el.scrollTop}px`);
    }
  },
  // window.scrollTo can't be "pre-set invisibly" while the entering page is
  // still position:fixed — the document has nothing to scroll to at that
  // point (the fixed page contributes no normal-flow height), so the browser
  // just clamps it straight back to 0. The correction has to happen once
  // normal flow actually resumes, i.e. once Vue removes the enter-active
  // class — which is exactly what onAfterEnter signals.
  async onAfterEnter(el: Element) {
    resetBoundaryAccum();
    const dir = direction.value;
    direction.value = null;
    // Give layout a tick to settle back into normal flow before measuring.
    await nextTick();
    // Going down, or through a link, always land on the page's top: anything left over in the
    // window scroll would otherwise show the new page partly scrolled.
    window.scrollTo(
      0,
      dir === "up" ? Math.max(0, el.scrollHeight - window.innerHeight) : 0,
    );
  },
}));
</script>

<template>
  <div>
    <AppHeader />
    <NavOverlay />
    <main>
      <NuxtPage :transition="pageTransition" />
    </main>
  </div>
</template>
