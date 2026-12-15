import { y as useEffect, b as useRef, _ as useState, o as jsx, l as jsxs } from "./react.BDHqUbUU.mjs";

const MAX_VIDEO_SECONDS = 6;

const VIDEOS = [
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/IMG_5784.MOV?tr=f-mp4,w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 1",
  },
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/IMG_5787.MOV?tr=f-mp4,w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 2",
  },
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/IMG_8133.MOV?tr=f-mp4,w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 3",
  },
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/6db3563d-c088-48dc-a087-5e0b2a561a47.mp4?tr=w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 4",
  },
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/7fbf8279-8731-48a3-90a6-1bb4d8ba859f.mp4?tr=w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 5",
  },
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/IMG_5783.MOV?tr=f-mp4,w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 6",
  },
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/IMG_5804.MOV?tr=f-mp4,w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 7",
  },
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/IMG_5791.MOV?tr=f-mp4,w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 8",
  },
  {
    src: "https://ik.imagekit.io/saullosumy/Fenix%20Academia/IMG_8132.MOV?tr=f-mp4,w-720",
    alt: "Treino na Fênix Academia em Sinop - Vídeo 9",
  },
];

const mod = (n, m) => ((n % m) + m) % m;

function circularOffset(index, pos, total) {
  return mod(index - pos + total / 2, total) - total / 2;
}

function enforceIosAttrs(v) {
  v.muted = true;
  v.defaultMuted = true;
  v.playsInline = true;
  v.autoplay = true;
  v.loop = true;
  v.controls = false;
  v.disablePictureInPicture = true;
  v.setAttribute("muted", "");
  v.setAttribute("playsinline", "");
  v.setAttribute("webkit-playsinline", "");
  v.setAttribute("autoplay", "");
  v.setAttribute("loop", "");
}

function CoverflowVideo({ src, alt, isActive, isNear }) {
  const ref = useRef(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    enforceIosAttrs(v);
    if (isActive) {
      if (v.paused) v.play().catch(() => {});
    } else if (!v.paused) {
      v.pause();
    }
  }, [isActive]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !isActive) return;
    const unlock = () => {
      enforceIosAttrs(v);
      if (v.paused) v.play().catch(() => {});
    };
    window.addEventListener("touchstart", unlock, { passive: true, capture: true });
    window.addEventListener("pointerdown", unlock, { passive: true, capture: true });
    return () => {
      window.removeEventListener("touchstart", unlock, { capture: true });
      window.removeEventListener("pointerdown", unlock, { capture: true });
    };
  }, [isActive]);

  return jsx("video", {
    ref,
    src,
    "aria-label": alt,
    muted: true,
    autoPlay: isActive,
    loop: true,
    playsInline: true,
    controls: false,
    preload: isActive ? "auto" : isNear ? "metadata" : "none",
    onLoadedData: (e) => {
      const v = e.currentTarget;
      enforceIosAttrs(v);
      if (isActive) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    },
    onTimeUpdate: (e) => {
      const v = e.currentTarget;
      if (v.currentTime >= MAX_VIDEO_SECONDS) {
        v.currentTime = 0;
        if (isActive && v.paused) v.play().catch(() => {});
      }
    },
    onEnded: (e) => {
      const v = e.currentTarget;
      v.currentTime = 0;
      if (isActive) v.play().catch(() => {});
    },
  });
}

export function FenixAboutCoverflow() {
  const n = VIDEOS.length;
  const [activeIdx, setActiveIdx] = useState(0);
  const [inView, setInView] = useState(true);
  const wrapRef = useRef(null);
  const slideRefs = useRef([]);
  const shadowRefs = useRef([]);
  const stateRef = useRef({ pos: 0, target: 0, vel: 0, drag: null, raf: 0, slideW: 300, lastActive: 0 });

  const applyTransforms = (posVal) => {
    const sw = stateRef.current.slideW;
    for (let i = 0; i < n; i++) {
      const slideEl = slideRefs.current[i];
      if (!slideEl) continue;
      const off = circularOffset(i, posVal, n);
      const absOff = Math.abs(off);
      const isVisible = absOff <= 3.6;
      const rotateY = Math.max(-75, Math.min(75, -off * 40));
      const translateX = off * (sw * 0.68);
      const translateZ = -absOff * 100;
      const zIndex = 100 - Math.round(absOff * 10);
      const opacity = !isVisible ? 0 : absOff > 3 ? Math.max(0, 1 - (absOff - 3) * 1.6) : 1;

      slideEl.style.width = `${sw}px`;
      slideEl.style.transform = `translate3d(calc(-50% + ${translateX.toFixed(1)}px), -50%, ${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(1)}deg)`;
      slideEl.style.zIndex = String(zIndex);
      slideEl.style.opacity = opacity.toFixed(3);
      slideEl.style.pointerEvents = isVisible ? "auto" : "none";

      const shadowEl = shadowRefs.current[i];
      if (shadowEl) {
        shadowEl.style.opacity = Math.min(0.55, absOff * 0.25).toFixed(3);
      }
    }
    const nextIdx = mod(Math.round(posVal), n);
    if (nextIdx !== stateRef.current.lastActive) {
      stateRef.current.lastActive = nextIdx;
      setActiveIdx(nextIdx);
    }
  };

  useEffect(() => {
    const updateW = () => {
      stateRef.current.slideW = window.innerWidth <= 520 ? 220 : 300;
      applyTransforms(stateRef.current.pos);
    };
    updateW();
    window.addEventListener("resize", updateW, { passive: true });
    return () => window.removeEventListener("resize", updateW);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "200px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const st = stateRef.current;
    let last = 0;

    const tick = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;

      if (!st.drag) {
        const k = 120;
        const acc = k * (st.target - st.pos) - 2 * Math.sqrt(k) * st.vel;
        st.vel += acc * dt;
        st.pos += st.vel * dt;
      }

      const settled =
        !st.drag &&
        Math.abs(st.target - st.pos) < 0.0008 &&
        Math.abs(st.vel) < 0.004;

      if (settled) {
        st.pos = st.target;
        st.vel = 0;
        st.raf = 0;
        last = 0;
        applyTransforms(st.pos);
        return;
      }

      applyTransforms(st.pos);
      st.raf = requestAnimationFrame(tick);
    };

    st.wake = () => {
      if (!st.raf) st.raf = requestAnimationFrame(tick);
    };

    applyTransforms(st.pos);

    return () => {
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = 0;
    };
  }, []);

  const goTo = (index) => {
    const st = stateRef.current;
    const here = Math.round(st.target);
    const diff = circularOffset(index, here, n);
    st.target = here + diff;
    st.wake?.();
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const st = stateRef.current;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    st.drag = { x: e.clientX, t: performance.now(), moved: 0, id: e.pointerId };
    st.vel = 0;
    st.wake?.();
  };

  const onPointerMove = (e) => {
    const st = stateRef.current;
    if (!st.drag || e.pointerId !== st.drag.id) return;
    const now = performance.now();
    const dt = Math.max(1, now - st.drag.t) / 1000;
    const dx = e.clientX - st.drag.x;
    const step = -dx / (st.slideW * 0.72);
    st.pos += step;
    st.target = st.pos;
    st.vel = st.vel * 0.5 + (step / dt) * 0.5;
    st.drag.moved += Math.abs(dx);
    st.drag.x = e.clientX;
    st.drag.t = now;
    st.wake?.();
  };

  const onPointerUp = (e) => {
    const st = stateRef.current;
    if (!st.drag || e.pointerId !== st.drag.id) return;
    const wasClick = st.drag.moved < 6;
    if (performance.now() - st.drag.t > 90) st.vel = 0;
    st.drag = null;
    if (!wasClick) {
      st.target = Math.round(st.pos + st.vel * 0.22);
    }
    st.wake?.();
  };

  return jsxs("div", {
    ref: wrapRef,
    className: "fenix-cf-wrap",
    role: "region",
    "aria-roledescription": "carousel",
    "aria-label": "Vídeos da Fênix Academia",
    tabIndex: 0,
    onKeyDown: (e) => {
      if (e.key === "ArrowRight") {
        stateRef.current.target = Math.round(stateRef.current.target) + 1;
        stateRef.current.wake?.();
      } else if (e.key === "ArrowLeft") {
        stateRef.current.target = Math.round(stateRef.current.target) - 1;
        stateRef.current.wake?.();
      }
    },
    children: [
      jsx("div", {
        className: "fenix-cf-stage",
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel: onPointerUp,
        children: VIDEOS.map((vid, i) => {
          const dist = Math.abs(circularOffset(i, activeIdx, n));
          const isActive = inView && i === activeIdx;
          const isNear = dist <= 1.5;

          return jsxs(
            "div",
            {
              ref: (el) => { slideRefs.current[i] = el; },
              className: "fenix-cf-slide",
              onClick: () => {
                if (i !== activeIdx && (!stateRef.current.drag || stateRef.current.drag.moved < 6)) {
                  goTo(i);
                }
              },
              children: [
                jsx(CoverflowVideo, {
                  src: vid.src,
                  alt: vid.alt,
                  isActive,
                  isNear,
                }),
                jsx("div", {
                  ref: (el) => { shadowRefs.current[i] = el; },
                  className: "fenix-cf-shadow",
                }),
              ],
            },
            vid.src
          );
        }),
      }),
      jsx("div", {
        className: "fenix-cf-dots",
        role: "tablist",
        "aria-label": "Selecionar vídeo",
        children: VIDEOS.map((vid, i) =>
          jsx(
            "button",
            {
              type: "button",
              role: "tab",
              "aria-selected": i === activeIdx,
              "aria-label": `Vídeo ${i + 1} de ${n}`,
              className: `fenix-cf-bullet${i === activeIdx ? " is-active" : ""}`,
              onClick: () => goTo(i),
            },
            i
          )
        ),
      }),
    ],
  });
}

export default FenixAboutCoverflow;
