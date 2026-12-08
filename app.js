/* Real Value: page interactions. No build step, no libraries. */
(function () {
  "use strict";
  const P = window.PROJECT;
  const $ = (id) => document.getElementById(id);
  const fmt = (v, d = 0) => Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SVGNS = "http://www.w3.org/2000/svg";
  const REPO_URL = "https://github.com/Athilaaa/Beyond_Goals-Assists"; // set to the GitHub repository URL to show the button

  // ------------------------------------------------------------------ loader + hero drawing
  const loader = $("loader");
  const hero = $("hero");
  let loadTimer = null;
  function finishLoading() {
    clearTimeout(loadTimer);
    loader.classList.add("done");
    document.body.classList.remove("is-loading");
    hero.classList.add("drawn");
  }
  function playLoader() {
    if (reduceMotion) { loader.classList.add("done"); hero.classList.add("drawn"); return; }
    hero.classList.remove("drawn");
    loader.classList.remove("done", "play");
    void loader.offsetWidth;
    document.body.classList.add("is-loading");
    loader.classList.add("play");
    loadTimer = setTimeout(finishLoading, 2300);
  }
  loader.addEventListener("click", finishLoading);
  playLoader();
  $("brand").addEventListener("click", () => setTimeout(playLoader, 60));
  if (REPO_URL) { const r = $("repo-link"); r.href = REPO_URL; r.hidden = false; }

  // ------------------------------------------------------------------ nav highlight
  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) navLinks.forEach((a) => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + en.target.id)));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["chance", "squad", "desk", "model"].forEach((id) => spy.observe($(id)));

  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  // ================================================================== 1. THE IDEA
  const PLAYERS = [
    { id: 4, role: "Centre-back", did: "won the ball back", x: 56, y: 55, color: "#8ab4f8" },
    { id: 8, role: "Midfielder", did: "carried it forward", x: 76, y: 45, color: "#9fd3a8" },
    { id: 10, role: "Playmaker", did: "played the key pass", x: 93, y: 27, color: "#f2f6ef" },
    { id: 9, role: "Striker", did: "scored", x: 106, y: 44, color: "#e7c35a" },
  ];
  const svg = $("chance-svg");
  const L = svgEl("g", { class: "lines" }, svg);
  svgEl("rect", { x: 0.5, y: 0.5, width: 119, height: 79 }, L);
  svgEl("line", { x1: 60, y1: 0.5, x2: 60, y2: 79.5 }, L);
  svgEl("circle", { cx: 60, cy: 40, r: 9.15 }, L);
  svgEl("rect", { x: 102.5, y: 18, width: 17, height: 44 }, L);
  svgEl("rect", { x: 0.5, y: 18, width: 17, height: 44 }, L);
  // the attack: one curved segment per pass, the last one is the shot into the goal
  const pts = PLAYERS.map((p) => [p.x, p.y]).concat([[119.5, 41]]);
  const segD = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    segD.push(`M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2 - 5} ${b[0]},${b[1]}`);
  }
  svgEl("path", { class: "trail", d: segD.join(" ") }, svg);              // faint route
  const liveG = svgEl("g", { class: "live" }, svg);
  const segs = segD.map((d, i) => {
    const p = svgEl("path", { class: "pass-live" + (i === segD.length - 1 ? " shot" : ""), d }, liveG);
    const len = p.getTotalLength();
    p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
    return { p, len };
  });
  const opp = svgEl("g", { class: "opp" }, svg);
  [[64, 36], [70, 60], [86, 52], [86, 33], [99, 52], [101, 33], [97, 63], [114, 40]].forEach(([x, y]) => svgEl("circle", { cx: x, cy: y, r: 1.6 }, opp));
  const plG = {};
  PLAYERS.forEach((p) => {
    const g = svgEl("g", { class: "pl" }, svg);
    svgEl("circle", { class: "halo", cx: p.x, cy: p.y, r: 2.6 }, g);
    svgEl("circle", { class: "body", cx: p.x, cy: p.y, r: 2.3, fill: p.color }, g);
    svgEl("text", { x: p.x, y: p.y }, g).textContent = p.id;
    svgEl("text", { class: "tag", x: p.x, y: p.y + 4.6, "text-anchor": "middle" }, g).textContent = p.role;
    plG[p.id] = g;
  });
  const ball = svgEl("circle", { class: "ball", r: 0.9, cx: pts[0][0], cy: pts[0][1] }, svg);
  const net = svgEl("rect", { class: "net-flash", x: 117.5, y: 36, width: 2.5, height: 10, rx: 0.4 }, svg);
  const setActive = (id) => Object.entries(plG).forEach(([k, g]) => g.classList.toggle("active", String(k) === String(id)));
  if (reduceMotion) {
    segs.forEach((s) => (s.p.style.strokeDashoffset = 0));
  } else {
    // timeline: hold on the ball-winner, then each pass travels and the line is drawn behind the ball
    const TRAVEL = [950, 1000, 900, 600], HOLD = 450, END = 1500, FADE = 500;
    const steps = [];
    let t = 600;
    segs.forEach((s, i) => { steps.push({ i, start: t, dur: TRAVEL[i] }); t += TRAVEL[i] + (i < segs.length - 1 ? HOLD : 0); });
    const CYCLE = t + END + FADE;
    const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
    let t0 = null;
    const tick = (ts) => {
      if (t0 === null) t0 = ts;
      const e = (ts - t0) % CYCLE;
      let bx = pts[0][0], by = pts[0][1], holder = PLAYERS[0].id;
      steps.forEach(({ i, start, dur }) => {
        const k = Math.max(0, Math.min(1, (e - start) / dur));
        const s = segs[i], q = ease(k);
        s.p.style.strokeDashoffset = s.len * (1 - q);
        if (e >= start) {
          const pt = s.p.getPointAtLength(s.len * q);
          bx = pt.x; by = pt.y;
          holder = k >= 1 ? (PLAYERS[i + 1] ? PLAYERS[i + 1].id : null) : null;
        }
      });
      ball.setAttribute("cx", bx); ball.setAttribute("cy", by);
      setActive(holder);
      const scored = e >= t, fading = e >= t + END;
      net.classList.toggle("on", scored && !fading);
      liveG.style.opacity = fading ? 0 : 1;
      ball.style.opacity = fading ? 0 : 1;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  let view = "sheet";
  const CHANCE = 0.68; // illustrative model probability for this possession
  function renderCredit() {
    document.querySelectorAll("#credit-toggle button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    $("credit-list").innerHTML = PLAYERS.map((p) => {
      let v = 0, label = "0";
      if (view === "sheet") {
        if (p.id === 9) { v = 1; label = "Goal"; }
        if (p.id === 10) { v = 1; label = "Assist"; }
      } else { v = CHANCE; label = "+" + CHANCE.toFixed(2); }
      return `<li class="${v ? "" : "zero"}"><span class="num" style="background:${p.color}">${p.id}</span>
        <span><span class="who">${p.role}</span><span class="did">${p.did}</span><span class="bar"><span style="width:${v * 100}%"></span></span></span>
        <span class="val">${label}</span></li>`;
    }).join("");
    $("credit-note").innerHTML = view === "sheet"
      ? "The scoresheet only counts the last two touches. The centre-back and the midfielder who started the attack get <b>nothing</b>."
      : `Our model asks: how likely was this possession to end in a shot? Every player who took part gets that chance as credit (here <b>${CHANCE.toFixed(2)}</b>, an illustrative value). Added up over every possession of a season, it shows who keeps creating danger, not just who finishes it.`;
  }
  document.querySelectorAll("#credit-toggle button").forEach((b) => b.addEventListener("click", () => { view = b.dataset.view; renderCredit(); }));
  renderCredit();

  // ================================================================== 2. DASHBOARD: best EDA findings
  // Q3: how the attack starts
  const regular = P.starts.find((s) => s.label === "Regular play").rate;
  const maxStart = Math.max(...P.starts.map((s) => s.rate));
  let startSel = 0;
  function renderStarts() {
    $("e-start").innerHTML = P.starts.map((s, i) => `
      <button type="button" class="vbar${i === startSel ? " on" : ""}${s.rate > regular ? " hot" : ""}" data-i="${i}" aria-pressed="${i === startSel}">
        <span class="vbar-val">${fmt(s.rate, 1)}%</span>
        <span class="vbar-col"><span style="height:${(s.rate / maxStart) * 100}%"></span></span>
        <span class="vbar-lab">${s.label}</span>
      </button>`).join("");
    const s = P.starts[startSel];
    const ratio = s.rate / regular;
    $("e-start-read").innerHTML = `<b>${fmt(s.rate, 1)}%</b><span>of ${fmt(s.n)} attacks that started from ${({ "Corner": "a corner", "Counter": "a counter", "Free kick": "a free kick", "Regular play": "regular play", "Throw-in": "a throw-in" })[s.label]} ended in a shot${s.label === "Regular play" ? "." : `, ${ratio >= 1 ? fmt(ratio, 1) + "× the rate of regular play." : "less often than regular play."}`}</span>`;
  }
  $("e-start").addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) { startSel = +b.dataset.i; renderStarts(); } });
  $("e-start").addEventListener("mouseover", (e) => { const b = e.target.closest("button[data-i]"); if (b && +b.dataset.i !== startSel) { startSel = +b.dataset.i; renderStarts(); } });
  renderStarts();

  // Q2: game state
  let scoreSel = 0, scoreM = "rate";
  function renderScore() {
    const G = P.gameState, max = Math.max(...G.map((g) => g[scoreM]));
    const val = (g) => scoreM === "rate" ? `${fmt(g.rate, 1)}%` : fmt(g.xg, 4);
    $("e-score").innerHTML = G.map((g, i) => `
      <button type="button" class="vbar${i === scoreSel ? " on" : ""}" data-i="${i}" aria-pressed="${i === scoreSel}">
        <span class="vbar-val">${val(g)}</span>
        <span class="vbar-col"><span style="height:${(g[scoreM] / max) * 100}%"></span></span>
        <span class="vbar-lab">${g.label}</span>
      </button>`).join("");
    const g = G[scoreSel], draw = G.find((x) => x.label === "Drawing");
    const when = { Trailing: "behind", Drawing: "level", Leading: "ahead" }[g.label];
    $("e-score-read").innerHTML = scoreM === "rate"
      ? `<b>${fmt(g.rate, 1)}%</b><span>of attacks that started with the team ${when} ended in a shot (${fmt(g.share, 0)}% of all attacks). ${g.label === "Trailing" ? "Teams that are behind do not shoot more often." : g.label === "Leading" ? "Teams that are ahead shoot slightly more often." : ""}</span>`
      : `<b>${fmt(g.xg, 4)}</b><span>xG per attack with the team ${when}${g.label === "Drawing" ? "." : `, ${fmt(Math.abs((g.xg / draw.xg) - 1) * 100, 0)}% ${g.xg >= draw.xg ? "more" : "less"} than when level.`} ${g.label === "Leading" ? "The stronger side is usually the one ahead." : ""}</span>`;
  }
  $("e-score").addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) { scoreSel = +b.dataset.i; renderScore(); } });
  document.querySelectorAll("#e-score-toggle button").forEach((b) => b.addEventListener("click", () => {
    scoreM = b.dataset.m;
    document.querySelectorAll("#e-score-toggle button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    renderScore();
  }));
  renderScore();

  // Q4: pressure slider
  const maxP = Math.max(...P.pressure.map((p) => p.rate));
  $("e-press-ticks").innerHTML = P.pressure.map((p) => `<span>${p.label}</span>`).join("");
  function renderPressure() {
    const i = +$("e-press").value, p = P.pressure[i];
    $("e-press-num").innerHTML = `${fmt(p.rate, 1)}<small>%</small>`;
    $("e-press-num").className = "dial" + (p.rate < 5 ? " cold" : p.rate >= 13 ? " hot" : "");
    $("e-press-sub").textContent = `of ${fmt(p.n)} attacks with ${p.label} of actions under pressure ended in a shot.`;
    $("e-press-spark").innerHTML = P.pressure.map((q, j) => `<span class="${j === i ? "on" : ""}" style="height:${(q.rate / maxP) * 100}%"></span>`).join("");
  }
  $("e-press").addEventListener("input", renderPressure);
  renderPressure();

  // Q5: passes, two measures
  let passM = "rate";
  function renderPasses() {
    const key = passM === "rate" ? "rate" : "xg";
    const max = Math.max(...P.passes.map((p) => p[key]));
    const best = P.passes.reduce((a, b) => (b[key] > a[key] ? b : a));
    $("e-pass").innerHTML = P.passes.map((p) => `
      <div class="vbar static${p === best ? " hot" : ""}">
        <span class="vbar-val">${passM === "rate" ? fmt(p.rate, 1) + "%" : p.xg.toFixed(3)}</span>
        <span class="vbar-col"><span style="height:${(p[key] / max) * 100}%"></span></span>
        <span class="vbar-lab">${p.label}</span>
      </div>`).join("");
    $("e-pass-note").textContent = passM === "rate"
      ? "Longer attacks end in a shot more often: 22.1% with 16+ passes, 11.0% with 0–2."
      : "But the most direct attacks (0–2 passes) produce the best shots: 0.112 xG per shot.";
  }
  $("e-pass-toggle").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-m]"); if (!b) return;
    passM = b.dataset.m;
    $("e-pass-toggle").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderPasses();
  });
  renderPasses();

  // Q6: involvement
  $("e-pos").innerHTML = P.involvement.map((r) => {
    const diff = r.shot - r.noShot;
    return `<div class="pair">
      <p class="pair-head"><span>${r.pos}</span><b class="${diff > 0 ? "up" : "down"}">${diff > 0 ? "+" : ""}${fmt(diff, 1)} pts</b></p>
      <div class="pair-bar"><span class="muted" style="width:${r.noShot}%"></span><em>${fmt(r.noShot, 1)}%</em></div>
      <div class="pair-bar"><span style="width:${r.shot}%"></span><em>${fmt(r.shot, 1)}%</em></div>
    </div>`;
  }).join("");

  // Q1: roles
  let roleM = "passes";
  function renderRoles() {
    const r = P.roles[roleM];
    const max = Math.max(...Object.values(r));
    $("e-role").innerHTML = Object.entries(r).map(([pos, v]) => `
      <div class="hbar"><span>${pos}</span><span class="track"><span class="fill${v === max ? "" : " alt"}" style="width:${(v / max) * 100}%"></span></span><span class="v">${fmt(v, 1)}</span></div>`).join("");
  }
  $("e-role-toggle").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-m]"); if (!b) return;
    roleM = b.dataset.m;
    $("e-role-toggle").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderRoles();
  });
  renderRoles();

  // ------------------------------------------------------------------ pitch: shot rate by start square (from the notebook's Appendix B export)
  const STARTS = {
    all: () => true,
    regain: (r) => r.first_event_type === "Ball Recovery" || r.first_event_type === "Interception",
    counter: (r) => r.play_pattern === "From Counter",
    setpiece: (r) => ["From Corner", "From Free Kick", "From Throw In"].includes(r.play_pattern),
    regular: (r) => r.play_pattern === "Regular Play",
  };
  const MIN_N = 30;
  let pitchRows = [], startKey = "all", heatSel = null;
  function mix(c1, c2, t) { return c1.map((v, i) => Math.round(v + (c2[i] - v) * t)); }
  function heatColor(t) {
    const a = [36, 88, 55], b = [140, 172, 150], c = [244, 246, 240];
    const rgb = t < 0.5 ? mix(a, b, t * 2) : mix(b, c, (t - 0.5) * 2);
    return `rgb(${rgb.join(",")})`;
  }
  function zoneName(zx, zy) {
    const third = zx < 4 ? "own third" : zx < 8 ? "middle third" : "final third";
    const lane = zy <= 1 || zy >= 6 ? "on the wing" : "through the middle";
    return `In the ${third}, ${lane}`;
  }
  function renderHeat() {
    const cells = {};
    pitchRows.forEach((r) => {
      if (!STARTS[startKey](r)) return;
      const k = r.zx + "," + r.zy;
      const c = cells[k] || (cells[k] = { zx: r.zx, zy: r.zy, n: 0, shots: 0 });
      c.n += r.n; c.shots += r.shots;
    });
    const list = Object.values(cells).filter((c) => c.n > 0);
    const total = list.reduce((a, c) => a + c.n, 0), totalShots = list.reduce((a, c) => a + c.shots, 0);
    const avg = total ? totalShots / total : 0;
    const rates = list.filter((c) => c.n >= MIN_N).map((c) => c.shots / c.n).sort((x, y) => x - y);
    const maxRate = Math.max(0.05, rates.length ? rates[Math.floor(rates.length * 0.97)] : 0.05);
    const svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 120 80");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Pitch divided into squares showing the share of attacks starting there that ended in a shot");
    svgEl("rect", { x: 0, y: 0, width: 120, height: 80, fill: "none" }, svg);
    const g = svgEl("g", {}, svg);
    list.forEach((c) => {
      const ok = c.n >= MIN_N, rate = c.shots / c.n, t = Math.min(1, rate / maxRate);
      const r = svgEl("rect", { class: "cell", x: c.zx * 10 + 0.3, y: c.zy * 10 + 0.3, width: 9.4, height: 9.4, rx: 0.9,
        fill: ok ? "#f4f6f0" : "#0f2e1b", "fill-opacity": ok ? 0.08 + 0.84 * t : 0.35 }, g);
      r.__c = c;
      if (heatSel && heatSel.zx === c.zx && heatSel.zy === c.zy) r.classList.add("on");
      if (ok) {
        const lab = svgEl("text", { class: "cell-label" + (t < 0.55 ? " light" : ""), x: c.zx * 10 + 5, y: c.zy * 10 + 5 }, g);
        lab.textContent = Math.round(rate * 100) + "%";
      } else {
        const lab = svgEl("text", { class: "cell-label light", x: c.zx * 10 + 5, y: c.zy * 10 + 5, opacity: 0.6 }, g);
        lab.textContent = "–";
      }
    });
    const Lp = svgEl("g", { class: "lines" }, svg);
    svgEl("rect", { x: 0.3, y: 0.3, width: 119.4, height: 79.4 }, Lp);
    svgEl("line", { x1: 60, y1: 0.3, x2: 60, y2: 79.7 }, Lp);
    svgEl("circle", { cx: 60, cy: 40, r: 9.15 }, Lp);
    svgEl("rect", { x: 0.3, y: 18, width: 17, height: 44 }, Lp);
    svgEl("rect", { x: 102.7, y: 18, width: 17, height: 44 }, Lp);
    const box = $("heat"); box.innerHTML = ""; box.appendChild(svg);
    const read = (c) => {
      if (!c) return;
      $("heat-readout").innerHTML = c.n >= MIN_N
        ? `<b>${fmt((100 * c.shots) / c.n, 1)}%</b><span>${zoneName(c.zx, c.zy)}: ${fmt(c.shots)} of ${fmt(c.n)} attacks ended in a shot, ${(c.shots / c.n / avg).toFixed(1)}× the average of ${fmt(avg * 100, 1)}%.</span>`
        : `<b>–</b><span>${zoneName(c.zx, c.zy)}: only ${fmt(c.n)} attacks, too few to rate.</span>`;
    };
    g.addEventListener("mouseover", (e) => read(e.target.__c));
    g.addEventListener("click", (e) => { if (e.target.__c) { heatSel = e.target.__c; renderHeat(); read(heatSel); } });
    if (!heatSel) $("heat-readout").innerHTML = `<b>${fmt(avg * 100, 1)}%</b><span>of ${fmt(total)} attacks in this view ended in a shot. Hover or tap a square.</span>`;
    $("heat-scale").innerHTML = `<span>0%</span><i style="background:linear-gradient(90deg, ${heatColor(0)}, ${heatColor(0.5)}, ${heatColor(1)})"></i><span>${fmt(maxRate * 100, 0)}%+</span>`;
  }
  $("f-start").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]"); if (!b) return;
    startKey = b.dataset.v; heatSel = null;
    $("f-start").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderHeat();
  });
  fetch("pitch.json").then((r) => r.json()).then((rows) => {
    pitchRows = rows;
    $("pitch-note").hidden = !rows.every((r) => r.example);
    renderHeat();
  }).catch(() => { $("heat-readout").innerHTML = "<b>–</b><span>The pitch data is not loaded yet.</span>"; });

  // ================================================================== 3. MODEL: full-time stats
  const gbt = P.models[0], lr = P.models[1];
  const STATS = [
    { lab: "Picks the dangerous attack", sub: "AUC, out of 100", g: Math.round(gbt.auc * 100), l: Math.round(lr.auc * 100), hi: true },
    { lab: "Finds the rare shots", sub: "PR-AUC, out of 100 (guessing: 11)", g: Math.round(gbt.prauc * 100), l: Math.round(lr.prauc * 100), hi: true },
    { lab: "Works across men's and women's football", sub: "trained on one, tested on the other, out of 100", g: 92, l: 87, hi: true },
    { lab: "Without its best clue", sub: "leakage check, AUC out of 100", g: 91, l: 86, hi: true },
    { lab: "Honest percentages", sub: "average gap in points, lower is better", g: 1.5, l: 0.5, hi: false },
  ];
  let home = 0, away = 0;
  $("stat-rows").innerHTML = STATS.map((st) => {
    const gWin = st.hi ? st.g > st.l : st.g < st.l;
    gWin ? home++ : away++;
    const max = Math.max(st.g, st.l);
    const gw = st.hi ? (st.g / 100) * 100 : (st.g / (max * 1.15)) * 100;
    const lw = st.hi ? (st.l / 100) * 100 : (st.l / (max * 1.15)) * 100;
    return `<li><div class="stat-top"><span class="n${gWin ? " win" : ""}">${st.g}</span><span class="lab">${st.lab}<small>${st.sub}</small></span><span class="n r${gWin ? "" : " win"}">${st.l}</span></div>
      <div class="stat-bars"><span class="l"><span class="${gWin ? "" : "lose"}" style="width:${gw}%"></span></span><span class="r"><span class="${gWin ? "" : "win"}" style="width:${lw}%"></span></span></div></li>`;
  }).join("");
  $("score-home").textContent = home;
  $("score-away").textContent = away;

  const CLUES = [
    ["How far up the pitch the attack got", "Reaching the final third is the strongest single signal."],
    ["How many passes find a teammate", "Clean passing keeps the attack alive."],
    ["How busy the attack is", "The number of actions and carries along the way."],
    ["How many players join in", "More players involved means more options near goal."],
  ];
  $("clues").innerHTML = CLUES.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("");

  // ================================================================== 4. HIDDEN GEMS: formation + player cards
  const SHORT = { Defender: "DEF", Midfielder: "MID", Forward: "FWD" };
  const MIN_CARD = 900;           // ten full matches, so the card is based on enough minutes
  let allPlayers = [], gender = "all", selected = null;
  const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
  const pct = (sorted, v) => { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < v) lo = m + 1; else hi = m; } return sorted.length ? Math.min(99, Math.round((lo / sorted.length) * 100)) : 0; };
  const ATTR = [["CRD", "credit"], ["G+A", "ga"], ["PAS", "pass"], ["PRG", "prog"], ["PRS", "press"], ["WIN", "wins"]];

  function prepPlayers(rows) {
    return rows.filter((r) => SHORT[r.position_group] && r.minutes >= MIN_CARD).map((r) => {
      const m = r.minutes / 90;
      return { ...r, credit: (r.poss_credit || 0) / m, ga: (r.goals + r.assists) / m, pass: r.passes ? r.passes_completed / r.passes : 0,
        prog: (r.progressive || 0) / m, press: (r.pressures || 0) / m, wins: (r.ball_wins || 0) / m };
    });
  }
  function rate() {
    const ps = allPlayers.filter((p) => gender === "all" || p.gender === gender);
    const sorted = {};
    ["Defender", "Midfielder", "Forward"].forEach((pos) => {
      const g = ps.filter((p) => p.position_group === pos);
      sorted[pos] = {};
      ATTR.forEach(([, k]) => { sorted[pos][k] = g.map((p) => p[k]).sort((a, b) => a - b); });
    });
    ps.forEach((p) => {
      const s = sorted[p.position_group];
      p.attrs = ATTR.map(([lab, k]) => [lab, pct(s[k], p[k])]);
      p.ovr = Math.max(40, p.attrs[0][1]);               // card rating = model-credit percentile in the position
      p.gem = p.attrs[0][1] - p.attrs[1][1];              // credit percentile minus goals+assists percentile
    });
    return ps;
  }
  const SLOTS = [
    ["GK", 6, 50], ["Defender", 24, 14], ["Defender", 22, 38], ["Defender", 22, 62], ["Defender", 24, 86],
    ["Midfielder", 50, 28], ["Midfielder", 46, 50], ["Midfielder", 50, 72], ["Forward", 76, 22], ["Forward", 82, 50], ["Forward", 76, 78],
  ];
  const surname = (n) => { const parts = String(n).split(" "); return parts.length > 1 ? parts[parts.length - 1] : n; };
  const AVATAR = `<svg class="pc-avatar" viewBox="0 0 100 90" aria-hidden="true"><circle cx="50" cy="30" r="18" fill="rgba(36,28,7,.55)"/><path d="M14 90 C16 62 32 52 50 52 C68 52 84 62 86 90 Z" fill="rgba(36,28,7,.55)"/></svg>`;
  function cardHTML(p) {
    const gem = p.gem >= 25;
    return `<div class="pcard${gem ? "" : " std"}" role="img" aria-label="Player card for ${p.player}: rating ${p.ovr}">
      <div class="pc-top"><div><div class="pc-ovr">${p.ovr}</div><div class="pc-pos">${SHORT[p.position_group]}</div></div>${gem ? '<span class="pc-badge">Hidden gem</span>' : ""}</div>
      ${AVATAR}
      <p class="pc-name">${surname(p.player)}</p>
      <p class="pc-team">${p.team}${p.competition ? " · " + p.competition : ""}</p>
      <div class="pc-attrs">${p.attrs.map(([lab, v]) => `<div><b>${v}</b><span>${lab}</span></div>`).join("")}</div>
      <p class="pc-foot">${fmt(p.minutes)} min · ${p.goals} G · ${p.assists} A</p>
    </div>
    <p class="card-help">Numbers are percentiles among ${p.position_group.toLowerCase()}s (99 = best). CRD = model credit, G+A = goals and assists, PAS = pass completion, PRG = progressive passes and carries, PRS = pressures, WIN = ball wins, all per 90.</p>`;
  }
  function renderSquad() {
    const ps = rate();
    const gems = ps.filter((p) => p.attrs[0][1] >= 60).sort((a, b) => b.gem - a.gem || b.ovr - a.ovr);
    const used = new Set();
    const xi = SLOTS.map(([pos, x, y]) => {
      if (pos === "GK") return { gk: true, x, y };
      const p = gems.find((q) => q.position_group === pos && !used.has(q.player_id));
      if (p) used.add(p.player_id);
      return { p, x, y };
    });
    const f = $("formation");
    f.innerHTML = `<svg class="lines" viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(242,246,239,.45)" stroke-width=".35">
      <rect x=".5" y=".5" width="104" height="67"/><line x1="52.5" y1=".5" x2="52.5" y2="67.5"/><circle cx="52.5" cy="34" r="9.15"/>
      <rect x=".5" y="13.85" width="16.5" height="40.3"/><rect x="88" y="13.85" width="16.5" height="40.3"/></g></svg>`
      + xi.map((t, i) => t.gk
        ? `<span class="token gk" style="left:${t.x}%;top:${t.y}%"><span class="shirt">GK</span><span class="nm">Not rated</span></span>`
        : t.p ? `<button type="button" class="token" data-id="${t.p.player_id}" style="left:${t.x}%;top:${t.y}%" aria-label="${t.p.player}, ${t.p.position_group}"><span class="shirt">${t.p.ovr}</span><span class="nm">${surname(t.p.player)}</span></button>` : "").join("");
    const first = xi.find((t) => t.p);
    if (!selected || !ps.includes(selected)) selected = first ? first.p : null;
    showCard();
    // bench: next best gems
    const bench = gems.filter((p) => !used.has(p.player_id)).slice(0, 10);
    $("bench").innerHTML = bench.map((p) => `<button type="button" data-id="${p.player_id}"><span class="r">${p.ovr}</span><span class="n">${p.player}</span><span class="m">${SHORT[p.position_group]} · ${p.team}</span></button>`).join("");
  }
  function showCard() {
    document.querySelectorAll("#formation .token[data-id], #bench button").forEach((b) => {
      const on = selected && b.dataset.id === String(selected.player_id);
      b.classList.toggle("on", on); b.setAttribute("aria-current", String(on));
    });
    $("card-slot").innerHTML = selected ? cardHTML(selected) : "";
  }
  function pick(e) {
    const b = e.target.closest("[data-id]"); if (!b) return;
    selected = allPlayers.find((p) => String(p.player_id) === b.dataset.id);
    showCard();
  }
  $("formation").addEventListener("click", pick);
  $("bench").addEventListener("click", pick);
  $("f-gender").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]"); if (!b) return;
    gender = b.dataset.v; selected = null;
    $("f-gender").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderSquad();
  });
  fetch("players.json").then((r) => r.json()).then((rows) => {
    allPlayers = prepPlayers(rows);
    $("squad-note").hidden = !rows.every((r) => r.example);
    renderSquad();
  }).catch(() => { $("card-slot").innerHTML = '<p class="card-help">Player data is not loaded yet.</p>'; });
})();
