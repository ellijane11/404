(() => {
  const W = 1600, H = 900;       // size of one wall
  const FACES = ["the stairs", "the brick corner", "the back wall", "the carving wall"];
  const PANORAMA = W * FACES.length;

  const canvas = document.getElementById("room");
  const ctx = canvas.getContext("2d");
  const strikeBtn = document.getElementById("strike");
  const soundBtn = document.getElementById("sound");
  const statusEl = document.getElementById("status");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mod = (v, m) => ((v % m) + m) % m;

  /* ---------- Where you are and how you got here ---------- */
  const path = location.pathname.length > 40 ? location.pathname.slice(0, 39) + "…" : location.pathname;
  document.getElementById("path").textContent = path;
  let reason = "You may have typed the address or used an old bookmark.";
  try {
    if (document.referrer) {
      reason = new URL(document.referrer).origin === location.origin
        ? "A link on this site seems to be broken."
        : "A link from another website may have led you here.";
    }
  } catch { /* keep the default */ }
  document.getElementById("reason").textContent = reason;

  // Visit count stays in this browser only
  let visits = 1;
  try {
    visits = (Number(localStorage.getItem("cellar-visits")) || 0) + 1;
    localStorage.setItem("cellar-visits", visits);
  } catch { /* storage blocked */ }

  // Earlier wrong addresses, also kept only in this browser
  let past = [];
  try {
    const saved = JSON.parse(localStorage.getItem("cellar-paths"));
    if (Array.isArray(saved)) past = saved.filter((e) => e && typeof e.p === "string");
  } catch { /* nothing saved */ }
  const before = past.find((e) => e.p === path);
  const trail = past.filter((e) => e.p !== path);
  trail.push({ p: path, n: (before ? Number(before.n) || 1 : 0) + 1 });
  try { localStorage.setItem("cellar-paths", JSON.stringify(trail.slice(-9))); } catch { /* storage blocked */ }
  const earlier = trail.slice(0, -1).reverse().slice(0, 8);
  const earlierSlots = [[0, 590, 355], [0, 850, 125], [1, 560, 540], [1, 1030, 590], [1, 560, 170], [2, 520, 175], [2, 1000, 500], [2, 330, 500]];

  /* ---------- The walls: real events ---------- */
  const incidents = [
    ["ROANOKE, 1590", "A supply voyage returned. More than a hundred settlers were gone. One word was carved: CROATOAN."],
    ["MARY CELESTE, 1872", "Found adrift in the Atlantic. All ten people aboard were missing. They were never found."],
    ["FLANNAN ISLES, 1900", "Three keepers vanished from a Scottish lighthouse. They were never found."],
    ["FLIGHT 19, 1945", "Five US Navy bombers and 14 airmen left Florida on a training flight. They were never found."],
    ["STRASBOURG, 1518", "A woman began dancing in the street and could not stop. Within weeks, dozens had joined her."],
    ["FRANKLIN EXPEDITION, 1845", "Two ships and 129 men sailed for the Arctic. Not one of the men came home."],
    ["SS WARATAH, 1909", "She left Durban with 211 people aboard and vanished. The wreck has never been found."],
    ["USS CYCLOPS, 1918", "A US Navy ship with 306 aboard disappeared without a distress call. No wreck was found."],
    ["AMELIA EARHART, 1937", "Her radio said: “We are on the line 157 337.” The aircraft was never found."],
    ["CHICAGO, 1987", "A masked stranger hijacked two television broadcasts. Nobody has ever been identified."],
  ].sort(() => Math.random() - 0.5);

  // Where the papers hang: [wall, x, y]
  const slots = [
    [0, 720, 475], [0, 1040, 250],
    [1, 330, 330], [1, 760, 440], [1, 1220, 310], [1, 1320, 640],
    [2, 300, 340], [2, 760, 300], [2, 1250, 350], [2, 610, 630],
  ];
  const clippings = incidents.map(([title, text], i) => ({
    title, text, read: false, paper: i,
    wall: slots[i][0], x: slots[i][1] + rand(-18, 18), y: slots[i][2] + rand(-15, 15), angle: rand(-0.06, 0.06),
  }));
  clippings.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = `${c.title}. ${c.text}`;
    document.getElementById("clippings").append(li);
  });

  // Scrawled words, each taken from one of the events: [wall, x, y, size, text, colour]
  const dark = "rgba(35,10,6,.85)", chalk = "rgba(225,212,190,.8)";
  const writing = [
    [1, 760, 720, 74, "CROATOAN", chalk],
    [1, 330, 640, 40, "NO DISTRESS CALL", chalk],
    [1, 1060, 160, 54, "CRO", chalk],
    [2, 1130, 640, 46, "WE ARE ON THE LINE 157 337", chalk],
    [2, 300, 640, 40, "11 JUNE 1847", chalk],
    [2, 1220, 175, 62, "NEVER FOUND", chalk],
  ];
  const scratch = { x: rand(660, 740), y: 625, angle: rand(-0.04, 0.04) };

  /* ---------- The carving wall: a guestbook kept in this browser ---------- */
  // Each mark is either freehand strokes (points on a 1000 x 500 surface) or typed words
  const validMark = (m) => m && (typeof m.t === "string" ||
    (Array.isArray(m.s) && m.s.every((line) => Array.isArray(line) && line.every((p) => Array.isArray(p) && p.every(Number.isFinite)))));
  let carvings = [];
  try {
    const saved = JSON.parse(localStorage.getItem("cellar-carvings"));
    if (Array.isArray(saved)) carvings = saved.map((m) => (typeof m === "string" ? { t: m } : m)).filter(validMark).slice(-6);
  } catch { /* nothing carved yet */ }

  // A gouge in plaster: a dark edge with pale dust inside it
  function groove(g, lines, width) {
    g.lineCap = "round";
    g.lineJoin = "round";
    [[3, width * 1.5, "rgba(0,0,0,.85)"], [0, width, "rgba(232,218,192,.92)"], [-1, width * 0.3, "rgba(255,250,235,.7)"]]
      .forEach(([shift, thick, colour]) => {
        g.strokeStyle = colour;
        g.lineWidth = thick;
        lines.forEach((line) => {
          g.beginPath();
          line.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x + shift, y + shift));
          if (line.length === 1) g.lineTo(line[0][0] + shift + 0.5, line[0][1] + shift);
          g.stroke();
        });
      });
  }

  function scratched(g, text, x, y, size, room) {
    g.textAlign = "center";
    g.font = `italic bold ${size}px "Segoe Print", "Bradley Hand", cursive`;
    g.fillStyle = "rgba(0,0,0,.9)";
    g.fillText(text, x + 3, y + 3, room);
    g.fillStyle = "rgba(232,218,192,.92)";
    g.fillText(text, x, y, room);
  }

  // The message wall holds every mark, in two tidy columns
  function drawCarvings() {
    scratched(ctx, "LEAVE YOUR MARK", 800, 165, 54, 620);
    carvings.forEach((mark, n) => {
      ctx.save();
      ctx.translate(n % 2 ? 995 : 605, 280 + Math.floor(n / 2) * 185 + (n % 2) * 14);
      ctx.rotate(((n % 5) - 2) * 0.022);
      if (mark.s) {
        ctx.scale(0.36, 0.36);
        ctx.translate(-500, -250);
        groove(ctx, mark.s, 11);
      } else scratched(ctx, mark.t, 0, 12, 38, 350);
      if (mark.r === 1) {
        ctx.textAlign = "center";
        ctx.font = 'italic bold 34px "Segoe Print", "Bradley Hand", cursive';
        ctx.fillStyle = "rgba(0,0,0,.9)";
        ctx.fillText("behind you", 29, 77);
        ctx.fillStyle = "rgba(205,70,55,.95)";
        ctx.fillText("behind you", 26, 74);
      }
      ctx.restore();
    });
  }

  /* ---------- Images (green backgrounds are removed here) ---------- */
  const art = { figures: [] };

  function load(name) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = `/images/${name}.webp`;
    });
  }

  function blank(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  // Covers the generator's corner logo with neighbouring texture. Positions are for a picture refW wide.
  function heal(img, x, y, dx, dy, refW = 1376) {
    if (!img) return null;
    const c = blank(img.width, img.height);
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    const k = img.width / refW, r = Math.round(42 * k);
    const patch = blank(r * 2, r * 2);
    const p = patch.getContext("2d");
    p.drawImage(c, (x + dx) * k - r, (y + dy) * k - r, r * 2, r * 2, 0, 0, r * 2, r * 2);
    p.globalCompositeOperation = "destination-in";
    const soft = p.createRadialGradient(r, r, r * 0.68, r, r, r);
    soft.addColorStop(0, "rgba(0,0,0,1)");
    soft.addColorStop(1, "rgba(0,0,0,0)");
    p.fillStyle = soft;
    p.fillRect(0, 0, r * 2, r * 2);
    g.drawImage(patch, x * k - r, y * k - r);
    return c;
  }

  // The hand as a flame would light it: warm near the match, lost in blue shadow further down
  function litHand(sprite, tipX) {
    const c = shade(sprite, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0)"]]);
    const g = c.getContext("2d");
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "rgba(95,42,6,.38)"; // old sepia cast
    g.fillRect(0, 0, c.width, c.height);
    const glow = g.createRadialGradient(c.width * tipX, c.height * 0.1, 0, c.width * tipX, c.height * 0.1, c.height * 0.85);
    [[0, "rgba(60,22,0,.12)"], [0.28, "rgba(48,16,0,.48)"], [0.5, "rgba(22,7,2,.7)"], [0.75, "rgba(6,6,14,.88)"], [1, "rgba(1,3,10,.97)"]]
      .forEach(([at, colour]) => glow.addColorStop(at, colour));
    g.fillStyle = glow;
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = "destination-out";
    const fade = g.createLinearGradient(0, c.height * 0.7, 0, c.height);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = fade;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // Turns a flat cut-out into a soft patch of darkness, and remembers where its eyes are
  function ghost(shape, index) {
    const w = shape.body.width, h = shape.body.height, pad = 50;
    const flat = blank(w + pad * 2, h + pad * 2);
    const f = flat.getContext("2d");
    f.drawImage(shape.body, pad, pad);
    f.globalCompositeOperation = "source-in";
    f.fillStyle = "#010209";
    f.fillRect(0, 0, flat.width, flat.height);
    const soften = (k) => {
      const small = blank(Math.ceil(flat.width / k), Math.ceil(flat.height / k));
      small.getContext("2d").drawImage(flat, 0, 0, small.width, small.height);
      return small;
    };
    const c = blank(flat.width, flat.height);
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.globalAlpha = 0.6;
    g.drawImage(soften(18), -c.width * 0.03, -c.height * 0.02, c.width * 1.06, c.height * 1.03);
    g.globalAlpha = 0.88;
    g.drawImage(soften(5), 0, 0, c.width, c.height);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-out";
    const fade = (x0, y0, x1, y1, end) => {
      const grad = g.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, `rgba(0,0,0,${end})`);
      g.fillStyle = grad;
      g.fillRect(0, 0, c.width, c.height);
    };
    fade(0, c.height * 0.55, 0, c.height, 0.85); // legs sink into the floor
    if (index === 4) fade(c.width * 0.65, 0, c.width * 0.9, 0, 1); // this pose is cropped on the right

    const bright = shape.eyes.getContext("2d").getImageData(0, 0, w, h).data;
    const dots = [];
    for (let i = 3; i < bright.length; i += 4) if (bright[i] > 150) dots.push([((i - 3) / 4) % w, Math.floor((i - 3) / 4 / w)]);
    const middle = dots.reduce((sum, d) => sum + d[0], 0) / (dots.length || 1);
    const eyes = [dots.filter((d) => d[0] < middle), dots.filter((d) => d[0] >= middle)]
      .filter((side) => side.length)
      .map((side) => [0, 1].map((k) => side.reduce((sum, d) => sum + d[k], 0) / side.length));
    return { img: c, w, h, pad, eyes };
  }

  function removeGreen(img) {
    const c = blank(img.width, img.height);
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height);
    const p = data.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], gr = p[i + 1], b = p[i + 2];
      if (gr > 80 && gr > r * 1.3 && gr > b * 1.3) p[i + 3] = 0;
      else if (gr > r && gr > b) p[i + 1] = Math.max(r, b); // remove green fringe
    }
    g.putImageData(data, 0, 0);
    return c;
  }

  // Cuts a keyed image into its separate shapes, dropping small specks
  function shapes(source, minArea) {
    const w = source.width, h = source.height;
    const pixels = source.getContext("2d").getImageData(0, 0, w, h).data;
    const label = new Int32Array(w * h);
    const stack = new Int32Array(w * h);
    const found = [];
    let id = 0;
    for (let start = 0; start < w * h; start++) {
      if (label[start] || pixels[start * 4 + 3] < 40) continue;
      label[start] = ++id;
      let top = 0, area = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, tipX = 0;
      stack[top++] = start;
      while (top) {
        const at = stack[--top], x = at % w, y = (at / w) | 0;
        area++;
        if (y < y0) { y0 = y; tipX = x; }
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
        for (const n of [x > 0 ? at - 1 : -1, x < w - 1 ? at + 1 : -1, at - w, at + w]) {
          if (n >= 0 && n < w * h && !label[n] && pixels[n * 4 + 3] >= 40) {
            label[n] = id;
            stack[top++] = n;
          }
        }
      }
      if (area >= minArea) found.push({ id, area, x0, y0, x1, y1, tipX });
    }
    return found.map((s) => {
      const cw = s.x1 - s.x0 + 1, ch = s.y1 - s.y0 + 1;
      const body = blank(cw, ch), eyes = blank(cw, ch);
      const out = body.getContext("2d").createImageData(cw, ch);
      const glint = eyes.getContext("2d").createImageData(cw, ch);
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const from = (y + s.y0) * w + x + s.x0;
          if (label[from] !== s.id) continue;
          const j = (y * cw + x) * 4;
          for (let k = 0; k < 4; k++) out.data[j + k] = pixels[from * 4 + k];
          // bright pixels high on the body are the eyes
          if (y < ch * 0.45 && pixels[from * 4] > 150 && pixels[from * 4 + 2] > 150) {
            for (let k = 0; k < 4; k++) glint.data[j + k] = pixels[from * 4 + k];
          }
        }
      }
      body.getContext("2d").putImageData(out, 0, 0);
      eyes.getContext("2d").putImageData(glint, 0, 0);
      return { body, eyes, area: s.area, x: s.x0, tipX: (s.tipX - s.x0) / cw };
    });
  }

  // Paints shading over a sprite without touching its transparent parts
  function shade(sprite, stops, fadeFrom) {
    const c = blank(sprite.width, sprite.height);
    const g = c.getContext("2d");
    g.drawImage(sprite, 0, 0);
    g.globalCompositeOperation = "source-atop";
    const dim = g.createLinearGradient(0, 0, 0, c.height);
    stops.forEach(([at, colour]) => dim.addColorStop(at, colour));
    g.fillStyle = dim;
    g.fillRect(0, 0, c.width, c.height);
    if (fadeFrom) {
      g.globalCompositeOperation = "destination-out";
      const fade = g.createLinearGradient(0, c.height * fadeFrom, 0, c.height);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(1, "rgba(0,0,0,1)");
      g.fillStyle = fade;
      g.fillRect(0, 0, c.width, c.height);
    }
    return c;
  }

  // Splits the two-hands picture so the right hand can move to strike
  function splitHands(hands) {
    const part = (mode) => {
      const c = blank(hands.width, hands.height);
      const g = c.getContext("2d");
      g.drawImage(hands, 0, 0);
      g.globalCompositeOperation = mode;
      const sx = hands.width / 1376, sy = hands.height / 768;
      g.beginPath();
      [[695, 150], [1376, 150], [1376, 768], [900, 768], [780, 420], [780, 270], [740, 230], [695, 200]]
        .forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * sx, y * sy));
      g.fill();
      return c;
    };
    art.leftHand = part("destination-out");
    art.rightHand = part("destination-in");
  }

  async function prepare() {
    const names = ["room", "room-changed", "wall-corner", "wall-back", "papers", "hand-match", "hands-box", "figures"];
    const [room, changed, corner, back, papers, held, box, figures] = await Promise.all(names.map(load));
    art.walls = [room, corner, back].map((img) => heal(img, 1255, 648, img === room ? 88 : -92, 0));
    if (art.walls[2]) { // the fourth wall is the back wall, mirrored
      const flipped = blank(art.walls[2].width, art.walls[2].height);
      const g = flipped.getContext("2d");
      g.translate(flipped.width, 0);
      g.scale(-1, 1);
      g.drawImage(art.walls[2], 0, 0);
      art.walls.push(flipped);
    }
    art.changed = heal(changed, 1255, 648, 88, 0);
    if (papers) art.papers = shapes(removeGreen(heal(papers, 1288, 647, -90, 0, 1408)), 20000).map((s) => s.body);
    if (held) {
      const hand = shapes(removeGreen(heal(held, 1255, 648, -100, 0)), 5000).sort((a, b) => b.area - a.area)[0];
      if (hand) {
        art.held = litHand(hand.body, hand.tipX);
        art.tipX = hand.tipX;
      }
    }
    if (box) {
      const night = [[0, "rgba(5,11,32,.82)"], [0.6, "rgba(3,7,22,.87)"], [1, "rgba(0,1,8,.97)"]];
      splitHands(shade(removeGreen(heal(box, 1255, 648, -36, -74)), night, 0.78));
    }
    if (figures) art.figures = shapes(removeGreen(figures), 4000).sort((a, b) => a.x - b.x).map(ghost);
  }

  /* ---------- State ---------- */
  const match = { lit: false, age: 0, life: 20, ember: 0, striking: -1, ok: true };
  const light = { x: 0, y: 0, tx: 0, ty: 0 };
  const lean = { open: false, k: 0, clip: null };
  const door = { taps: 0, last: 0, eyes: 0, waiting: false };
  // Some wrong addresses are the right ones
  const onPurpose = ["/basement", "/croatoan"].includes(location.pathname.toLowerCase().replace(/\/+$/, ""));
  const upstairs = document.getElementById("upstairs");
  const reading = document.getElementById("reading");
  const figure = { fade: 0, leaving: false, here: false, x: 0, y: 830, scale: 0.8, pose: 0, flip: 1, seen: 0, move: 0, drift: 0 };
  let struck = 0, sinceFigure = 0, lastFailed = false, gutter = 0, time = 0, changed = false;
  let vw = 0, vh = 0, scale = 1, cam = 0, turning = 0, face = 0, ready = false;

  function say(text) {
    statusEl.textContent = text;
    clearTimeout(say.timer);
    say.timer = setTimeout(() => { statusEl.textContent = ""; }, 9000);
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const centre = vw ? cam + vw / scale / 2 : null;
    vw = innerWidth;
    vh = innerHeight;
    canvas.width = vw * dpr;
    canvas.height = vh * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.max(vw / W, vh / H);
    // Start with the stairs in view
    cam = centre === null ? Math.max(0, (vw < 600 ? 1260 : 1500) - vw / scale) : centre - vw / scale / 2;
    light.x = light.tx = vw / 2;
    light.y = light.ty = vh * 0.46;
  }

  const viewWidth = () => vw / scale;
  const top = () => (vh - H * scale) / 2;
  // Horizontal position of a point in the room, measured from the left of the screen
  const across = (x) => mod(x - cam - viewWidth() / 2 + PANORAMA / 2, PANORAMA) - PANORAMA / 2 + viewWidth() / 2;
  const lightInRoom = () => ({ x: mod(cam + light.x / scale, PANORAMA), y: (light.y - top()) / scale });
  const gap = (a, b) => mod(a - b + PANORAMA / 2, PANORAMA) - PANORAMA / 2;
  const panOf = (x) => clamp((across(x) / viewWidth()) * 2 - 1, -1, 1);

  /* ---------- The figure ---------- */
  function placeFigure() {
    const at = lightInRoom();
    const nearby = Math.random() < 0.7; // usually somewhere you can find it
    for (let i = 0; i < 20; i++) {
      figure.x = mod(nearby ? cam + rand(-200, viewWidth() + 200) : rand(0, PANORAMA), PANORAMA);
      if (Math.abs(gap(figure.x, at.x)) > 340) break;
    }
    figure.pose = Math.floor(Math.random() * Math.max(1, art.figures.length));
    figure.scale = Math.min(1.28, 1.08 + struck * 0.025) * rand(0.97, 1.05); // adult height, nearer over time
    figure.y = 875;
    figure.fade = 0;
    figure.leaving = false;
    figure.flip = Math.random() < 0.5 ? -1 : 1;
    figure.drift = rand(25, 60) * (Math.random() < 0.5 ? -1 : 1);
    figure.move = rand(3, 6);
    figure.seen = 0;
    figure.here = true;
  }

  /* ---------- The match ---------- */
  function strike() {
    if (!ready || match.lit || match.striking >= 0) return;
    match.ok = !(struck > 0 && !lastFailed && Math.random() < 0.18);
    lastFailed = !match.ok;
    match.striking = 0;
    match.ember = 0;
    strikeBtn.disabled = true;
    Sound.strike(match.ok);
  }

  function ignite() {
    match.striking = -1;
    if (!match.ok) {
      strikeBtn.disabled = false;
      say("The match scrapes and fails. Try again.");
      return;
    }
    struck++;
    match.lit = true;
    match.age = 0;
    match.life = rand(18, 25);

    figure.here = false;
    // Never on the first match, then often, and at least every third
    if (struck > 1 && (Math.random() < 0.55 || sinceFigure >= 2)) {
      placeFigure();
      sinceFigure = 0;
      if (Math.random() < 0.6) setTimeout(() => Sound.event(pick(["creak", "breath", "steps"]), panOf(figure.x)), rand(900, 3500));
    } else {
      sinceFigure++;
    }
    if (struck >= 3) changed = Math.random() < Math.min(0.85, 0.25 + struck * 0.1);
    say(struck === 1 ? "The match catches." : "Another match. Something may have moved.");
    if (struck === 1 && onPurpose) say("Carved on the wall: you came here on purpose.");
    if (struck === 13) say("Every wall asks: still here?");
    answerCarvings();
  }

  function die() {
    match.lit = false;
    lean.open = false;
    match.ember = 1.4;
    strikeBtn.disabled = false;
    Sound.out();
    // Now and then it is standing right there as the light goes
    if (struck > 2 && Math.random() < 0.18) {
      const at = lightInRoom();
      placeFigure();
      figure.x = mod(at.x + rand(-60, 60), PANORAMA);
      figure.pose = 0;
      figure.scale = 1.65;
      figure.y = 1130;
      figure.fade = 1;
      say("The match dies. Something was very close.");
    } else {
      figure.here = false;
      say("Dark. Something is breathing. Strike another match.");
    }
    setTimeout(() => Sound.event("earBreath", Math.random() < 0.5 ? -0.95 : 0.95), 700);
  }

  /* ---------- Drawing the room ---------- */
  function wrap(text, y, width, line) {
    let row = "";
    for (const word of text.split(" ")) {
      if (ctx.measureText(row + word).width > width && row) {
        ctx.fillText(row.trim(), 0, y);
        row = "";
        y += line;
      }
      row += word + " ";
    }
    ctx.fillText(row.trim(), 0, y);
  }

  function drawClipping(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    ctx.scale(0.5, 0.5);
    const sheet = art.papers?.[c.paper % art.papers.length];
    ctx.shadowColor = "rgba(0,0,0,.7)";
    ctx.shadowBlur = 12;
    if (sheet) ctx.drawImage(sheet, -210, -150, 420, 300);
    else { ctx.fillStyle = "#d9c9a3"; ctx.fillRect(-200, -145, 400, 290); }
    ctx.shadowBlur = 0;
    const wash = ctx.createRadialGradient(0, 0, 40, 0, 0, 180);
    wash.addColorStop(0, "rgba(232,220,194,.6)");
    wash.addColorStop(1, "rgba(232,220,194,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(-190, -140, 380, 280);
    ctx.fillStyle = "#2a1a10"; // nail
    ctx.beginPath();
    ctx.arc(0, -130, 8, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#160c06";
    ctx.textAlign = "center";
    ctx.font = "bold 32px Georgia, serif";
    ctx.fillText(c.title, 0, -74, 330);
    ctx.font = "27px Georgia, serif";
    wrap(c.text, -32, 320, 34);
    ctx.restore();
  }

  function scrawl(x, y, size, text, colour, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.textAlign = "center";
    ctx.fillStyle = colour;
    ctx.font = `italic bold ${size}px "Segoe Print", "Bradley Hand", cursive`;
    ctx.fillText(text, 0, 0, 620);
    ctx.restore();
  }

  function drawWall(i) {
    const photo = (i === 0 && changed && art.changed) || art.walls?.[i];
    if (photo) ctx.drawImage(photo, 0, 0, W + 2, H);
    else { ctx.fillStyle = "#6d5c49"; ctx.fillRect(0, 0, W + 2, H); }
    writing.forEach(([wall, x, y, size, text, colour], n) => {
      if (wall === i) scrawl(x, y, size, text, colour, ((n % 3) - 1) * 0.05);
    });
    // Every other wrong address you have tried, scratched where there is room
    earlier.forEach((e, n) => {
      const [wall, x, y] = earlierSlots[n];
      if (wall !== i) return;
      const text = e.n > 1 ? `${e.p}  ×${e.n}` : e.p;
      scrawl(x + 2, y + 2, 30, text, i ? "rgba(0,0,0,.9)" : "rgba(240,225,200,.55)", ((n % 3) - 1) * 0.07);
      scrawl(x, y, 30, text, i ? chalk : dark, ((n % 3) - 1) * 0.07);
    });
    if (i === 0) {
      scrawl(scratch.x, scratch.y, 40, path, dark, scratch.angle);
      // One tally mark for every visit
      const marks = Math.min(visits, 75);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      for (let m = 0; m < marks; m++) {
        const x = scratch.x - 160 + (m % 25) * 13, y = scratch.y + 18 + Math.floor(m / 25) * 38;
        ctx.beginPath();
        if (m % 5 === 4) { ctx.moveTo(x - 47, y + 24); ctx.lineTo(x + 4, y + 4); }
        else { ctx.moveTo(x, y); ctx.lineTo(x + 2, y + 30); }
        ctx.stroke();
      }
      scrawl(scratch.x + 205, scratch.y + 44, 34, String(visits), dark, 0.05);
    }
    clippings.forEach((c) => { if (c.wall === i) drawClipping(c); });
    if (i === 3) drawCarvings();
    if (i === 0 && onPurpose) scrawl(760, 578, 34, "you came here on purpose", "rgba(120,16,10,.95)", -0.03);
    if (match.lit && struck === 13) scrawl(800, 440, 150, "STILL HERE?", "rgba(150,18,12,.92)", (i % 2 ? 1 : -1) * 0.05);
  }

  function figureTransform() {
    const breathe = calm.matches ? 1 : 1 + Math.sin(time * 1.7) * 0.008;
    ctx.translate(across(figure.x) * scale, top() + figure.y * scale);
    ctx.scale(scale * figure.flip * figure.scale, scale * figure.scale * breathe);
  }

  function drawFigure() {
    const g = art.figures[figure.pose];
    if (!g) return;
    ctx.save();
    figureTransform();
    ctx.globalAlpha = figure.fade * 0.9; // the wall shows faintly through it
    ctx.drawImage(g.img, -g.w / 2 - g.pad, -g.h - g.pad);
    ctx.restore();
  }

  function drawEyes(strength) {
    const g = art.figures[figure.pose];
    if (!g || (!calm.matches && Math.sin(time * 0.9) > 0.975)) return; // it blinks
    ctx.save();
    figureTransform();
    ctx.globalCompositeOperation = "lighter";
    g.eyes.forEach(([x, y]) => {
      const ex = x - g.w / 2, ey = y - g.h;
      const glint = ctx.createRadialGradient(ex, ey, 0, ex, ey, 11);
      glint.addColorStop(0, `rgba(220,235,255,${strength * figure.fade})`);
      glint.addColorStop(0.3, `rgba(150,185,240,${strength * figure.fade * 0.45})`);
      glint.addColorStop(1, "rgba(80,120,200,0)");
      ctx.fillStyle = glint;
      ctx.fillRect(ex - 11, ey - 11, 22, 22);
    });
    ctx.restore();
  }

  function drawScene() {
    FACES.forEach((_, i) => {
      const x = (across(i * W + W / 2) - W / 2) * scale;
      if (x > vw || x + W * scale < 0) return;
      ctx.save();
      ctx.translate(x, top());
      ctx.scale(scale, scale);
      drawWall(i);
      ctx.restore();
    });
    // Deep shadow where two walls meet
    FACES.forEach((_, i) => {
      const x = across(i * W) * scale, half = 190 * scale;
      if (x < -half || x > vw + half) return;
      const g = ctx.createLinearGradient(x - half, 0, x + half, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, "rgba(1,3,9,.97)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - half, 0, half * 2, vh);
    });
    if (figure.here) drawFigure();
  }

  /* ---------- Hands, flame and darkness ---------- */
  function drawIdleHands() {
    if (!art.leftHand) return;
    const h = Math.min(vh * 0.56, vw * 0.66), w = h * (art.leftHand.width / art.leftHand.height);
    const lift = vw < 600 ? 115 : 0; // clear the buttons on phones
    const x = (vw - w) / 2, y = vh - h + 4 - lift + (calm.matches ? 0 : Math.sin(time * 1.4) * 3);
    let dx = 0, dy = 0;
    if (match.striking >= 0) { // the right hand drags the match along the box
      const t = match.striking / 0.6;
      const swing = t < 0.45 ? t / 0.45 : t < 0.75 ? 1 - ((t - 0.45) / 0.3) * 1.5 : -0.5;
      dx = -w * 0.07 * swing;
      dy = h * 0.14 * swing;
      if (t > 0.4) { // sparks
        const sx = x + w * 0.52, sy = y + h * 0.36;
        const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, w * 0.4);
        glow.addColorStop(0, match.ok ? "rgba(255,190,90,.8)" : "rgba(255,160,70,.35)");
        glow.addColorStop(1, "rgba(255,120,30,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, vw, vh);
        ctx.fillStyle = "#ffe2a0";
        for (let i = 0; i < 14; i++) ctx.fillRect(sx + rand(-45, 45), sy + rand(-35, 30), rand(1, 3), rand(1, 3));
      }
    }
    ctx.drawImage(art.leftHand, x, y, w, h);
    ctx.drawImage(art.rightHand, x + dx, y + dy, w, h);
  }

  function drawHeld() {
    if (!art.held) return;
    const h = Math.min(vh * 0.56, 520), w = h * (art.held.width / art.held.height);
    ctx.drawImage(art.held, light.x - w * art.tipX, light.y - 2, w, h);
  }

  function drawFlame(burn, flicker) {
    const x = light.x, y = light.y;
    const size = (0.55 + 0.45 * burn) * flicker;
    const lean = calm.matches ? 0 : Math.sin(time * 11) * 2.5;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(x, y - 20, 0, x, y - 20, 95 * size);
    halo.addColorStop(0, "rgba(255,170,60,.45)");
    halo.addColorStop(1, "rgba(255,100,20,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - 100, y - 120, 200, 200);
    [[16, 42, "rgba(255,120,20,.75)"], [10, 28, "rgba(255,200,80,.85)"], [5, 14, "rgba(255,250,225,.95)"]].forEach(([w, h, colour]) => {
      ctx.fillStyle = colour;
      ctx.shadowColor = colour;
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(x - w * size, y);
      ctx.quadraticCurveTo(x - w * size, y - h * size * 0.5, x + lean, y - h * size * 1.35);
      ctx.quadraticCurveTo(x + w * size, y - h * size * 0.5, x + w * size, y);
      ctx.quadraticCurveTo(x, y + w * size, x - w * size, y);
      ctx.fill();
    });
    ctx.restore();
  }

  function darkness(radius, strength) {
    // Warm the daylight photos so they look lit by a flame
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "rgb(240,168,104)";
    ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = "source-over";
    const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, radius);
    g.addColorStop(0, `rgba(0,0,0,${1 - strength * 0.9})`);
    g.addColorStop(0.45, `rgba(6,3,4,${1 - strength * 0.55})`);
    g.addColorStop(1, "rgba(1,3,9,1)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vw, vh);
  }

  // Old film: drained colour, blue shadows, vignette, scratches and grain
  function filmLook(lit) {
    ctx.save();
    ctx.globalCompositeOperation = "saturation";
    ctx.fillStyle = "rgba(128,128,128,.3)";
    ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "rgb(3,8,21)";
    ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = "source-over";
    const edge = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.hypot(vw, vh) / 2);
    edge.addColorStop(0, "rgba(1,3,10,0)");
    edge.addColorStop(1, "rgba(1,3,10,.8)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, vw, vh);
    if (!calm.matches) {
      if (Math.random() < 0.07) {
        ctx.fillStyle = "rgba(170,190,225,.14)";
        ctx.fillRect(rand(0, vw), 0, 1, vh);
        ctx.fillRect(rand(0, vw), rand(0, vh), 2, 2);
      }
      ctx.translate(-Math.random() * 160, -Math.random() * 160);
      ctx.fillStyle = grainPattern;
      ctx.globalAlpha = lit ? 0.6 : 0.22;
      ctx.fillRect(0, 0, vw + 160, vh + 160);
    }
    ctx.restore();
  }

  // The exit sign sits at the top of the stairs, and waits at the screen edge when you face away
  function placeExit() {
    const x = across(1405) * scale, half = upstairs.offsetWidth / 2;
    const under = document.querySelector("header").offsetHeight + 10;
    upstairs.style.right = "auto";
    upstairs.style.left = `${(lean.open ? vw - half - 12 : clamp(x, half + 12, vw - half - 12)) - half}px`;
    upstairs.style.top = `${lean.open || vw < 600 ? under : clamp(top() + 200 * scale, under, vh * 0.4)}px`;
    upstairs.dataset.dir = x > vw ? "right" : x < 0 ? "left" : "up";
  }

  /* ---------- Hidden things ---------- */
  function answerCarvings() {
    const waiting = carvings.filter((m) => m.r === 0);
    if (!waiting.length) return;
    waiting.forEach((m) => { m.r = 1; });
    try { localStorage.setItem("cellar-carvings", JSON.stringify(carvings)); } catch { /* storage blocked */ }
    say("Something is scratched under your words: behind you.");
    setTimeout(() => Sound.event("earBreath", -0.9), 1200);
  }

  const onDoor = (p) => p.x > 895 && p.x < 1140 && p.y > 415 && p.y < 765; // the small door, first wall

  function knockDoor() {
    if (door.waiting) return;
    if (performance.now() - door.last > 6000) door.taps = 0;
    door.last = performance.now();
    door.taps++;
    Sound.event("tap", panOf(1015));
    if (door.taps < 3) return say(door.taps === 1 ? "You knock on the small door." : "You knock again.");
    door.taps = 0;
    door.waiting = true;
    say("Silence.");
    setTimeout(() => {
      door.waiting = false;
      door.eyes = 6;
      Sound.event("slowKnock", panOf(1015));
      say("Three slow knocks answer from inside.");
    }, 2200);
  }

  function drawDoorEyes() {
    if (door.eyes <= 0 || lean.open) return;
    const strength = clamp(Math.min(door.eyes / 1.5, (6 - door.eyes) / 1.5), 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    [962, 996].forEach((wx) => {
      const x = across(wx) * scale, y = top() + 490 * scale, r = 13 * scale;
      const glint = ctx.createRadialGradient(x, y, 0, x, y, r);
      glint.addColorStop(0, `rgba(225,238,255,${strength})`);
      glint.addColorStop(0.35, `rgba(150,185,240,${strength * 0.5})`);
      glint.addColorStop(1, "rgba(80,120,200,0)");
      ctx.fillStyle = glint;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    ctx.restore();
  }

  /* ---------- Stepping closer to a paper ---------- */
  const paperAt = (point) => clippings.find((c) =>
    Math.abs(gap(point.x, c.wall * W + c.x)) < 115 && Math.abs(point.y - c.y) < 85);
  const paperWidth = () => Math.min(vw * 0.92, vh * 0.58, 580);

  function stepCloser(clip) {
    if (!clip) return say("Bring the flame to a paper, then tap it.");
    lean.open = true;
    lean.clip = clip;
    turning = 0;
    reading.textContent = `${clip.title}. ${clip.text}`;
    say("Tap again to step back.");
    Sound.event("shuffle", 0);
  }

  function stepBack() {
    lean.open = false;
    light.tx = vw / 2;
    light.ty = vh * 0.46;
  }

  const grain = blank(160, 160);
  (() => {
    const g = grain.getContext("2d");
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = `rgba(255,255,255,${rand(0.02, 0.1)})`;
      g.fillRect(rand(0, 160), rand(0, 160), 1, 1);
    }
  })();
  const grainPattern = ctx.createPattern(grain, "repeat");

  /* ---------- Main loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;
    door.eyes = Math.max(0, door.eyes - dt);
    const ease = calm.matches ? 1 : Math.min(1, dt * 9);
    light.x += (light.tx - light.x) * ease;
    light.y += (light.ty - light.y) * ease;

    ctx.fillStyle = "#01030a";
    ctx.fillRect(0, 0, vw, vh);

    const nearer = lean.open ? 1 : 0;
    lean.k = calm.matches ? nearer : lean.k + (nearer - lean.k) * Math.min(1, dt * 5);
    if (lean.open) { light.tx = vw / 2; light.ty = vh * 0.8; }
    if (figure.here) {
      figure.fade = clamp(figure.fade + dt * (figure.leaving ? -2.6 : 1.1), 0, 1);
      if (figure.leaving && figure.fade === 0) figure.here = false;
    }

    // Turn: push the flame to either edge, or use the turn buttons
    const edge = vw * 0.22;
    if (match.lit && !lean.open) {
      const push = light.x < edge ? -(edge - light.x) / edge : light.x > vw - edge ? (light.x - vw + edge) / edge : 0;
      cam += push * (calm.matches ? 420 : 700) * dt;
    }
    if (turning) {
      const step = calm.matches ? turning : turning * Math.min(1, dt * 4);
      cam += step;
      turning = Math.abs(turning - step) < 2 ? 0 : turning - step;
    }
    cam = mod(cam, PANORAMA);
    const looking = Math.floor(mod(cam + viewWidth() / 2, PANORAMA) / W);
    if (looking !== face) {
      face = looking;
      if (match.lit) say(`You are facing ${FACES[face]}.`);
    }

    if (match.lit) {
      if (!carveBox.open) match.age += dt; // the match waits while you carve
      const left = Math.max(0, match.life - match.age);
      const burn = Math.min(1, left / 7); // shrinks over the last seconds
      const flare = Math.min(1, match.age / 0.5);
      const flicker = calm.matches ? 1
        : 1 + Math.sin(time * 13) * 0.03 + Math.sin(time * 31) * 0.02 + (left < 4 ? rand(-0.09, 0.06) : rand(-0.015, 0.015));
      gutter = Math.max(0, gutter - dt * 0.9);
      const strength = Math.min(1, (0.35 + 0.65 * burn) * flare) * (1 - gutter * 0.75);
      const radius = Math.max(70, Math.min(470, Math.min(vw, vh) * 0.66) * (0.4 + 0.6 * burn) * flare * flicker);
      Sound.tension(1 - Math.min(1, left / 9));

      const at = lightInRoom();
      let eyes = 0;
      if (figure.here && !figure.leaving && !lean.open) {
        const sprite = art.figures[figure.pose];
        const tall = (sprite ? sprite.h : 500) * figure.scale;
        const dx = Math.max(0, Math.abs(gap(at.x, figure.x)) - (sprite ? sprite.w : 200) * figure.scale * 0.2);
        const dy = Math.max(0, Math.abs(at.y - (figure.y - tall / 2)) - tall * 0.35);
        const away = Math.hypot(dx, dy) / (radius / scale);
        if (away < 0.55) {
          figure.seen += dt;
          eyes = 0.45;
          if (figure.seen > 1.1) { // gone the moment you are sure
            figure.leaving = true;
            gutter = 1;
            Sound.sting(panOf(figure.x));
            say("Someone was there.");
          }
        } else {
          eyes = away < 1.9 ? 0.85 : 0; // its eyes catch the light first
          figure.move -= dt;
          if (!calm.matches) figure.x = mod(figure.x + figure.drift * dt, PANORAMA);
          if (figure.move <= 0 && figure.seen === 0) {
            placeFigure();
            if (Math.random() < 0.6) Sound.event(pick(["creak", "steps"]), panOf(figure.x));
          }
        }
      }

      const found = !lean.open && paperAt(at);
      if (found && !found.read && match.age > 1) {
        found.read = true;
        say("A scrap of paper. Tap it to step closer.");
      }

      ctx.save();
      if (lean.clip && lean.k > 0.001) {
        const cx = vw / 2, cy = vh * 0.48;
        const px = across(lean.clip.wall * W + lean.clip.x) * scale, py = top() + lean.clip.y * scale;
        const zoom = 1 + (paperWidth() / (210 * scale) - 1) * lean.k;
        ctx.translate(cx, cy);
        ctx.scale(zoom, zoom);
        ctx.translate(-(cx + (px - cx) * lean.k), -(cy + (py - cy) * lean.k));
      }
      drawScene();
      ctx.restore();
      darkness(radius + Math.max(0, paperWidth() - radius * 0.6) * lean.k, strength);
      filmLook(true);
      drawDoorEyes();
      if (lean.k < 0.05) drawHeld(); // after the filter, so it keeps the flame's warmth
      if (lean.k < 0.05) {
        if (eyes && figure.here) drawEyes(eyes);
      }
      drawFlame(burn, flicker * (1 - gutter * 0.5));
      if (left <= 0) die();
    } else {
      Sound.tension(0);
      const ember = match.ember > 0;
      if (ember) {
        match.ember -= dt;
        const fade = Math.max(0, match.ember / 1.4);
        drawScene();
        darkness(60 + 160 * fade, 0.6 * fade);
        ctx.fillStyle = `rgba(255,90,20,${fade})`;
        ctx.beginPath();
        ctx.arc(light.x, light.y + 4, 3.5, 0, 7);
        ctx.fill();
      } else {
        drawIdleHands();
      }
      filmLook(false);
      drawDoorEyes();
      if (match.striking >= 0) {
        match.striking += dt;
        if (match.striking >= 0.6) ignite();
      }
    }
    placeExit();

    requestAnimationFrame(frame);
  }

  /* ---------- Controls ---------- */
  function aim(e) {
    if (lean.open) return;
    // Keep the flame above a fingertip on touch screens
    light.tx = e.clientX;
    light.ty = e.clientY - (e.pointerType === "touch" ? 70 : 0);
  }
  // Stop turning when the finger lifts or the mouse leaves
  function settle() { light.tx = clamp(light.tx, vw * 0.22, vw * 0.78); }
  canvas.addEventListener("pointermove", aim);
  canvas.addEventListener("pointerdown", (e) => {
    if (!match.lit) return strike();
    if (lean.open) return stepBack();
    const clip = paperAt({ x: mod(cam + e.clientX / scale, PANORAMA), y: (e.clientY - top()) / scale });
    if (clip) return stepCloser(clip);
    aim(e);
    if (onDoor({ x: mod(cam + e.clientX / scale, PANORAMA), y: (e.clientY - top()) / scale })) knockDoor();
  });
  canvas.addEventListener("pointerup", (e) => { if (e.pointerType === "touch") settle(); });
  canvas.addEventListener("pointercancel", settle);
  canvas.addEventListener("pointerleave", settle);

  function turn(direction) {
    if (lean.open) stepBack();
    settle();
    turning += direction * Math.min(800, viewWidth() * 0.75);
    Sound.event("shuffle", direction * 0.4);
    if (!match.lit) say("You turn in the dark. Strike a match to see.");
  }
  document.getElementById("left").addEventListener("click", () => turn(-1));
  document.getElementById("right").addEventListener("click", () => turn(1));
  strikeBtn.addEventListener("click", strike);
  soundBtn.addEventListener("click", () => {
    const on = Sound.toggle();
    soundBtn.textContent = on ? "Sound: on" : "Sound: off";
    soundBtn.setAttribute("aria-pressed", String(on));
    if (on) say("Sound on. Headphones are best.");
  });
  /* ---------- The carving screen ---------- */
  const carveBox = document.getElementById("carve-box");
  const carveText = document.getElementById("carve-text");
  const pad = document.getElementById("carve-pad");
  const paint = pad.getContext("2d");
  let strokes = [], drawing = false, points = 0, lastScrape = 0, dust = [];
  const tip = { x: 500, y: 250 };

  function padPoint(e) {
    const box = pad.getBoundingClientRect();
    return [
      Math.round(clamp(((e.clientX - box.left) / box.width) * 1000, 0, 1000)),
      Math.round(clamp(((e.clientY - box.top) / box.height) * 500, 0, 500)),
    ];
  }
  function drawPad() {
    if (!carveBox.open) return;
    paint.setTransform(1, 0, 0, 1, 0, 0);
    const photo = art.walls?.[2];
    if (photo) paint.drawImage(photo, photo.width * 0.24, photo.height * 0.2, photo.width * 0.52, photo.height * 0.46, 0, 0, 1000, 500);
    else { paint.fillStyle = "#4a3c30"; paint.fillRect(0, 0, 1000, 500); }
    const flicker = calm.matches ? 0 : Math.sin(performance.now() / 90) * 12;
    const lamp = paint.createRadialGradient(tip.x, tip.y, 20, tip.x, tip.y, 620 + flicker);
    lamp.addColorStop(0, "rgba(255,150,60,.16)");
    lamp.addColorStop(0.3, "rgba(20,8,2,.35)");
    lamp.addColorStop(1, "rgba(1,3,10,.93)");
    paint.fillStyle = lamp;
    paint.fillRect(0, 0, 1000, 500);
    groove(paint, strokes, 11);
    if (carveText.value) scratched(paint, carveText.value, 500, 440, 54, 940);
    else if (!strokes.length) scratched(paint, "drag here to carve", 500, 265, 46, 900);
    paint.fillStyle = "rgba(225,210,185,.8)";
    dust.forEach((d) => { paint.fillRect(d.x, d.y, d.r, d.r); d.y += d.v; d.v += 0.35; });
    dust = dust.filter((d) => d.y < 500);
    requestAnimationFrame(drawPad);
  }
  function scrape() {
    if (performance.now() - lastScrape < 300) return;
    lastScrape = performance.now();
    Sound.event("scratch", 0);
  }
  pad.addEventListener("pointerdown", (e) => {
    if (points > 1500) return;
    pad.setPointerCapture(e.pointerId);
    drawing = true;
    const p = padPoint(e);
    [tip.x, tip.y] = p;
    strokes.push([p]);
    points++;
    scrape();
  });
  pad.addEventListener("pointermove", (e) => {
    const p = padPoint(e);
    [tip.x, tip.y] = p;
    if (!drawing || points > 1500) return;
    const line = strokes[strokes.length - 1], prev = line[line.length - 1];
    if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) < 7) return;
    line.push(p);
    points++;
    if (!calm.matches) dust.push({ x: p[0] + rand(-8, 8), y: p[1], v: rand(0, 2), r: rand(2, 5) });
    scrape();
  });
  ["pointerup", "pointercancel"].forEach((type) => pad.addEventListener(type, () => { drawing = false; }));

  function scrapeOff() {
    strokes = [];
    points = 0;
    dust = [];
    carveText.value = "";
  }
  function pressIn() {
    const text = carveText.value.split(" ").filter(Boolean).join(" ").slice(0, 32);
    if (!strokes.length && !text) return carveText.focus();
    const added = [];
    if (strokes.length) added.push({ s: strokes });
    if (text) {
      const plain = text.toLowerCase().split("").filter((ch) => ch >= "a" && ch <= "z").join("");
      const calls = ["hello", "whosthere", "whoisthere"].some((word) => plain.includes(word));
      added.push(calls ? { t: text, r: 0 } : { t: text }); // r: 0 waits for the next match
    }
    carvings = [...carvings, ...added].slice(-6); // the oldest wears away
    try { localStorage.setItem("cellar-carvings", JSON.stringify(carvings)); } catch { /* storage blocked */ }
    carveBox.close();
    turning = 0;
    cam = mod(3 * W + W / 2 - viewWidth() / 2, PANORAMA); // face the message wall
    reading.textContent = text ? `Carved on the wall: ${text}` : "Your carving is on the wall.";
    say(match.lit ? "Your mark is in the wall." : "Carved. Strike a match to see it.");
    Sound.event("knock", 0);
  }

  document.getElementById("carve").addEventListener("click", () => {
    if (lean.open) stepBack();
    scrapeOff();
    carveBox.showModal();
    drawPad();
  });
  document.getElementById("carve-save").addEventListener("click", pressIn);
  document.getElementById("carve-clear").addEventListener("click", scrapeOff);
  document.getElementById("carve-cancel").addEventListener("click", () => carveBox.close());
  carveText.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); pressIn(); }
  });

  addEventListener("keydown", (e) => {
    if (carveBox.open) return;
    const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (e.key === "Escape" && lean.open) stepBack();
    else if (moves[e.key]) {
      if (lean.open) stepBack();
      e.preventDefault();
      const [mx, my] = moves[e.key];
      // At the edge of the screen, left and right turn you instead
      if ((mx < 0 && light.tx <= vw * 0.25) || (mx > 0 && light.tx >= vw * 0.75)) turning += mx * 180;
      else light.tx = clamp(light.tx + mx * 70, vw * 0.23, vw * 0.77);
      light.ty = clamp(light.ty + my * 60, 40, vh - 140);
    } else if (e.key.toLowerCase() === "q") turn(-1);
    else if (e.key.toLowerCase() === "e") turn(1);
    else if ((e.key === " " || e.key === "Enter") && !e.target.closest("a, button")) {
      e.preventDefault();
      if (!match.lit) strike();
      else if (lean.open) stepBack();
      else if (!paperAt(lightInRoom()) && onDoor(lightInRoom())) knockDoor();
      else stepCloser(paperAt(lightInRoom()));
    }
  });
  addEventListener("resize", resize);

  resize();
  strikeBtn.disabled = true;
  prepare().catch(() => {}).finally(() => {
    ready = true;
    strikeBtn.disabled = false;
  });
  requestAnimationFrame(frame);
})();
