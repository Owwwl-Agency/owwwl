import { gsap } from "@/lib/gsap";

type Body = {
  el: HTMLElement;
  ox: number;
  oy: number;
  w: number;
  h: number;
  rad: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  tilt: number;
  sx: number;
  sy: number;
  restX: number;
  restY: number;
  restRot: number;
  peakX: number;
  peakY: number;
  peakRot: number;
  onPile: boolean;
};

type DropControl = {
  play: () => void;
  reverse: (onDone?: () => void) => void;
  progress: () => number;
  revealed: () => boolean;
  freeze: () => void;
  prepareSpread: () => void;
  setSpread: () => void;
  rewindSpread: (duration?: number) => void;
  settlePile: () => void;
  freezeSpread: () => void;
  timeScale: (value: number) => DropControl;
  pause: (at?: number) => void;
  kill: () => void;
};

const GRAVITY = 3000;
const REST = 0.12;
const FRICTION = 0.88;
const MAX_TILT = 34;
const ROLL_TILT = 62;

export function createLetterDrop(section: HTMLElement): DropControl {
  const next = section.querySelector<HTMLElement>("[data-copy-next]");
  const bar = section.querySelector<HTMLElement>("[data-coming-bar]");
  const chars = gsap.utils.toArray<HTMLElement>("[data-drop-char]", section);
  const box = section.getBoundingClientRect();
  const barBox = bar?.getBoundingClientRect();
  let barLeft = barBox ? barBox.left - box.left : box.width * 0.222;
  let barRight = barBox ? barBox.right - box.left : box.width * 0.778;
  let barTop = barBox ? barBox.top - box.top : box.height - 90;
  let prevL = barLeft;
  let prevR = barRight;
  let prevT = barTop;
  let origBarLeft = barLeft;
  let origBarRight = barRight;
  let origBarTop = barTop;
  let origMid = (barLeft + barRight) / 2;
  let pileMid = origMid;
  let peakBarLeft = barLeft;
  let peakBarRight = barRight;
  let peakBarTop = barTop;
  let barBottom = box.height;
  const ground = box.height - 4;

  const bodies: Body[] = chars.map((el) => {
    const rect = el.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(el).fontSize) || rect.height;
    const h = size * 0.9;
    const lift = Math.max(0, rect.height - h) * 0.65;
    el.style.zIndex = "2";
    return {
      el,
      ox: rect.left - box.left,
      oy: rect.top - box.top + lift,
      w: Math.max(rect.width, size * 0.42),
      h,
      rad: Math.max(12, rect.width * 0.62),
      x: 0,
      y: 0,
      vx: 0,
      vy: 20 + Math.random() * 24,
      rot: 0,
      vr: (Math.random() - 0.5) * 0.9,
      tilt: (Math.random() - 0.5) * 2 * MAX_TILT,
      sx: 0,
      sy: 0,
      restX: 0,
      restY: 0,
      restRot: 0,
      peakX: 0,
      peakY: 0,
      peakRot: 0,
      onPile: false,
    };
  });

  gsap.set(next, { autoAlpha: 0, y: 20, pointerEvents: "none" });

  let running = false;
  let reversing = false;
  let expanding = false;
  let collapsing = false;
  let pileSettled = false;
  let pileFrozen = false;
  let pileCalm = 0;
  let barLive = true;
  let stillFrames = 0;
  let flourished = false;
  let elapsed = 0;
  let done = 0;
  let scale = 1;
  const duration = 4.2;

  const tiltCap = () => (expanding ? ROLL_TILT : MAX_TILT);

  const apply = (body: Body) => {
    body.rot = gsap.utils.clamp(-tiltCap(), tiltCap(), body.rot);
    gsap.set(body.el, {
      x: body.x,
      y: body.y,
      rotation: body.rot,
    });
  };

  const freeze = () => {
    expanding = false;
    collapsing = false;
    running = false;
    gsap.ticker.remove(tick);
  };

  const syncBar = () => {
    if (!bar) return;
    const sectionBox = section.getBoundingClientRect();
    const now = bar.getBoundingClientRect();
    prevL = barLeft;
    prevR = barRight;
    prevT = barTop;
    barLeft = now.left - sectionBox.left;
    barRight = now.right - sectionBox.left;
    barTop = now.top - sectionBox.top;
    barBottom = now.bottom - sectionBox.top;
  };

  const startSim = () => {
    if (reversing) return;
    if (!running) {
      running = true;
      gsap.ticker.add(tick);
    }
  };

  const collapseU = () => {
    const peakW = peakBarRight - peakBarLeft;
    const origW = origBarRight - origBarLeft;
    const nowW = barRight - barLeft;
    const span = peakW - origW;
    if (Math.abs(span) < 1) return 0;
    return gsap.utils.clamp(0, 1, (nowW - origW) / span);
  };

  const prepareSpread = () => {
    expanding = true;
    collapsing = false;
    pileSettled = false;
    pileFrozen = false;
    pileCalm = 0;
    barLive = true;
    stillFrames = 0;
    flourished = false;
    reversing = false;
    syncBar();
    origBarLeft = barLeft;
    origBarRight = barRight;
    origBarTop = barTop;
    origMid = (barLeft + barRight) / 2;
    peakBarLeft = barLeft;
    peakBarRight = barRight;
    peakBarTop = barTop;
    for (const body of bodies) {
      gsap.killTweensOf(body.el);
      const cx = body.ox + body.x + body.w / 2;
      const bottom = body.oy + body.y + body.h;
      body.restX = body.x;
      body.restY = body.y;
      body.restRot = body.rot;
      body.peakX = body.x;
      body.peakY = body.y;
      body.peakRot = body.rot;
      body.onPile = cx > barLeft - 70 && cx < barRight + 70 && bottom <= barTop + 22;
      body.vx *= 0.35;
      body.vy *= 0.35;
      body.vr *= 0.35;
    }
    let pileSum = 0;
    let pileCount = 0;
    for (const body of bodies) {
      if (!body.onPile) continue;
      pileSum += body.ox + body.restX + body.w / 2;
      pileCount += 1;
    }
    pileMid = pileCount ? pileSum / pileCount : origMid;
    startSim();
  };

  const setSpread = () => {
    if (!expanding) prepareSpread();
  };

  const rewindSpread = () => {
    expanding = true;
    collapsing = true;
    pileSettled = false;
    pileFrozen = false;
    pileCalm = 0;
    flourished = false;
    reversing = false;
    syncBar();
    peakBarLeft = barLeft;
    peakBarRight = barRight;
    peakBarTop = barTop;
    for (const body of bodies) {
      body.peakX = body.x;
      body.peakY = body.y;
      body.peakRot = body.rot;
      body.vx = 0;
      body.vy = 0;
      body.vr = 0;
    }
    startSim();
  };

  const freezeSpread = () => {
    if (!expanding || collapsing) return;
    pileFrozen = true;
    pileSettled = true;
    running = false;
    gsap.ticker.remove(tick);
    for (const body of bodies) {
      body.vx = 0;
      body.vy = 0;
      body.vr = 0;
      apply(body);
    }
  };

  const settlePile = () => {
    expanding = false;
    collapsing = false;
    pileFrozen = false;
    running = false;
    gsap.ticker.remove(tick);
    for (const body of bodies) {
      gsap.killTweensOf(body.el);
      body.x = body.restX;
      body.y = body.restY;
      body.rot = body.restRot;
      body.vx = 0;
      body.vy = 0;
      body.vr = 0;
      apply(body);
    }
  };

  const nudgeFromBar = (dt: number) => {
    const inv = dt > 0.0001 ? 1 / dt : 0;
    const vL = (barLeft - prevL) * inv;
    const vR = (barRight - prevR) * inv;
    const vT = (barTop - prevT) * inv;
    const dW = barRight - barLeft - (prevR - prevL);
    const widening = dW > 0.35;
    const pileW = Math.max(120, origBarRight - origBarLeft);

    for (const body of bodies) {
      const left = body.ox + body.x;
      const right = left + body.w;
      const top = body.oy + body.y;
      const bottom = top + body.h;

      if (body.onPile) {
        const cx = left + body.w / 2;
        if (vT < 0 && bottom > barTop - 40) body.vy = Math.min(body.vy, vT);
        if (widening) {
          const dir = cx === pileMid ? 1 : Math.sign(cx - pileMid);
          body.x += ((cx - pileMid) / pileW) * dW * 0.45;
          body.vx += dir * 28 * dt;
          body.vr += dir * 0.6 * dt;
        }
        continue;
      }

      if (bottom <= barTop || top >= barBottom) continue;
      const cx0 = body.ox + body.restX + body.w / 2;

      if (cx0 <= origMid) {
        if (right > barLeft) {
          body.x += barLeft - right;
          if (vL < 0) body.vx = Math.min(body.vx, vL * 1.12);
          body.vr -= 2.2 + Math.abs(vL) * 0.004;
        }
      } else if (left < barRight) {
        body.x += barRight - left;
        if (vR > 0) body.vx = Math.max(body.vx, vR * 1.12);
        body.vr += 2.2 + Math.abs(vR) * 0.004;
      }
    }
  };

  const separateBar = (body: Body) => {
    const left = body.ox + body.x;
    const right = left + body.w;
    const top = body.oy + body.y;
    const bottom = top + body.h;
    if (right <= barLeft || left >= barRight || bottom <= barTop) return;
    if (expanding && top >= barBottom) return;

    const cx = left + body.w / 2;
    const overBar = cx > barLeft && cx < barRight;
    const keepOffTop = expanding && !body.onPile;

    if (overBar && !keepOffTop) {
      body.y += barTop - bottom;
      if (body.vy > 0) body.vy *= expanding ? -REST : -REST;
      body.vx *= FRICTION;
      if (!expanding && Math.abs(body.vy) < 30) body.vy = 0;
      if (expanding) body.vr += -body.vx * 0.05;
      return;
    }

    if (collapsing) return;

    const toLeft = keepOffTop ? body.ox + body.restX + body.w / 2 <= origMid : cx <= barLeft;
    if (toLeft) {
      body.x += barLeft - right;
      if (!expanding) body.vx = Math.min(0, body.vx);
      body.vr -= 2.4;
      return;
    }

    body.x += barRight - left;
    if (!expanding) body.vx = Math.max(0, body.vx);
    body.vr += 2.4;
  };

  const hitFloor = (body: Body) => {
    const left = body.ox + body.x;
    const right = left + body.w;
    const cx = left + body.w / 2;
    const onBar = !(expanding && !body.onPile) && cx > barLeft && cx < barRight;
    const floor = onBar ? barTop : ground;
    const bottom = body.oy + body.y + body.h;
    if (bottom <= floor) return;
    body.y += floor - bottom;
    if (body.vy > 0) body.vy *= -REST;
    body.vx *= FRICTION;
    if (!expanding && Math.abs(body.vy) < 30) body.vy = 0;
    if (expanding) body.vr += -body.vx * 0.05;
  };

  const collide = (a: Body, b: Body) => {
    if (expanding && a.onPile !== b.onPile) return;
    const ax = a.ox + a.x + a.w / 2;
    const ay = a.oy + a.y + a.h / 2;
    const bx = b.ox + b.x + b.w / 2;
    const by = b.oy + b.y + b.h / 2;
    const dx = bx - ax;
    const dy = by - ay;
    const min = a.rad + b.rad;
    const distSq = dx * dx + dy * dy;
    if (distSq > min * min || distSq < 0.0001) return;

    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = min - dist;
    a.x -= nx * overlap * 0.5;
    a.y -= ny * overlap * 0.5;
    b.x += nx * overlap * 0.5;
    b.y += ny * overlap * 0.5;

    const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rv >= 0) return;
    const impulse = -(1 + REST) * rv * 0.5;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
  };

  const tick = () => {
    if (!running || reversing) return;
    const dt = Math.min(0.032, gsap.ticker.deltaRatio(60) / 60) * scale;
    elapsed += dt;
    if (expanding) syncBar();
    if (expanding && !collapsing) {
      const dW = barRight - barLeft - (prevR - prevL);
      const dT = Math.abs(barTop - prevT);
      barLive = dW > 0.35 || dT > 0.35;
      if (!barLive) {
        if (!flourished) {
          flourished = true;
          for (const body of bodies) {
            if (!body.onPile) continue;
            const cx = body.ox + body.x + body.w / 2;
            const dir = cx === pileMid ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(cx - pileMid);
            body.vx += dir * (70 + Math.random() * 90);
            body.vy -= 50 + Math.random() * 80;
            body.vr += dir * (1.8 + Math.random() * 2.4);
            body.tilt = dir * (16 + Math.random() * 18);
          }
        }
        pileCalm += dt;
        const idle = bodies.every((b) => Math.abs(b.vx) < 16 && Math.abs(b.vy) < 28);
        stillFrames = idle ? stillFrames + dt : 0;
        if (stillFrames > 0.4 || pileCalm > 2.6) {
          freezeSpread();
          return;
        }
      } else {
        pileCalm = 0;
        stillFrames = 0;
        flourished = false;
      }
    }

    if (expanding && collapsing) {
      const u = collapseU();
      for (const body of bodies) {
        body.x = body.restX + (body.peakX - body.restX) * u;
        body.y = body.restY + (body.peakY - body.restY) * u;
        body.rot = body.restRot + (body.peakRot - body.restRot) * u;
        body.vx = 0;
        body.vy = 0;
        if (body.onPile) {
          const cx = body.ox + body.x + body.w / 2;
          const bottom = body.oy + body.y + body.h;
          if (cx > barLeft && cx < barRight && bottom > barTop) body.y += barTop - bottom;
        }
        apply(body);
      }
      return;
    }

    for (const body of bodies) {
      body.vy += GRAVITY * dt;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      if (expanding) {
        body.rot += (body.tilt - body.rot) * 2.1 * dt + body.vr * dt * 22;
        body.vr *= 0.985;
      } else {
        body.rot += (body.tilt - body.rot) * 1.8 * dt + body.vr * dt * 12;
        body.vr *= 0.98;
      }
      hitFloor(body);
      separateBar(body);
    }

    if (expanding && !collapsing) nudgeFromBar(dt);

    const n = bodies.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) collide(bodies[i], bodies[j]);
    }

    for (const body of bodies) {
      hitFloor(body);
      separateBar(body);
      apply(body);
    }

    if (elapsed > 0.55 && next && done < 1) {
      gsap.to(next, { autoAlpha: 1, y: 0, pointerEvents: "auto", duration: 0.85, ease: "power2.out", overwrite: true });
      done = 1;
    }

    if (!expanding) {
      const moving = bodies.some((body) => Math.abs(body.vy) > 18 || Math.abs(body.vx) > 18);
      if (elapsed > duration || (elapsed > 1.8 && !moving)) {
        running = false;
        gsap.ticker.remove(tick);
      }
    }
  };

  const play = () => {
    if (reversing) return;
    if (!running && elapsed < duration) {
      running = true;
      gsap.ticker.add(tick);
    }
  };

  const reverse = (onDone?: () => void) => {
    if (elapsed === 0 && !running) {
      onDone?.();
      return;
    }
    reversing = true;
    running = false;
    gsap.ticker.remove(tick);
    gsap.to(next, { autoAlpha: 0, y: 20, pointerEvents: "none", duration: 0.3, overwrite: true });
    gsap.to(chars, {
      x: 0,
      y: 0,
      rotation: 0,
      duration: 0.8,
      ease: "power3.inOut",
      onComplete: () => {
        elapsed = 0;
        done = 0;
        reversing = false;
        expanding = false;
        collapsing = false;
        for (const body of bodies) {
          body.x = 0;
          body.y = 0;
          body.sx = 0;
          body.sy = 0;
          body.vx = 0;
          body.vy = 20 + Math.random() * 24;
          body.rot = 0;
        }
        onDone?.();
      },
    });
  };

  return {
    play,
    reverse,
    progress: () => (reversing ? 0.5 : Math.min(1, elapsed / duration)),
    revealed: () => done >= 1 && !reversing,
    freeze,
    prepareSpread,
    setSpread,
    rewindSpread,
    settlePile,
    freezeSpread,
    timeScale(value: number) {
      scale = value;
      return this;
    },
    pause(at?: number) {
      running = false;
      gsap.ticker.remove(tick);
      if (at === 0) {
        elapsed = 0;
        done = 0;
        expanding = false;
        collapsing = false;
        gsap.set(chars, { x: 0, y: 0, rotation: 0 });
        gsap.set(next, { autoAlpha: 0, y: 20, pointerEvents: "none" });
      }
    },
    kill() {
      running = false;
      gsap.ticker.remove(tick);
      gsap.killTweensOf(chars);
      gsap.killTweensOf(next);
    },
  };
}
