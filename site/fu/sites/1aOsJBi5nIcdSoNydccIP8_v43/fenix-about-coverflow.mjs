import { y as useEffect, b as useRef, _ as useState, o as jsx, l as jsxs } from "./react.BDHqUbUU.mjs";

const IMAGES = [
  { src: "/fu/images/fenix-drive/IMG_7899.jpg", alt: "Treino guiado e atendimento na Fênix Academia em Sinop" },
  { src: "/fu/images/fenix-drive/IMG_7891.jpg", alt: "Salão de musculação da Fênix Academia" },
  { src: "/fu/images/fenix-drive/IMG_7892.jpg", alt: "Equipamentos modernos da Fênix Academia" },
  { src: "/fu/images/fenix-drive/IMG_7893.jpg", alt: "Área de treino livre e aparelhos" },
  { src: "/fu/images/fenix-drive/IMG_7896.jpg", alt: "Estrutura ampla da Fênix Academia em Sinop" },
  { src: "/fu/images/fenix-drive/IMG_7905.jpg", alt: "Espaço de aulas coletivas da Fênix" },
  { src: "/fu/images/fenix-drive/IMG_7909.jpg", alt: "Ambiente climatizado da Fênix Academia" },
  { src: "/fu/images/fenix-drive/IMG_7920.jpg", alt: "Acompanhamento próximo dos professores" },
  { src: "/fu/images/fenix-drive/IMG_7924.jpg", alt: "Equipamentos ergonômicos sem filas" },
  { src: "/fu/images/fenix-drive/IMG_7928.jpg", alt: "Detalhe da estrutura Fênix Academia" },
  { src: "/fu/images/fenix-drive/IMG_7889.jpg", alt: "Fênix Academia Sinop - Setor Comercial" },
];

const mod = (n, m) => ((n % m) + m) % m;

function circularOffset(index, pos, total) {
  let d = mod(index - pos + total / 2, total) - total / 2;
  return d;
}

export function FenixAboutCoverflow() {
  const n = IMAGES.length;
  const [pos, setPos] = useState(0);
  const stateRef = useRef({ pos: 0, target: 0, vel: 0, drag: null, raf: 0 });
  const stageRef = useRef(null);
  const [slideW, setSlideW] = useState(300);

  useEffect(() => {
    const updateW = () => {
      setSlideW(window.innerWidth <= 520 ? 220 : 300);
    };
    updateW();
    window.addEventListener("resize", updateW, { passive: true });
    return () => window.removeEventListener("resize", updateW);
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
        setPos(st.pos);
        return;
      }

      setPos(st.pos);
      st.raf = requestAnimationFrame(tick);
    };

    st.wake = () => {
      if (!st.raf) st.raf = requestAnimationFrame(tick);
    };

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
    const step = -dx / (slideW * 0.72);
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

  const activeIdx = mod(Math.round(pos), n);

  return jsxs("div", {
    className: "fenix-cf-wrap",
    role: "region",
    "aria-roledescription": "carousel",
    "aria-label": "Fotos da Fênix Academia",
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
        ref: stageRef,
        className: "fenix-cf-stage",
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel: onPointerUp,
        children: IMAGES.map((img, i) => {
          const off = circularOffset(i, pos, n);
          const absOff = Math.abs(off);
          if (absOff > 3.6) return null;
          const rotateY = Math.max(-75, Math.min(75, -off * 40));
          const translateX = off * (slideW * 0.68);
          const translateZ = -absOff * 100;
          const zIndex = 100 - Math.round(absOff * 10);
          const shadowOpacity = Math.min(0.55, absOff * 0.25);

          return jsxs(
            "div",
            {
              className: "fenix-cf-slide",
              onClick: () => {
                if (Math.abs(off) >= 0.35 && (!stateRef.current.drag || stateRef.current.drag.moved < 6)) {
                  goTo(i);
                }
              },
              style: {
                width: `${slideW}px`,
                transform: `translate3d(calc(-50% + ${translateX.toFixed(2)}px), -50%, ${translateZ.toFixed(2)}px) rotateY(${rotateY.toFixed(2)}deg)`,
                zIndex,
                opacity: absOff > 3 ? Math.max(0, 1 - (absOff - 3) * 1.6) : 1,
              },
              children: [
                jsx("img", {
                  src: img.src,
                  alt: img.alt,
                  loading: i < 3 ? "eager" : "lazy",
                  decoding: "async",
                  draggable: false,
                }),
                shadowOpacity > 0.01 &&
                  jsx("div", {
                    className: "fenix-cf-shadow",
                    style: { opacity: shadowOpacity.toFixed(3) },
                  }),
              ],
            },
            img.src
          );
        }),
      }),
      jsx("div", {
        className: "fenix-cf-dots",
        role: "tablist",
        "aria-label": "Selecionar foto",
        children: IMAGES.map((img, i) =>
          jsx(
            "button",
            {
              type: "button",
              role: "tab",
              "aria-selected": i === activeIdx,
              "aria-label": `Foto ${i + 1} de ${n}`,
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
