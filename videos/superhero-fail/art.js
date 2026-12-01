/* Superhero fail reel — art builders.
 *
 * Same house switchboard as brand/kit.js: everything is a pure function of
 * time. No timers, no rAF, no Math.random(). Each builder returns
 * { node, update(tLocal) } where node is appended to the scene's art host.
 *
 * The stills in assets/superhero are gold-on-#000 comic cutouts. They are laid
 * on the ink stage with mix-blend-mode: screen, so the flat black ground adds
 * nothing to #0A0A0A — the character floats, no plate edge, no cutout halo.
 */
(function () {
  const B = window.Brand;
  const NS = B.NS;
  /* the fail reels run one notch warmer than the house gold so the stencil
     type and the painted stills sit in the same light */
  const GOLD = "#d9b757";
  const BONE = "#f5f5f0";
  const CRIMSON = "#e50914";
  const ORANGE = "#e8560e";

  function div(cls, css) {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    if (css) Object.assign(d.style, css);
    return d;
  }

  /* Feathered cutout masks. Every gradient reaches full transparency INSIDE the
     box (100% of the half-dimension at most), otherwise the mask ends on the
     box edge and the frame shows a straight cut line. */
  const MASKS = {
    oval: "radial-gradient(ellipse 100% 100% at 50% 48%, #000 78%, rgba(0,0,0,0.72) 90%, transparent 100%)",
    tall: "radial-gradient(ellipse 100% 100% at 50% 50%, #000 84%, rgba(0,0,0,0.7) 93%, transparent 100%)",
    circle: "radial-gradient(circle closest-side at 50% 50%, #000 74%, rgba(0,0,0,0.6) 90%, transparent 100%)",
  };

  /** A portrait cutout. `src` is relative to the page, `w` in stage px. */
  function portrait(src, opts = {}) {
    const boxW = opts.w ?? 900;
    const boxH = opts.h ?? Math.round((boxW * 1536) / 1024);
    const mask = MASKS[opts.mask ?? "oval"];
    /* mask lives on the box and clips its content, so a zoom on the img never
       drags the feathered edge along with it */
    const box = div("cutout", {
      position: "absolute",
      left: "50%",
      top: "50%",
      width: `${boxW}px`,
      height: `${boxH}px`,
      marginLeft: `${-boxW / 2}px`,
      marginTop: `${-boxH / 2}px`,
      overflow: "hidden",
      mixBlendMode: "screen",
      willChange: "transform",
      transformOrigin: "50% 80%",
      WebkitMaskImage: mask,
      maskImage: mask,
    });
    const img = document.createElement("img");
    img.src = src;
    img.decoding = "async";
    img.style.display = "block";
    img.style.opacity = String(opts.alpha ?? 1);
    img.style.filter = opts.filter ?? "none";
    if (opts.frame) {
      /* framed crop: draw the still at `scale` x the box width and put the
         image point (fx, fy) — fractions of the artwork — at the box centre.
         Predictable at any zoom, unlike transform-origin maths. */
      const { scale = 2, fx = 0.5, fy = 0.5 } = opts.frame;
      const w = scale * boxW;
      const h = (w * 1536) / 1024;
      Object.assign(img.style, {
        position: "absolute",
        width: `${w.toFixed(1)}px`,
        height: `${h.toFixed(1)}px`,
        left: `${(boxW / 2 - fx * w).toFixed(1)}px`,
        top: `${(boxH / 2 - fy * h).toFixed(1)}px`,
        maxWidth: "none",
      });
    } else {
      Object.assign(img.style, {
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: opts.pos ?? "50% 50%",
      });
    }
    box.appendChild(img);
    return { node: box, img };
  }

  /** Radial gold rays — the "hero has a halo" gag. Rotates, never pulses fast. */
  function rays(opts = {}) {
    const size = 2200;
    const root = document.createElementNS(NS, "svg");
    root.setAttribute("viewBox", `0 0 ${size} ${size}`);
    root.style.cssText = `position:absolute;left:50%;top:50%;width:${size}px;height:${size}px;margin-left:${-size / 2}px;margin-top:${-size / 2}px;overflow:visible;pointer-events:none`;
    const c = size / 2;
    const n = opts.count ?? 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const spread = Math.PI / (n * 2.6);
      const r0 = size * 0.16;
      const r1 = size * (0.34 + 0.16 * B.rand(i + 3));
      const p = document.createElementNS(NS, "path");
      const d = `M ${c + Math.cos(a - spread) * r0} ${c + Math.sin(a - spread) * r0} L ${c + Math.cos(a) * r1} ${c + Math.sin(a) * r1} L ${c + Math.cos(a + spread) * r0} ${c + Math.sin(a + spread) * r0} Z`;
      p.setAttribute("d", d);
      p.setAttribute("fill", opts.color ?? GOLD);
      p.setAttribute("opacity", String((opts.opacity ?? 0.1) * (0.55 + 0.45 * B.rand(i + 11))));
      root.appendChild(p);
    }
    return { node: root, spin: opts.spin ?? 1.6 };
  }

  /** Comic halftone dots in a wedge — sits behind an impact. */
  function halftone(opts = {}) {
    const w = opts.w ?? 1080;
    const h = opts.h ?? 1200;
    const root = document.createElementNS(NS, "svg");
    root.setAttribute("viewBox", `0 0 ${w} ${h}`);
    root.setAttribute("width", String(w));
    root.setAttribute("height", String(h));
    root.style.cssText = `position:absolute;left:50%;top:50%;width:${w}px;height:${h}px;margin-left:${-w / 2}px;margin-top:${-h / 2}px;pointer-events:none`;
    const step = opts.step ?? 34;
    const g = document.createElementNS(NS, "g");
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const dx = (x - w / 2) / (w / 2);
        const dy = (y - h / 2) / (h / 2);
        const r = Math.sqrt(dx * dx + dy * dy);
        const rad = Math.max(0, (0.92 - r) * step * 0.42);
        if (rad < 0.6) continue;
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", String(x + (y / step) % 2 ? x + step / 2 : x));
        c.setAttribute("cy", String(y));
        c.setAttribute("r", rad.toFixed(2));
        c.setAttribute("fill", opts.color ?? ORANGE);
        g.appendChild(c);
      }
    }
    root.appendChild(g);
    return { node: root };
  }

  /** A stack of ranked plates. Returns plates for independent animation. */
  function board(rows) {
    const wrap = div("board", {
      position: "absolute",
      left: "50%",
      top: "470px",
      width: "860px",
      marginLeft: "-430px",
      display: "flex",
      flexDirection: "column",
      gap: "26px",
    });
    const plates = rows.map((row, i) => {
      const plate = div("plate", {
        position: "relative",
        height: `${row.h ?? 150}px`,
        display: "flex",
        alignItems: "center",
        gap: "26px",
        padding: "0 34px",
        border: `3px solid ${row.color ?? GOLD}`,
        borderRadius: "10px",
        background: "rgba(10,10,10,0.86)",
        boxShadow: `0 0 40px rgba(212,175,55,0.12), inset 0 0 60px rgba(212,175,55,0.06)`,
        overflow: "hidden",
        willChange: "transform, opacity",
      });
      const num = div("plate-num", {
        font: "400 86px/1 Anton, sans-serif",
        color: row.color ?? GOLD,
        opacity: "0.85",
        minWidth: "92px",
      });
      num.textContent = row.num;
      const label = div("plate-label", {
        font: "800 34px/1.1 Inter, sans-serif",
        letterSpacing: "2px",
        color: BONE,
        opacity: "0.9",
        flex: "1",
      });
      label.textContent = row.label;
      const tag = div("plate-tag", {
        font: "800 24px/1 Inter, sans-serif",
        letterSpacing: "4px",
        color: "rgba(245,245,240,0.5)",
      });
      tag.textContent = row.tag;
      plate.append(num, label, tag);
      wrap.appendChild(plate);
      return { plate, num, label, tag };
    });
    return { node: wrap, plates };
  }

  /**
   * Ballistic rubble. N chunks thrown from (x,y) with deterministic seeds.
   * update(t) places them; before `at` they are invisible.
   */
  function rubble(opts = {}) {
    const n = opts.count ?? 16;
    const gap = 22;
    const node = div(null, {
      position: "absolute",
      inset: "-8%",
      pointerEvents: "none",
      overflow: "hidden",
    });
    const bits = [];
    for (let i = 0; i < n; i++) {
      const r = B.rand(i * 3.1 + 5);
      const r2 = B.rand(i * 7.7 + 1);
      const el = div(null, {
        position: "absolute",
        left: "50%",
        top: "50%",
        width: `${gap + r * 30}px`,
        height: `${gap + r2 * 26}px`,
        background: r > 0.9 ? ORANGE : r > 0.55 ? "#241c13" : "#141110",
        border: `2px solid rgba(212,175,55,${0.2 + r * 0.45})`,
        borderRadius: `${2 + r * 5}px`,
        willChange: "transform, opacity",
      });
      node.appendChild(el);
      const a = -Math.PI / 2 + (r - 0.5) * 2.5;
      const speed = 1400 + r2 * 1900;
      bits.push({ el, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 320, spin: (r2 - 0.5) * 900, size: 0.5 + r });
    }
    return {
      node,
      update(t) {
        const local = t - (opts.at ?? 0);
        if (local < 0) {
          node.style.opacity = "0";
          return;
        }
        node.style.opacity = "1";
        const g = 3400;
        for (const b of bits) {
          const x = b.vx * local;
          const y = b.vy * local + 0.5 * g * local * local;
          b.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(b.spin * local).toFixed(1)}deg) scale(${b.size.toFixed(2)})`;
          b.el.style.opacity = String(B.clamp(1 - local / 1.05));
        }
      },
    };
  }

  /** Expanding shockwave ring + a single white flash. */
  function shock(opts = {}) {
    const ring = div(null, {
      position: "absolute",
      left: "50%",
      top: "50%",
      width: "300px",
      height: "300px",
      marginLeft: "-150px",
      marginTop: "-150px",
      border: `7px solid ${opts.color ?? BONE}`,
      borderRadius: "50%",
      boxShadow: `0 0 90px ${opts.color ?? BONE}`,
      opacity: "0",
      willChange: "transform, opacity",
    });
    const flash = div(null, {
      position: "absolute",
      inset: 0,
      background: opts.flashColor ?? ORANGE,
      opacity: "0",
      mixBlendMode: "screen",
    });
    return {
      ring,
      flash,
      update(t) {
        const local = t - (opts.at ?? 0);
        if (local < 0) {
          ring.style.opacity = "0";
          flash.style.opacity = "0";
          return;
        }
        const k = B.clamp(local / (opts.dur ?? 0.55));
        ring.style.transform = `scale(${(0.2 + 2.1 * B.easeOutCubic(k)).toFixed(3)})`;
        ring.style.opacity = String((1 - k) * 0.7);
        flash.style.opacity = String(local < 0.11 ? 0.85 * (1 - local / 0.11) : 0);
      },
    };
  }


  /** Comic impact burst: a spiked star that snaps open and is gone in 0.35 s. */
  function burst(opts = {}) {
    const size = 980;
    const root = document.createElementNS(NS, "svg");
    root.setAttribute("viewBox", `0 0 ${size} ${size}`);
    root.style.cssText = `position:absolute;left:${opts.left ?? "50%"};top:${opts.top ?? "46%"};width:${size}px;height:${size}px;margin-left:${-size / 2}px;margin-top:${-size / 2}px;overflow:visible;pointer-events:none`;
    const c = size / 2;
    const spikes = opts.spikes ?? 15;
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const r = c * (i % 2 ? 0.3 + 0.08 * B.rand(i) : 0.86 + 0.12 * B.rand(i + 4));
      pts.push(`${c + Math.cos(a) * r} ${c + Math.sin(a) * r}`);
    }
    const star = document.createElementNS(NS, "polygon");
    star.setAttribute("points", pts.join(" "));
    star.setAttribute("fill", opts.fill ?? "rgba(245,245,240,0.1)");
    star.setAttribute("stroke", opts.color ?? BONE);
    star.setAttribute("stroke-width", String(opts.width ?? 7));
    star.setAttribute("stroke-linejoin", "round");
    root.appendChild(star);
    const ring = document.createElementNS(NS, "circle");
    ring.setAttribute("cx", String(c));
    ring.setAttribute("cy", String(c));
    ring.setAttribute("r", String(c * 0.34));
    ring.setAttribute("fill", "none");
    ring.setAttribute("stroke", opts.color ?? BONE);
    ring.setAttribute("stroke-width", "4");
    ring.setAttribute("opacity", "0.55");
    root.appendChild(ring);
    return {
      node: root,
      update(t) {
        const local = t - (opts.at ?? 0);
        if (local < 0) {
          root.style.opacity = "0";
          return;
        }
        const k = B.clamp(local / (opts.dur ?? 0.36));
        root.style.opacity = String((1 - k) ** 1.4);
        root.style.transform = `rotate(${(local * 90 * (opts.dir ?? 1)).toFixed(1)}deg) scale(${(0.3 + 0.72 * B.easeOutExpo(k)).toFixed(3)})`;
      },
    };
  }

  /** Comic dust puffs under a landing. */
  function puffs(opts = {}) {
    const node = div(null, { position: "absolute", left: "50%", top: "50%", pointerEvents: "none" });
    const n = opts.count ?? 5;
    const list = [];
    for (let i = 0; i < n; i++) {
      const r = B.rand(i * 5.3 + 2);
      const p = div(null, {
        position: "absolute",
        left: "-40px",
        top: "-40px",
        width: `${70 + r * 70}px`,
        height: `${70 + r * 70}px`,
        borderRadius: "50%",
        background: `radial-gradient(circle, rgba(245,245,240,0.5), rgba(245,245,240,0.06) 60%, transparent 72%)`,
        willChange: "transform, opacity",
      });
      node.appendChild(p);
      list.push({ p, dx: (r - 0.5) * (opts.spread ?? 520), dy: -(60 + r * 90), s: 0.5 + r });
    }
    return {
      node,
      update(t) {
        const local = t - (opts.at ?? 0);
        if (local < 0) {
          node.style.opacity = "0";
          return;
        }
        node.style.opacity = "1";
        for (const q of list) {
          const k = B.easeOutCubic(B.clamp(local / 0.7));
          q.p.style.transform = `translate3d(${(q.dx * k).toFixed(1)}px, ${(q.dy * k).toFixed(1)}px, 0) scale(${(0.4 + q.s * k).toFixed(2)})`;
          q.p.style.opacity = String((1 - B.clamp(local / 0.9)) * 0.85);
        }
      },
    };
  }

  /** Sweat drops that slide off a face. */
  function sweat(opts = {}) {
    const node = div(null, { position: "absolute", inset: 0, pointerEvents: "none" });
    const list = [];
    for (let i = 0; i < (opts.count ?? 4); i++) {
      const r = B.rand(i * 4.7 + 9);
      const d = div(null, {
        position: "absolute",
        left: `${(opts.x ?? 50) + (r - 0.5) * 30}%`,
        top: `${opts.y ?? 34}%`,
        width: "18px",
        height: "26px",
        borderRadius: "50% 50% 50% 50% / 34% 34% 66% 66%",
        background: "linear-gradient(180deg, rgba(245,245,240,0.95), rgba(245,245,240,0.3))",
        boxShadow: "0 0 16px rgba(245,245,240,0.5)",
        opacity: "0",
      });
      node.appendChild(d);
      list.push({ d, delay: (opts.at ?? 0) + i * 0.55 + r * 0.4, drift: (r - 0.5) * 50 });
    }
    return {
      node,
      update(t) {
        for (const s of list) {
          const local = t - s.delay;
          if (local < 0) {
            s.d.style.opacity = "0";
            continue;
          }
          const fall = B.clamp(local / 0.9);
          s.d.style.transform = `translate3d(${(s.drift * fall).toFixed(1)}px, ${(fall * 300).toFixed(1)}px, 0) scale(${(1 - fall * 0.4).toFixed(2)})`;
          s.d.style.opacity = String(Math.min(1, fall * 6) * (1 - B.clamp((fall - 0.6) / 0.4)));
        }
      },
    };
  }

  /** A crack line that draws itself, then holds. */
  function crack(points, opts = {}) {
    const root = document.createElementNS(NS, "svg");
    root.setAttribute("viewBox", "0 0 1080 1920");
    root.style.cssText = "position:absolute;inset:0;width:1080px;height:1920px;overflow:visible;pointer-events:none";
    const d = points.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
    const glowPath = document.createElementNS(NS, "path");
    const path = document.createElementNS(NS, "path");
    for (const [el, w, o] of [
      [glowPath, 16, 0.35],
      [path, 4, 1],
    ]) {
      el.setAttribute("d", d);
      el.setAttribute("fill", "none");
      el.setAttribute("stroke", opts.color ?? CRIMSON);
      el.setAttribute("stroke-width", String(w));
      el.setAttribute("stroke-linecap", "round");
      el.setAttribute("stroke-linejoin", "round");
      el.setAttribute("opacity", String(o));
      el.setAttribute("stroke-dasharray", "3000");
      el.setAttribute("stroke-dashoffset", "3000");
      root.appendChild(el);
    }
    return {
      node: root,
      update(t) {
        const k = B.easeOutCubic(B.clamp((t - (opts.at ?? 0)) / (opts.dur ?? 0.5)));
        for (const el of [glowPath, path]) el.setAttribute("stroke-dashoffset", String(3000 * (1 - k)));
      },
    };
  }

  /** A comic SFX word: outline + hard offset shadow, lives in its own rotated box. */
  function sfx(text, opts = {}) {
    const wrap = div("sfx", {
      position: "absolute",
      left: opts.x ?? "50%",
      top: opts.y ?? "50%",
      transformOrigin: "50% 50%",
      pointerEvents: "none",
      willChange: "transform, opacity",
      zIndex: "6",
    });
    const word = div(null, {
      font: `400 ${opts.size ?? 130}px/0.9 Anton, sans-serif`,
      letterSpacing: "2px",
      color: opts.color ?? ORANGE,
      textShadow: `6px 8px 0 rgba(10,10,10,0.95), -3px -3px 0 ${opts.edge ?? BONE}`,
      webkitTextStroke: `2px rgba(10,10,10,0.4)`,
      whiteSpace: "nowrap",
    });
    word.textContent = text;
    wrap.appendChild(word);
    return {
      node: wrap,
      update(t) {
        const local = t - (opts.at ?? 0);
        if (local < 0) {
          wrap.style.opacity = "0";
          return;
        }
        /* pop in with a two-beat wobble, then hold */
        const k = B.clamp(local / 0.24);
        const over = 1 + 0.5 * (1 - k) * (1 - k);
        const wob = Math.sin(local * 26) * 0.035 * Math.exp(-local * 3.2);
        wrap.style.opacity = String(B.clamp(local / 0.1));
        wrap.style.transform = `translate(-50%, -50%) rotate(${((opts.rot ?? -7) + wob * 40).toFixed(2)}deg) scale(${(k * over + wob).toFixed(3)})`;
      },
    };
  }

  window.Art = { portrait, rays, halftone, mandala, board, rubble, shock, burst, puffs, sweat, crack, sfx, div };
})();
