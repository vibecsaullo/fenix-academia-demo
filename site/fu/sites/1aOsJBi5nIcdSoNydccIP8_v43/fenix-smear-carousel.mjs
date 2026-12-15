import { y as useEffect, b as useRef, _ as useState, o as jsx, l as jsxs } from "./react.BDHqUbUU.mjs";

export function getGL(canvas) {
  return canvas.getContext("webgl2", {
    antialias: true,
    alpha: true,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
  });
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const useNativeCarousel = () => prefersReducedMotion();

export function compile(gl, vertexSrc, fragmentSrc) {
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      console.error(gl.getShaderInfoLog(s));
    }
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertexSrc));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragmentSrc));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    console.error(gl.getProgramInfoLog(program));
  }
  const cache = new Map();
  return {
    program,
    u: (name) => {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
      return cache.get(name);
    },
  };
}

export function planeVertices(columns = 1, rows = columns) {
  const out = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const [x0, y0, x1, y1] = [
        x / columns,
        y / rows,
        (x + 1) / columns,
        (y + 1) / rows,
      ];
      out.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    }
  }
  return new Float32Array(out);
}

const MAX_VIDEO_SECONDS = 6;

export function loadMedia(gl, item, onReady, videoRack) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([18, 18, 18, 255])
  );

  const media = {
    tex,
    w: 1,
    h: 1,
    ready: false,
    isVideo: false,
    hasVideoFrame: false,
    lastVideoTime: -1,
    img: null,
    video: null,
    disposed: false,
  };

  // Load lightweight fallback/poster image immediately so cards never appear blank
  if (item.src) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    media.img = img;
    img.onload = async () => {
      await img.decode().catch(() => {});
      if (media.disposed || gl.isContextLost() || media.hasVideoFrame) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      media.w = img.naturalWidth || 1;
      media.h = img.naturalHeight || 1;
      media.ready = true;
      onReady(media);
    };
    img.src = item.src;
  }

  // Load muted looping video capped at 6s
  if (item.videoSrc) {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.loop = true;
    video.playsInline = true;
    video.controls = false;
    video.disablePictureInPicture = true;
    video.preload = "metadata";
    video.setAttribute("muted", "");
    video.setAttribute("autoplay", "");
    video.setAttribute("loop", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.style.cssText = "width:1px;height:1px;object-fit:cover;";
    if (videoRack) videoRack.appendChild(video);
    media.video = video;
    media.isVideo = true;

    const enforceLoop6s = () => {
      if (video.currentTime >= MAX_VIDEO_SECONDS) {
        video.currentTime = 0;
      }
    };

    const onFrameReady = () => {
      if (media.disposed || gl.isContextLost()) return;
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        media.w = video.videoWidth;
        media.h = video.videoHeight;
        media.ready = true;
        media.hasVideoFrame = true;
      }
      video.play().catch(() => {});
      onReady(media);
    };

    video.addEventListener("loadeddata", onFrameReady);
    video.addEventListener("canplay", onFrameReady);
    video.addEventListener("timeupdate", enforceLoop6s);
    video.addEventListener("ended", () => {
      if (media.disposed) return;
      video.currentTime = 0;
      video.play().catch(() => {});
    });

    media.startVideo = () => {
      if (media.videoStarted || media.disposed) return;
      media.videoStarted = true;
      video.preload = "auto";
      video.src = item.videoSrc;
      video.load();
    };
  }

  return media;
}

export function syncVideoTexture(gl, media, now = performance.now()) {
  const v = media.video;
  if (!v || media.disposed || gl.isContextLost()) return false;
  if (v.currentTime >= MAX_VIDEO_SECONDS) {
    v.currentTime = 0;
  }
  if (v.readyState < 2) return false;
  if (media.lastUploadAt && now - media.lastUploadAt < 30 && media.hasVideoFrame) return false;
  if (media.lastVideoTime === v.currentTime && media.hasVideoFrame) return false;

  gl.bindTexture(gl.TEXTURE_2D, media.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
  if (!media.hasVideoFrame) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  media.w = v.videoWidth || media.w;
  media.h = v.videoHeight || media.h;
  media.ready = true;
  media.hasVideoFrame = true;
  media.lastVideoTime = v.currentTime;
  media.lastUploadAt = now;
  return true;
}

export function disposeMedia(gl, media) {
  media.disposed = true;
  if (media.img) media.img.onload = null;
  if (media.video) {
    try {
      media.video.pause();
      media.video.removeAttribute("src");
      media.video.load();
      if (media.video.parentNode) media.video.parentNode.removeChild(media.video);
    } catch {}
  }
  gl.deleteTexture(media.tex);
}

export function fitCanvas(canvas, maxDpr = 1.5) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width === w && canvas.height === h) return false;
  canvas.width = w;
  canvas.height = h;
  return true;
}

export function frameLoop(el, frame, onVisibility) {
  let raf = 0;
  let last = 0;
  let onScreen = true;
  const tick = (now) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const active = frame(dt, now);
    raf = active && onScreen && !document.hidden ? requestAnimationFrame(tick) : 0;
    if (!raf) last = 0;
  };
  const wake = () => {
    if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(
    ([e]) => {
      onScreen = e.isIntersecting;
      onVisibility?.(onScreen && !document.hidden);
      wake();
    },
    { rootMargin: "150px 0px" }
  );
  io.observe(el);
  const onVis = () => {
    onVisibility?.(onScreen && !document.hidden);
    wake();
  };
  document.addEventListener("visibilitychange", onVis);
  return {
    wake,
    isVisible: () => onScreen && !document.hidden,
    stop: () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    },
  };
}

export function watchContext(canvas, onRestore) {
  const lost = (e) => e.preventDefault();
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", onRestore);
  return () => {
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", onRestore);
  };
}

const coverGLSL = `
vec2 cover(vec2 uv, vec2 box, vec2 img) {
  float rb = box.x / box.y;
  float ri = img.x / img.y;
  vec2 s = rb > ri ? vec2(1.0, ri / rb) : vec2(rb / ri, 1.0);
  return (uv - 0.5) * s + 0.5;
}`;

const COLUMNS = 72;
const ROWS = 12;

const vertex = `#version 300 es
in vec2 aPos;
uniform vec2 uView;
uniform vec2 uCard;
uniform float uCenter;
uniform float uScale;
uniform float uStart;
uniform float uPush;
uniform float uFlare;
out vec2 vUv;
out vec2 vLocal;
out float vT;
out float vStretch;
void main() {
  vec2 local = (aPos - 0.5) * uCard * uScale;
  float hw = uView.x * 0.5;
  float nx = (uCenter + local.x) / hw;
  float t = max(0.0, abs(nx) - uStart) / (1.0 - uStart);
  float x = sign(nx) * (abs(nx) + uPush * t * t * t);
  float y = local.y * (1.0 + uFlare * t * t) / (uView.y * 0.5);
  gl_Position = vec4(x, -y, 0.0, 1.0);
  vUv = aPos;
  vLocal = local;
  vT = t;
  vStretch = 1.0 + 3.0 * uPush * t * t / (1.0 - uStart);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocal;
in float vT;
in float vStretch;
uniform sampler2D uImage;
uniform vec2 uImageSize;
uniform vec2 uCard;
uniform float uScale;
uniform float uRadius;
uniform float uPx;
uniform float uSmearBlur;
out vec4 outColor;
${coverGLSL}
void main() {
  vec2 uv = cover(vUv, uCard, uImageSize);
  float blur = clamp((vStretch - 1.0) * 0.014, 0.0, 0.2) * uSmearBlur;
  vec3 c;
  if (blur > 0.0006) {
    c = vec3(0.0);
    float total = 0.0;
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    for (int k = 0; k < 12; k++) {
      float f = (float(k) + jitter) / 11.0 - 0.5;
      float wgt = 1.0 - abs(f);
      c += texture(uImage, clamp(uv + vec2(f * blur, 0.0), 0.0, 1.0)).rgb * wgt;
      total += wgt;
    }
    c /= total;
  } else {
    c = texture(uImage, uv).rgb;
  }
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 1.0 + 0.4 * min(vT, 1.0));
  vec2 q = abs(vLocal) - (uCard * uScale * 0.5 - uRadius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float w = 1.0 / uPx + vT * vT * 70.0;
  float a = clamp((0.5 / uPx - d) / w, 0.0, 1.0);
  outColor = vec4(c * a, a);
}`;

const mod = (n, m) => ((n % m) + m) % m;

function PlainVideoCard({ item, radius }) {
  const vRef = useRef(null);
  useEffect(() => {
    const v = vRef.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    const tryPlay = () => {
      if (v.paused) v.play().catch(() => {});
    };
    tryPlay();
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) tryPlay();
        else if (!v.paused) v.pause();
      },
      { threshold: 0.15 }
    );
    io.observe(v);
    window.addEventListener("touchstart", tryPlay, { passive: true, once: true });
    return () => {
      io.disconnect();
      window.removeEventListener("touchstart", tryPlay);
    };
  }, [item.videoSrc]);

  return jsxs(
    "figure",
    {
      className: "fenix-smear-plain-card",
      children: [
        item.videoSrc
          ? jsx("video", {
              ref: vRef,
              src: item.videoSrc,
              poster: item.src,
              muted: true,
              autoPlay: true,
              playsInline: true,
              preload: "auto",
              onLoadedData: (e) => {
                e.currentTarget.muted = true;
                e.currentTarget.play().catch(() => {});
              },
              onTimeUpdate: (e) => {
                if (e.currentTarget.currentTime >= MAX_VIDEO_SECONDS) {
                  e.currentTarget.currentTime = 0;
                }
              },
              onEnded: (e) => {
                e.currentTarget.currentTime = 0;
                e.currentTarget.play().catch(() => {});
              },
              className: "fenix-smear-plain-img",
              style: { borderRadius: radius },
            })
          : jsx("img", {
              src: item.src,
              alt: item.alt,
              className: "fenix-smear-plain-img",
              style: { borderRadius: radius },
              loading: "lazy",
              decoding: "async",
            }),
        item.title &&
          jsx("figcaption", {
            className: "fenix-smear-plain-title",
            children: item.title,
          }),
        item.caption &&
          jsx("p", {
            className: "fenix-smear-plain-caption",
            children: item.caption,
          }),
      ],
    },
    item.videoSrc || item.src
  );
}

export function SmearCarousel({
  items,
  smear = 0.35,
  flare = 0.4,
  depth = 0,
  spacing = 1.1,
  radius = 14,
  autoplay = 4.5,
  className = "",
}) {
  const box = useRef(null);
  const canvas = useRef(null);
  const engine = useRef(null);
  const wakeRef = useRef(null);
  const [active, setActive] = useState(0);
  const [plain, setPlain] = useState(false);
  const [restored, setRestored] = useState(0);
  const settings = useRef({ smear, flare, depth, spacing, radius });

  useEffect(() => {
    settings.current = { smear, flare, depth, spacing, radius };
    wakeRef.current?.();
  }, [smear, flare, depth, spacing, radius]);

  useEffect(() => {
    const el = canvas.current;
    const host = box.current;
    if (!el || !host || !items.length) return;
    if (useNativeCarousel()) {
      setPlain(true);
      return;
    }
    const gl = getGL(el);
    if (!gl) {
      setPlain(true);
      return;
    }
    const unwatch = watchContext(el, () => setRestored((n) => n + 1));
    const n = items.length;
    const slots = n * Math.ceil(9 / n);

    const program = compile(gl, vertex, fragment);
    const plane = planeVertices(COLUMNS, ROWS);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, plane, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program.program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    let wake = () => {};
    let needsRedraw = true;
    const warm = (media) => {
      needsRedraw = true;
      gl.useProgram(program.program);
      gl.bindVertexArray(vao);
      gl.viewport(0, 0, 1, 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, media.tex);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
      wake();
    };
    const videoRack = document.createElement("div");
    videoRack.setAttribute("aria-hidden", "true");
    videoRack.style.cssText = "position:absolute;left:0;top:0;width:16px;height:16px;opacity:0.01;pointer-events:none;overflow:hidden;z-index:0;";
    host.appendChild(videoRack);
    const mediaList = items.map((it) => loadMedia(gl, it, (m) => warm(m), videoRack));
    const hasVideos = mediaList.some((m) => m.isVideo);

    const row = { pos: 0, target: 0, vel: 0 };
    let drag = null;
    let view = { w: 1, h: 1, dpr: 1 };
    let shown = 0;

    const measure = () => {
      if (view.w < 768) {
        const cardW = Math.min(view.w * 0.44, view.h * 0.52 * 0.8);
        const cardH = cardW / 0.8;
        const pitch = cardW * settings.current.spacing;
        return {
          cardW,
          cardH,
          pitch,
          start: 0.45,
        };
      }
      const cardH = Math.min(view.h * 0.54, view.w * 0.62 * 1.25);
      const cardW = cardH * 0.8;
      const pitch = cardW * settings.current.spacing;
      return {
        cardW,
        cardH,
        pitch,
        start: Math.min(0.85, Math.max(0.3, pitch / (view.w / 2) + 0.1)),
      };
    };
    const sink = (off) =>
      1 - settings.current.depth * 0.55 * Math.exp(-((Math.abs(off) - 1) ** 2) / 0.22);
    const push = () =>
      settings.current.smear * 1.6 + Math.min(1, Math.abs(row.vel) / 7) * 0.7;
    const bend = (x, start) => {
      const nx = x / (view.w / 2);
      const t = Math.max(0, Math.abs(nx) - start) / (1 - start);
      return {
        x: Math.sign(nx) * (Math.abs(nx) + push() * t ** 3) * (view.w / 2),
        t,
      };
    };

    const cards = () => {
      const m = measure();
      const list = [];
      for (let k = 0; k < slots; k++) {
        const off = mod(k - row.pos + slots / 2, slots) - slots / 2;
        const center = off * m.pitch;
        if (Math.abs(center) > view.w * 1.2 + m.cardW) continue;
        const s = sink(off);
        const t = Math.max(0, Math.abs(center / (view.w / 2)) - m.start) / (1 - m.start);
        list.push({ k, off, center, s, near: s + t * t });
      }
      return list.sort((a, b) => a.near - b.near);
    };

    const resize = () => {
      if (fitCanvas(el)) needsRedraw = true;
      view = {
        w: el.clientWidth,
        h: el.clientHeight,
        dpr: el.width / Math.max(1, el.clientWidth),
      };
      needsRedraw = true;
      wake();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const draw = (forceRedraw) => {
      const m = measure();
      const visibleCards = cards();
      // Sync textures only for unique visible media items
      const synced = new Set();
      let textureChanged = false;
      const now = performance.now();
      for (const c of visibleCards) {
        const idx = c.k % n;
        if (!synced.has(idx)) {
          synced.add(idx);
          const media = mediaList[idx];
          if (media.isVideo) {
            const isNearCenter = Math.abs(c.off) <= 1.25;
            if (isNearCenter) {
              media.startVideo?.();
              if (media.video && media.video.paused && loop.isVisible()) {
                media.video.play().catch(() => {});
              }
            } else if (media.video && !media.video.paused && media.hasVideoFrame) {
              media.video.pause();
            }
            if (syncVideoTexture(gl, media, now)) {
              textureChanged = true;
            }
          }
        }
      }
      if (!forceRedraw && !textureChanged && !needsRedraw) return;
      needsRedraw = false;

      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program.program);
      gl.bindVertexArray(vao);
      gl.uniform2f(program.u("uView"), view.w, view.h);
      gl.uniform2f(program.u("uCard"), m.cardW, m.cardH);
      gl.uniform1f(program.u("uStart"), m.start);
      gl.uniform1f(program.u("uPush"), push());
      gl.uniform1f(program.u("uFlare"), settings.current.flare * 3);
      gl.uniform1f(program.u("uRadius"), settings.current.radius);
      gl.uniform1f(program.u("uPx"), view.dpr);
      gl.uniform1f(program.u("uSmearBlur"), 0.6 + settings.current.smear * 0.8);
      gl.uniform1i(program.u("uImage"), 0);
      gl.activeTexture(gl.TEXTURE0);
      for (const c of visibleCards) {
        const media = mediaList[c.k % n];
        if (!media.ready) continue;
        gl.uniform1f(program.u("uCenter"), c.center);
        gl.uniform1f(program.u("uScale"), c.s);
        gl.uniform2f(program.u("uImageSize"), media.w, media.h);
        gl.bindTexture(gl.TEXTURE_2D, media.tex);
        gl.drawArrays(gl.TRIANGLES, 0, plane.length / 2);
      }
      gl.bindVertexArray(null);
    };

    const frame = (dt) => {
      if (!drag) {
        const k = 70;
        const acc = k * (row.target - row.pos) - 2 * Math.sqrt(k) * row.vel;
        row.vel += acc * dt;
        row.pos += row.vel * dt;
      }
      const settled =
        !drag &&
        Math.abs(row.target - row.pos) < 0.0004 &&
        Math.abs(row.vel) < 0.002;
      if (settled) {
        row.pos = row.target;
        row.vel = 0;
      }
      const index = mod(Math.round(row.pos), slots) % n;
      if (index !== shown) {
        shown = index;
        setActive(index);
      }
      if (!settled) needsRedraw = true;
      draw(!settled);
      return !settled || hasVideos;
    };

    const handleVisibility = (visible) => {
      mediaList.forEach((m) => {
        if (!m.video) return;
        if (visible) {
          m.startVideo?.();
          m.video.play().catch(() => {});
        } else {
          m.video.pause();
        }
      });
    };

    const bootIo = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        mediaList.forEach((m) => m.startVideo?.());
        bootIo.disconnect();
      }
    }, { rootMargin: "450px 0px" });
    bootIo.observe(host);
    const loop = frameLoop(host, frame, handleVisibility);
    wake = loop.wake;
    wakeRef.current = wake;
    resize();

    engine.current = {
      step: (dir) => {
        row.target = Math.round(row.target) + dir;
        wake();
      },
      go: (index) => {
        const here = Math.round(row.target);
        let best = Infinity;
        for (let k = 0; k < slots; k++) {
          if (k % n !== index) continue;
          const off = mod(k - here + slots / 2, slots) - slots / 2;
          if (Math.abs(off) < Math.abs(best)) best = off;
        }
        row.target = here + best;
        wake();
      },
    };

    const localX = (e) => e.clientX - el.getBoundingClientRect().left - view.w / 2;
    const onDown = (e) => {
      if (e.button !== 0) return;
      mediaList.forEach((m) => {
        if (m.video) {
          m.startVideo?.();
          if (m.video.paused) m.video.play().catch(() => {});
        }
      });
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      drag = { x: e.clientX, t: performance.now(), moved: 0, id: e.pointerId };
      row.vel = 0;
      wake();
    };
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = performance.now();
      const dt = Math.max(1, now - drag.t) / 1000;
      const dx = e.clientX - drag.x;
      const d = -dx / measure().pitch;
      row.pos += d;
      row.target = row.pos;
      row.vel = row.vel * 0.5 + (d / dt) * 0.5;
      drag.moved += Math.abs(dx);
      Object.assign(drag, { x: e.clientX, t: now });
      wake();
    };
    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const click = drag.moved < 6;
      if (performance.now() - drag.t > 90) row.vel = 0;
      drag = null;
      if (click) {
        const m = measure();
        const x = localX(e);
        const y = e.clientY - el.getBoundingClientRect().top - view.h / 2;
        const hit = cards()
          .reverse()
          .find((c) => {
            const left = bend(c.center - (m.cardW * c.s) / 2, m.start).x;
            const right = bend(c.center + (m.cardW * c.s) / 2, m.start).x;
            const t = bend(c.center, m.start).t;
            return (
              x >= Math.min(left, right) &&
              x <= Math.max(left, right) &&
              Math.abs(y) <= ((m.cardH * c.s) / 2) * (1 + settings.current.flare * 3 * t * t)
            );
          });
        row.target = Math.round(row.pos) + (hit ? Math.round(hit.off) : 0);
      } else {
        row.target = Math.round(row.pos + row.vel * 0.32);
      }
      wake();
    };
    const unlockVideos = () => {
      mediaList.forEach((m) => {
        if (m.video) {
          m.startVideo?.();
          m.video.muted = true;
          m.video.defaultMuted = true;
          if (m.video.paused) m.video.play().catch(() => {});
        }
      });
    };
    window.addEventListener("touchstart", unlockVideos, { passive: true, capture: true });
    window.addEventListener("pointerdown", unlockVideos, { passive: true, capture: true });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    return () => {
      bootIo.disconnect();
      loop.stop();
      ro.disconnect();
      unwatch();
      engine.current = null;
      wakeRef.current = null;
      window.removeEventListener("touchstart", unlockVideos, { capture: true });
      window.removeEventListener("pointerdown", unlockVideos, { capture: true });
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      mediaList.forEach((m) => disposeMedia(gl, m));
      if (videoRack.parentNode) videoRack.parentNode.removeChild(videoRack);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program.program);
    };
  }, [items, restored]);

  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!autoplay || paused) return;
    const id = window.setInterval(() => engine.current?.step(1), autoplay * 1000);
    return () => window.clearInterval(id);
  }, [autoplay, paused]);

  const item = items[active] || items[0];

  if (plain) {
    return jsx("div", {
      className: `fenix-smear-plain ${className}`,
      children: items.map((it) => jsx(PlainVideoCard, { item: it, radius }, it.videoSrc || it.src)),
    });
  }

  return jsxs("div", {
    ref: box,
    role: "region",
    "aria-roledescription": "carousel",
    "aria-label": "Aulas coletivas da Fênix",
    tabIndex: 0,
    onKeyDown: (e) => {
      if (e.key === "ArrowRight") engine.current?.step(1);
      if (e.key === "ArrowLeft") engine.current?.step(-1);
    },
    onMouseEnter: () => setPaused(true),
    onMouseLeave: () => setPaused(false),
    onFocus: () => setPaused(true),
    onBlur: () => setPaused(false),
    className: `fenix-smear-box ${className}`,
    children: [
      jsx("canvas", {
        ref: canvas,
        "aria-hidden": "true",
        className: "fenix-smear-canvas",
      }),
      jsx("ul", {
        className: "fenix-sr-only",
        children: items.map((it, i) =>
          jsx(
            "li",
            {
              children: jsx("button", {
                type: "button",
                onClick: () => engine.current?.go(i),
                children: `Mostrar ${it.title ?? it.alt}`,
              }),
            },
            it.videoSrc || it.src
          )
        ),
      }),
      jsxs("div", {
        className: "fenix-smear-meta",
        children: [
          jsxs("div", {
            "aria-live": "polite",
            className: "fenix-smear-title-wrap",
            children: [
              jsx("p", {
                className: "fenix-sr-only",
                children: `${item.alt}, ${active + 1} de ${items.length}`,
              }),
              jsx(
                "h3",
                {
                  "aria-hidden": "true",
                  className: "fenix-smear-title framer-styles-preset-1r00lsr",
                  children: item.title ?? item.alt,
                },
                active
              ),
            ],
          }),
          item.caption &&
            jsx(
              "p",
              {
                "aria-hidden": "true",
                className: "fenix-smear-caption framer-styles-preset-1xg126t",
                children: item.caption,
              },
              `c-${active}`
            ),
        ],
      }),
    ],
  });
}

export default SmearCarousel;
