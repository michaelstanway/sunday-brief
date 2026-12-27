/*
 * Sunday Brief — interactive figures.
 *
 * Every figure is a <div class="fig" data-fig="NAME" data-config='{...}'>
 * placed in an edition. This file finds them and draws them. Figures are
 * plain SVG and DOM, no libraries, so a page works offline and loads fast.
 *
 * Numbers that are facts come from the edition's sourced text via
 * data-config; anything purely illustrative says so on the figure.
 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent, text) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmt(n, dp) { return Number(n).toLocaleString("en-GB", { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 }); }
  function slider(parent, label, min, max, step, value, onInput, suffix) {
    var wrap = el("label", { class: "fx-slider" }, parent);
    var top = el("span", { class: "fx-slider-top" }, wrap);
    el("span", null, top, label);
    var out = el("span", { class: "fx-val" }, top);
    var input = el("input", { type: "range", min: min, max: max, step: step, value: value }, wrap);
    function upd() { out.textContent = (suffix ? suffix(Number(input.value)) : input.value); onInput(Number(input.value)); }
    input.addEventListener("input", upd);
    upd();
    return input;
  }
  function toggles(parent, options, onPick, startIndex) {
    var row = el("div", { class: "fx-toggles", role: "group" }, parent);
    var btns = options.map(function (o, i) {
      var b = el("button", { type: "button", class: "fx-tog" }, row, o);
      b.addEventListener("click", function () { pick(i); });
      return b;
    });
    function pick(i) {
      btns.forEach(function (b, j) { b.setAttribute("aria-pressed", String(i === j)); });
      onPick(i);
    }
    pick(startIndex || 0);
    return row;
  }
  function frame(node, title, note) {
    node.innerHTML = "";
    var head = el("div", { class: "fx-head" }, node);
    el("span", { class: "fx-kicker" }, head, "Interactive");
    el("span", { class: "fx-title" }, head, title);
    var body = el("div", { class: "fx-body" }, node);
    if (note) el("p", { class: "fx-note" }, node, note);
    return body;
  }

  var FIGS = {};

  /* ---------- 1. Bond seesaw: why prices fall when yields rise ---------- */
  FIGS.seesaw = function (node) {
    var body = frame(node, "Why a bond sell-off means higher yields",
      "Illustrative bond: pays £4 a year for 10 years, then £100 back. Its payments never change, so when new bonds pay more, the only way an old one can compete is by getting cheaper.");
    var s = svg("svg", { viewBox: "0 62 400 112", class: "fx-svg", role: "img", "aria-label": "Seesaw between bond price and yield" }, body);
    svg("polygon", { points: "200,150 186,170 214,170", class: "fx-ink" }, s);
    var beam = svg("g", {}, s);
    svg("rect", { x: 40, y: 146, width: 320, height: 6, class: "fx-ink" }, beam);
    var left = svg("g", {}, beam), right = svg("g", {}, beam);
    svg("rect", { x: 50, y: 100, width: 90, height: 46, class: "fx-forest" }, left);
    var lt = svg("text", { x: 95, y: 128, class: "fx-svg-label fx-on-forest", "text-anchor": "middle" }, left);
    svg("rect", { x: 260, y: 100, width: 90, height: 46, class: "fx-paper2" }, right);
    var rt = svg("text", { x: 305, y: 128, class: "fx-svg-label", "text-anchor": "middle" }, right);
    svg("text", { x: 95, y: 92, class: "fx-svg-small", "text-anchor": "middle" }, left).textContent = "PRICE";
    svg("text", { x: 305, y: 92, class: "fx-svg-small", "text-anchor": "middle" }, right).textContent = "YIELD";
    var readout = el("p", { class: "fx-readout" }, body);
    slider(body, "Interest rate on new bonds", 2, 7, 0.05, 4, function (y) {
      var r = y / 100, price = 0;
      for (var t = 1; t <= 10; t++) price += 4 / Math.pow(1 + r, t);
      price += 100 / Math.pow(1 + r, 10);
      var angle = Math.max(-14, Math.min(14, (y - 4) * 4.5));
      beam.setAttribute("transform", "rotate(" + angle + " 200 150)");
      lt.textContent = "£" + fmt(price, 2);
      rt.textContent = fmt(y, 2) + "%";
      node._state = { price: price, y: y };
      readout.innerHTML = "At <strong>" + fmt(y, 2) + "%</strong>, this bond is worth <strong>£" + fmt(price, 2) + "</strong>" +
        (y > 4.01 ? " — less than the £100 it was issued at." : y < 3.99 ? " — more than its £100 face value." : ", exactly its face value.");
    }, function (v) { return fmt(v, 2) + "%"; });
  };

  /* ---------- 2. Mortgage what-if ---------- */
  FIGS.mortgage = function (node, cfg) {
    var body = frame(node, "What the rate rise does to a mortgage",
      "Repayment mortgage, standard monthly formula. Reference lines: " + (cfg.refs || []).map(function (r) { return r.label + " " + r.rate + "%"; }).join(" · ") + ".");
    var big = el("div", { class: "fx-big" }, body);
    var bars = el("div", { class: "fx-bars" }, body);
    var loan = 300000, rate = 5, years = 25;
    function pay(L, R, Y) { var r = R / 1200, n = Y * 12; return r === 0 ? L / n : L * r / (1 - Math.pow(1 + r, -n)); }
    function draw() {
      var m = pay(loan, rate, years);
      node._state = { loan: loan, rate: rate, years: years, pay: m };
      big.innerHTML = "<span class='fx-big-num'>£" + fmt(m) + "</span><span class='fx-big-unit'> a month</span>";
      bars.innerHTML = "";
      var rows = [{ label: "At 2% (2021-style)", rate: 2 }].concat(cfg.refs || []).concat([{ label: "Your setting", rate: rate, me: true }]);
      var max = Math.max.apply(null, rows.map(function (r) { return pay(loan, r.rate, years); }));
      rows.forEach(function (r) {
        var v = pay(loan, r.rate, years);
        var row = el("div", { class: "fx-bar-row" + (r.me ? " me" : "") }, bars);
        el("span", { class: "fx-bar-label" }, row, r.label + " · " + fmt(r.rate, 2) + "%");
        var track = el("span", { class: "fx-bar-track" }, row);
        el("span", { class: "fx-bar-fill", style: "width:" + (100 * v / max) + "%" }, track);
        el("span", { class: "fx-bar-val" }, row, "£" + fmt(v));
      });
    }
    slider(body, "Loan", 100000, 600000, 10000, loan, function (v) { loan = v; draw(); }, function (v) { return "£" + fmt(v); });
    slider(body, "Interest rate", 1, 9, 0.05, rate, function (v) { rate = v; draw(); }, function (v) { return fmt(v, 2) + "%"; });
    toggles(body, ["25 years", "30 years"], function (i) { years = i ? 30 : 25; draw(); });
  };

  /* ---------- 3. Hormuz flow ---------- */
  FIGS.hormuz = function (node, cfg) {
    var body = frame(node, "Ships through the Strait of Hormuz",
      "Schematic, not to scale. Ship counts from the reporting cited below; each dot stands for a share of the daily traffic.");
    var s = svg("svg", { viewBox: "0 0 400 200", class: "fx-svg", role: "img", "aria-label": "Schematic of tanker traffic through Hormuz" }, body);
    svg("path", { d: "M0,0 H400 V200 H0 Z", class: "fx-paper2" }, s);
    svg("path", { d: "M0,30 C80,20 150,40 205,85 C215,93 222,100 232,100 C250,100 270,120 300,140 C340,165 370,175 400,180 V200 H0 Z", class: "fx-land" }, s);
    svg("path", { d: "M0,0 H400 V120 C360,110 320,92 270,80 C250,76 238,74 230,72 C215,68 200,55 160,40 C110,22 60,12 0,10 Z", class: "fx-land" }, s);
    svg("path", { id: "hz-lane", d: "M10,24 C90,30 160,50 205,76 C220,85 240,88 265,100 C310,120 350,140 395,150", class: "fx-lane" }, s);
    svg("text", { x: 60, y: 60, class: "fx-svg-small" }, s).textContent = "THE GULF";
    svg("text", { x: 208, y: 112, class: "fx-svg-small" }, s).textContent = "HORMUZ";
    svg("text", { x: 270, y: 70, class: "fx-svg-small" }, s).textContent = "TO ASIA & EUROPE";
    var dots = svg("g", {}, s);
    var lane = s.querySelector("#hz-lane");
    var len = lane.getTotalLength ? lane.getTotalLength() : 420;
    var readout = el("p", { class: "fx-readout" }, body);
    var rate = 0, ships = [], last = 0, acc = 0;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    toggles(body, cfg.states.map(function (x) { return x.label; }), function (i) {
      var st = cfg.states[i];
      rate = st.perDay;
      readout.innerHTML = st.text;
      if (reduced) {
        dots.innerHTML = "";
        var n = Math.round(st.perDay / 4);
        for (var k = 0; k < n; k++) {
          var p = lane.getPointAtLength(len * (k + 0.5) / n);
          svg("circle", { cx: p.x, cy: p.y, r: 3, class: "fx-ship" }, dots);
        }
      }
    });
    if (reduced) return;
    function tick(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      acc += dt * rate / 10;
      while (acc >= 1) { acc -= 1; ships.push({ d: 0, c: svg("circle", { r: 3, class: "fx-ship" }, dots) }); }
      ships = ships.filter(function (sh) {
        sh.d += dt * 70;
        if (sh.d > len) { sh.c.remove(); return false; }
        var p = lane.getPointAtLength(sh.d);
        sh.c.setAttribute("cx", p.x); sh.c.setAttribute("cy", p.y);
        return true;
      });
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };

  /* ---------- 4. Predict first ---------- */
  FIGS.predict = function (node, cfg) {
    var body = frame(node, "Predict first", null);
    el("p", { class: "fx-q" }, body, cfg.question);
    var guess = (cfg.min + cfg.max) / 2;
    var u = function (v) { return (cfg.prefix || "") + fmt(v, cfg.dp || 0) + (cfg.unit || ""); };
    var input = slider(body, "Your guess", cfg.min, cfg.max, cfg.step, guess, function (v) { guess = v; }, u);
    var btn = el("button", { type: "button", class: "fx-btn" }, body, "Reveal");
    var track = el("div", { class: "fx-predict-track", hidden: "" }, body);
    var out = el("p", { class: "fx-readout", hidden: "" }, body);
    btn.addEventListener("click", function () {
      input.disabled = true; btn.disabled = true;
      track.hidden = false; out.hidden = false;
      var pos = function (v) { return (100 * (v - cfg.min) / (cfg.max - cfg.min)) + "%"; };
      track.innerHTML = "";
      el("span", { class: "fx-mark you", style: "left:" + pos(guess) }, track, "you");
      el("span", { class: "fx-mark real", style: "left:" + pos(cfg.answer) }, track, "real");
      var off = Math.abs(guess - cfg.answer), span = cfg.max - cfg.min;
      var verdict = off <= span * 0.05 ? "Spot on." : off <= span * 0.15 ? "Close." : "Further than most would guess.";
      out.innerHTML = "<strong>" + verdict + "</strong> The answer is <strong>" + u(cfg.answer) + "</strong>. " + cfg.explain;
      if (node._predicted) node._predicted(off <= span * 0.15);
    });
  };

  /* ---------- 5. Coalition builder ---------- */
  FIGS.seats = function (node, cfg) {
    var body = frame(node, cfg.title, cfg.note);
    var total = cfg.parties.reduce(function (a, p) { return a + p.seats; }, 0);
    var need = Math.floor(total / 2) + 1;
    var s = svg("svg", { viewBox: "0 0 400 215", class: "fx-svg", role: "img", "aria-label": "Parliament seats" }, body);
    var picked = {};
    var seatsEls = [];
    var rows = 5, idx = 0;
    var order = [];
    cfg.parties.forEach(function (p) { for (var i = 0; i < p.seats; i++) order.push(p); });
    var positions = [];
    for (var r = 0; r < rows; r++) {
      var radius = 90 + r * 20;
      var count = Math.round(total * radius / (rows * 110 + 40));
      positions.push({ radius: radius, count: count });
    }
    var sum = positions.reduce(function (a, p) { return a + p.count; }, 0);
    positions[rows - 1].count += total - sum;
    var pts = [];
    positions.forEach(function (row) {
      for (var i = 0; i < row.count; i++) {
        var a = Math.PI - Math.PI * (i + 0.5) / row.count;
        pts.push({ x: 200 + row.radius * Math.cos(a), y: 200 - row.radius * Math.sin(a), a: a });
      }
    });
    pts.sort(function (p, q) { return q.a - p.a; });
    pts.forEach(function (p, i) {
      var party = order[i];
      var c = svg("circle", { cx: p.x, cy: p.y, r: 6.5, fill: party.color, class: "fx-seat" }, s);
      seatsEls.push({ c: c, party: party });
    });
    var count = svg("text", { x: 200, y: 185, "text-anchor": "middle", class: "fx-svg-big" }, s);
    svg("text", { x: 200, y: 205, "text-anchor": "middle", class: "fx-svg-small" }, s).textContent = need + " NEEDED FOR A MAJORITY";
    var legend = el("div", { class: "fx-legend" }, body);
    var msg = el("p", { class: "fx-readout" }, body);
    function update() {
      var n = 0, hasBlocked = false;
      cfg.parties.forEach(function (p) { if (picked[p.name]) { n += p.seats; if (p.blocked) hasBlocked = true; } });
      seatsEls.forEach(function (s2) { s2.c.setAttribute("opacity", picked[s2.party.name] ? 1 : 0.22); });
      count.textContent = n + " / " + total;
      node._state = { seats: n, need: need, blocked: hasBlocked };
      if (node._autoCheck) node._autoCheck();
      msg.innerHTML = n === 0 ? "Tap parties to build a coalition." :
        hasBlocked ? "<strong>" + (n >= need ? "That's a majority on paper — " : "") + "but every other party has ruled out governing with the AfD</strong> (Germany's \"firewall\")." :
        n >= need ? "<strong>Majority.</strong> " + (cfg.win || "") : "Short by " + (need - n) + ".";
    }
    cfg.parties.forEach(function (p) {
      var b = el("button", { type: "button", class: "fx-party", "aria-pressed": "false" }, legend);
      el("span", { class: "fx-swatch", style: "background:" + p.color }, b);
      el("span", null, b, p.name + " · " + p.seats);
      if (!p.seats) { b.disabled = true; b.title = "No seats"; }
      b.addEventListener("click", function () { picked[p.name] = !picked[p.name]; b.setAttribute("aria-pressed", String(!!picked[p.name])); update(); });
    });
    update();
  };

  /* ---------- 6. Polls with margin of error ---------- */
  FIGS.polls = function (node, cfg) {
    var body = frame(node, cfg.title, cfg.note);
    var chart = el("div", { class: "fx-polls" }, body);
    toggles(body, cfg.polls.map(function (p) { return p.name; }), function (i) {
      var p = cfg.polls[i];
      chart.innerHTML = "";
      var lo = 30, hi = 60, pos = function (v) { return (100 * (v - lo) / (hi - lo)) + "%"; };
      p.rows.forEach(function (r) {
        var row = el("div", { class: "fx-poll-row" }, chart);
        el("span", { class: "fx-bar-label" }, row, r.name);
        var track = el("span", { class: "fx-poll-track" }, row);
        if (p.moe) el("span", { class: "fx-moe", style: "left:" + pos(r.v - p.moe) + ";width:calc(" + pos(r.v + p.moe) + " - " + pos(r.v - p.moe) + ")" }, track);
        el("span", { class: "fx-dot", style: "left:" + pos(r.v) + ";background:" + r.color }, track);
        el("span", { class: "fx-bar-val" }, row, r.v + "%");
      });
      var axis = el("div", { class: "fx-axis" }, chart);
      [30, 40, 50, 60].forEach(function (t) { el("span", { style: "left:" + pos(t) }, axis, t + "%"); });
      el("p", { class: "fx-readout" }, chart).innerHTML = p.text;
    });
  };

  /* ---------- 7. Holographic principle: surface vs volume ---------- */
  FIGS.holo = function (node) {
    var body = frame(node, "Why a surface can't hold as much as a volume — or can it?",
      "Count the little cubes inside a big cube, and the little squares on its surface. Ordinary intuition says the inside holds more information. The holographic principle says the true limit grows with the surface.");
    var s = svg("svg", { viewBox: "0 0 400 210", class: "fx-svg", role: "img", "aria-label": "Cube made of small cubes" }, body);
    var g = svg("g", {}, s);
    var readout = el("div", { class: "fx-twin" }, body);
    var vol = el("div", { class: "fx-stat" }, readout), surf = el("div", { class: "fx-stat" }, readout), ratio = el("div", { class: "fx-stat" }, readout);
    function iso(x, y, z, u) { return [125 + (x - y) * u * 0.87, 112 + (x + y) * u * 0.5 - z * u]; }
    slider(body, "Cube size (small cubes per side)", 1, 12, 1, 4, function (n) {
      g.innerHTML = "";
      var u = 95 / (n * 1.25 + 1);
      // three visible faces as grids
      function face(pts, cls) { svg("polygon", { points: pts.map(function (p) { return p.join(","); }).join(" "), class: cls }, g); }
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
        // The three faces that point at the viewer: x = n, y = n and the top, z = n.
        face([iso(n, i, j, u), iso(n, i + 1, j, u), iso(n, i + 1, j + 1, u), iso(n, i, j + 1, u)], "fx-face-a");
        face([iso(i, n, j, u), iso(i + 1, n, j, u), iso(i + 1, n, j + 1, u), iso(i, n, j + 1, u)], "fx-face-b");
        face([iso(i, j, n, u), iso(i + 1, j, n, u), iso(i + 1, j + 1, n, u), iso(i, j + 1, n, u)], "fx-face-c");
      }
      // chart on the right: volume vs surface as n grows
      var cx = 260, cy = 190, w = 130, h = 160, maxN = 12;
      svg("line", { x1: cx, y1: cy, x2: cx + w, y2: cy, class: "fx-axis-line" }, g);
      svg("line", { x1: cx, y1: cy, x2: cx, y2: cy - h, class: "fx-axis-line" }, g);
      var maxV = Math.pow(maxN, 3);
      function path(f) { var d = ""; for (var k = 1; k <= maxN; k++) { var x = cx + w * k / maxN, y = cy - h * Math.min(1, f(k) / maxV); d += (k === 1 ? "M" : "L") + x + "," + y; } return d; }
      svg("path", { d: path(function (k) { return k * k * k; }), class: "fx-line-vol" }, g);
      svg("path", { d: path(function (k) { return 6 * k * k; }), class: "fx-line-surf" }, g);
      svg("line", { x1: cx + w * n / maxN, y1: cy, x2: cx + w * n / maxN, y2: cy - h, class: "fx-cursor" }, g);
      svg("text", { x: cx + 4, y: cy - h + 10, class: "fx-svg-small" }, g).textContent = "INSIDE (n³)";
      svg("text", { x: cx + 4, y: cy - h + 24, class: "fx-svg-small fx-surf-label" }, g).textContent = "SURFACE (6n²)";
      node._state = { n: n };
      vol.innerHTML = "<span class='fx-stat-num'>" + fmt(n * n * n) + "</span><span class='fx-stat-label'>cubes inside</span>";
      surf.innerHTML = "<span class='fx-stat-num'>" + fmt(6 * n * n) + "</span><span class='fx-stat-label'>squares on the surface</span>";
      ratio.innerHTML = "<span class='fx-stat-num'>" + fmt(n * n * n / (6 * n * n), 2) + "×</span><span class='fx-stat-label'>inside ÷ surface</span>";
    });
  };

  /* ---------- 8. Tug of war inside the Earth ---------- */
  FIGS.tug = function (node) {
    var body = frame(node, "The tug-of-war that changes the length of a day",
      "Illustrative. The study found gravity between the inner core and mantle slightly outweighs the magnetic and frictional forces; the net effect changes a day's length by a few milliseconds over decades.");
    var s = svg("svg", { viewBox: "0 0 400 120", class: "fx-svg", role: "img", "aria-label": "Tug of war" }, body);
    svg("line", { x1: 20, y1: 60, x2: 380, y2: 60, class: "fx-rope" }, s);
    svg("line", { x1: 200, y1: 30, x2: 200, y2: 90, class: "fx-axis-line" }, s);
    var knot = svg("circle", { cx: 200, cy: 60, r: 9, class: "fx-forest" }, s);
    svg("text", { x: 20, y: 100, class: "fx-svg-small" }, s).textContent = "GRAVITY (CORE ↔ MANTLE)";
    svg("text", { x: 380, y: 100, class: "fx-svg-small", "text-anchor": "end" }, s).textContent = "MAGNETIC + FRICTION";
    var readout = el("p", { class: "fx-readout" }, body);
    var gpull = 55, other = 45;
    function draw() {
      var net = gpull - other;
      node._state = { net: net };
      knot.setAttribute("cx", 200 - net * 3);
      readout.innerHTML = Math.abs(net) < 3 ? "<strong>Balanced.</strong> Small swings either way — roughly what the record shows." :
        net > 0 ? "<strong>Gravity wins.</strong> This is the study's best fit: gravity dominant, but held in check." :
        "<strong>The other forces win.</strong> The model that fits the data didn't look like this.";
    }
    slider(body, "Gravity's pull", 0, 100, 1, gpull, function (v) { gpull = v; draw(); });
    slider(body, "Magnetic + frictional pull", 0, 100, 1, other, function (v) { other = v; draw(); });
  };

  /* ---------- 9. Timeline ---------- */
  /* ---------- 9. Downlink budget: what compression buys a satellite ---------- */
  FIGS.downlink = function (node, cfg) {
    var body = frame(node, cfg.title || "Can the satellite get its pictures down?", cfg.note);
    var big = el("div", { class: "fx-big" }, body);
    var bars = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    var ratio = 1, passes = cfg.passes || 4;
    var mbps = cfg.mbps, mins = cfg.minutes, imaged = cfg.imagedGB;
    function draw() {
      // Gigabytes the link can carry a day: Mbit/s × seconds ÷ 8000.
      var link = mbps * mins * 60 * passes / 8000;
      var need = imaged / ratio;
      var share = Math.min(1, link / need);
      node._state = { ratio: ratio, passes: passes, link: link, need: need, share: share };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(100 * share) + "%</span><span class='fx-big-unit'> of each day's imagery reaches the ground</span>";
      bars.innerHTML = "";
      var max = Math.max(link, imaged);
      [{ label: "Imaged a day (raw)", v: imaged }, { label: "To send after compression", v: need }, { label: "Link capacity a day", v: link, me: true }].forEach(function (r) {
        var row = el("div", { class: "fx-bar-row" + (r.me ? " me" : "") }, bars);
        el("span", { class: "fx-bar-label" }, row, r.label);
        var track = el("span", { class: "fx-bar-track" }, row);
        el("span", { class: "fx-bar-fill", style: "width:" + (100 * r.v / max) + "%" }, track);
        el("span", { class: "fx-bar-val" }, row, fmt(r.v) + " GB");
      });
      out.innerHTML = share >= 1 ? "<strong>Everything gets down.</strong> Spare capacity: " + fmt(link - need) + " GB a day." : "<strong>" + fmt(need - link) + " GB a day stays on board</strong> or is never taken.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Compression ratio", 1, 20, 0.5, ratio, function (v) { ratio = v; draw(); }, function (v) { return fmt(v, 1) + " : 1"; });
    slider(body, "Ground-station passes a day", 1, 16, 1, passes, function (v) { passes = v; draw(); }, function (v) { return fmt(v); });
  };

  /* ---------- 10. Graham's rearrangement: make every running total different ---------- */
  FIGS.rearrange = function (node, cfg) {
    var p = cfg.p, order = cfg.start.slice();
    var body = frame(node, cfg.title || "Reorder the numbers so no running total repeats", cfg.note);
    var row = el("div", { class: "fx-toggles", role: "group" }, body);
    var s = svg("svg", { viewBox: "0 0 400 190", class: "fx-svg", role: "img", "aria-label": "Clock of remainders modulo " + p }, body);
    var out = el("p", { class: "fx-readout" }, body);
    var picked = -1;
    function pos(r, rad) { var a = -Math.PI / 2 + 2 * Math.PI * r / p; return [200 + rad * Math.cos(a), 95 + rad * Math.sin(a)]; }
    function draw() {
      row.innerHTML = "";
      order.forEach(function (v, i) {
        var b = el("button", { type: "button", class: "fx-tog", "aria-pressed": String(i === picked) }, row, String(v));
        b.addEventListener("click", function () {
          if (picked < 0) picked = i;
          else { var t = order[picked]; order[picked] = order[i]; order[i] = t; picked = -1; }
          draw();
        });
      });
      s.innerHTML = "";
      var sums = [], tot = 0, hits = {};
      order.forEach(function (v) { tot = (tot + v) % p; sums.push(tot); hits[tot] = (hits[tot] || 0) + 1; });
      for (var r = 0; r < p; r++) {
        var c = pos(r, 72), bad = hits[r] > 1;
        svg("circle", { cx: c[0], cy: c[1], r: 13, style: "fill:" + (bad ? "var(--bad-soft)" : hits[r] ? "var(--moss)" : "var(--paper-2)") + ";stroke:" + (bad ? "var(--bad)" : "var(--hair)") }, s);
        var t = svg("text", { x: c[0], y: c[1] + 4, "text-anchor": "middle", class: "fx-svg-small" }, s); t.textContent = String(r);
      }
      var d = "";
      sums.forEach(function (r, i) { var c = pos(r, 56); d += (i ? "L" : "M") + c[0] + "," + c[1]; });
      svg("path", { d: d, style: "fill:none;stroke:var(--forest);stroke-width:2" }, s);
      var dup = sums.filter(function (r) { return hits[r] > 1; });
      var valid = dup.length === 0;
      node._state = { valid: valid, order: order.slice() };
      out.innerHTML = "Running totals (mod " + p + "): <strong>" + sums.join(" → ") + "</strong>. " +
        (valid ? "<strong>All different.</strong> A valid ordering." : "<strong>" + dup[0] + " repeats.</strong> Tap two numbers to swap them.");
      if (node._autoCheck) node._autoCheck();
    }
    draw();
  };

  /* ---------- 11. A unique game: label the nodes to satisfy edge rules mod k ---------- */
  FIGS.uniquegame = function (node, cfg) {
    var k = cfg.k, n = cfg.nodes, edges = cfg.edges, lab = [];
    for (var i = 0; i < n; i++) lab.push(0);
    var body = frame(node, cfg.title || "Label the dots to satisfy the rules", cfg.note);
    var s = svg("svg", { viewBox: "0 0 400 220", class: "fx-svg", role: "img", "aria-label": "A small unique game with " + n + " dots" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    var reset = el("button", { type: "button", class: "fx-btn ghost" }, body, "Set all to 0");
    function pos(i) { var a = -Math.PI / 2 + 2 * Math.PI * i / n; return [200 + 120 * Math.cos(a), 110 + 88 * Math.sin(a)]; }
    function ok(e) { return ((lab[e[1]] - lab[e[0]] - e[2]) % k + k) % k === 0; }
    function draw() {
      s.innerHTML = "";
      var sat = 0;
      edges.forEach(function (e) {
        var a = pos(e[0]), b = pos(e[1]), good = ok(e);
        if (good) sat++;
        svg("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], style: "stroke:" + (good ? "var(--forest)" : "var(--bad)") + ";stroke-width:" + (good ? 2 : 3) + (good ? "" : ";stroke-dasharray:6 4") }, s);
        var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        svg("rect", { x: mx - 15, y: my - 10, width: 30, height: 18, rx: 4, style: "fill:var(--paper);stroke:var(--hair)" }, s);
        var t = svg("text", { x: mx, y: my + 3, "text-anchor": "middle", class: "fx-svg-small" }, s);
        t.textContent = "+" + e[2];
      });
      lab.forEach(function (v, i) {
        var c = pos(i);
        var g = svg("g", { tabindex: "0", role: "button", "aria-label": "Dot " + String.fromCharCode(65 + i) + ", label " + v, style: "cursor:pointer" }, s);
        svg("circle", { cx: c[0], cy: c[1], r: 17, style: "fill:var(--paper-2);stroke:var(--ink);stroke-width:1.5" }, g);
        var t = svg("text", { x: c[0], y: c[1] + 5, "text-anchor": "middle", class: "fx-svg-label" }, g);
        t.textContent = String(v);
        var nm = svg("text", { x: c[0] + 22, y: c[1] - 14, class: "fx-svg-small" }, g);
        nm.textContent = String.fromCharCode(65 + i);
        function bump() { lab[i] = (lab[i] + 1) % k; draw(); }
        g.addEventListener("click", bump);
        g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); bump(); } });
      });
      node._state = { sat: sat, total: edges.length, labels: lab.slice() };
      out.innerHTML = "<strong>" + sat + " of " + edges.length + " rules satisfied.</strong> A rule \"+c\" on the line from X to Y means Y = X + c, counting mod " + k + ". Tap a dot to change its label.";
      if (node._autoCheck) node._autoCheck();
    }
    reset.addEventListener("click", function () { for (var i = 0; i < n; i++) lab[i] = 0; draw(); });
    draw();
  };

  /* ---------- 12. Weighing a galaxy by how fast its stars move ---------- */
  FIGS.darkspeed = function (node, cfg) {
    var body = frame(node, cfg.title || "How much dark matter fits the measured speed?", cfg.note);
    var big = el("div", { class: "fx-big" }, body);
    var bars = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    var ratio = 0, lo = cfg.measured - cfg.minus, hi = cfg.measured + cfg.plus;
    function draw() {
      // Speed grows with the square root of the mass inside the galaxy.
      var sigma = cfg.starsOnly * Math.sqrt(1 + ratio);
      var inside = sigma >= lo && sigma <= hi;
      node._state = { ratio: ratio, sigma: sigma, inside: inside };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(sigma, 1) + "</span><span class='fx-big-unit'> km/s predicted star speed</span>";
      bars.innerHTML = "";
      var max = Math.max(cfg.halo, sigma) * 1.05;
      [{ label: "Measured (upper error)", v: hi }, { label: "Measured", v: cfg.measured }, { label: "Stars only", v: cfg.starsOnly }, { label: "Normal dark-matter halo", v: cfg.halo }, { label: "Your galaxy", v: sigma, me: true }].forEach(function (r) {
        var row = el("div", { class: "fx-bar-row" + (r.me ? " me" : "") }, bars);
        el("span", { class: "fx-bar-label" }, row, r.label);
        var track = el("span", { class: "fx-bar-track" }, row);
        el("span", { class: "fx-bar-fill", style: "width:" + (100 * r.v / max) + "%" }, track);
        el("span", { class: "fx-bar-val" }, row, fmt(r.v, 1) + " km/s");
      });
      out.innerHTML = inside ? "<strong>Fits the measurement.</strong> It lies between " + fmt(lo, 1) + " and " + fmt(hi, 1) + " km/s." : "<strong>Too fast.</strong> The stars would move faster than the measurement allows.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Dark matter for each unit of star mass", 0, cfg.max || 10, 0.1, 0, function (v) { ratio = v; draw(); }, function (v) { return fmt(v, 1) + " : 1"; });
  };

  FIGS.timeline = function (node, cfg) {
    var body = frame(node, cfg.title, null);
    var line = el("div", { class: "fx-tl" }, body);
    var detail = el("div", { class: "fx-tl-detail", "aria-live": "polite" }, body);
    var t0 = Date.parse(cfg.events[0].date), t1 = Date.parse(cfg.events[cfg.events.length - 1].date);
    var btns = cfg.events.map(function (e, i) {
      var b = el("button", { type: "button", class: "fx-tl-dot", style: "left:" + (4 + 92 * (Date.parse(e.date) - t0) / (t1 - t0)) + "%", "aria-label": e.label }, line);
      b.addEventListener("click", function () { show(i); });
      return b;
    });
    var nav = el("div", { class: "fx-tl-nav" }, body);
    var prev = el("button", { type: "button", class: "fx-btn ghost" }, nav, "← Earlier");
    var next = el("button", { type: "button", class: "fx-btn ghost" }, nav, "Later →");
    var cur = 0;
    function show(i) {
      cur = Math.max(0, Math.min(cfg.events.length - 1, i));
      btns.forEach(function (b, j) { b.setAttribute("aria-pressed", String(j === cur)); });
      var e = cfg.events[cur];
      detail.innerHTML = "<span class='fx-tl-date'>" + e.label + "</span><span class='fx-tl-text'>" + e.text + "</span>";
    }
    prev.addEventListener("click", function () { show(cur - 1); });
    next.addEventListener("click", function () { show(cur + 1); });
    show(cfg.events.length - 1);
  };

  /* ---------- 14. Zero-free strip: how far from the edge the zeta zeros must stay ---------- */
  FIGS.zerostrip = function (node, cfg) {
    var body = frame(node, cfg.title || "How a zero-free strip tightens the prime count", cfg.note);
    var s = svg("svg", { viewBox: "0 0 400 120", class: "fx-svg", role: "img", "aria-label": "The critical strip, with the region where zeta zeros may lie" }, body);
    var X = function (re) { return 40 + 320 * re; };
    svg("rect", { x: X(0), y: 20, width: 320, height: 60, class: "fx-paper2" }, s);
    var free1 = svg("rect", { x: X(1), y: 20, width: 0, height: 60, class: "fx-forest" }, s);
    var free0 = svg("rect", { x: X(0), y: 20, width: 0, height: 60, class: "fx-forest" }, s);
    svg("rect", { x: X(0.5) - 1, y: 20, width: 2, height: 60, class: "fx-ink" }, s);
    [[0, "0"], [0.5, "1/2"], [1, "1"]].forEach(function (t) {
      svg("text", { x: X(t[0]), y: 98, class: "fx-svg-small", "text-anchor": "middle" }, s).textContent = t[1];
    });
    svg("text", { x: 200, y: 114, class: "fx-svg-small", "text-anchor": "middle" }, s).textContent = "REAL PART OF s";
    var lab = svg("text", { x: 200, y: 14, class: "fx-svg-small", "text-anchor": "middle" }, s);
    var big = el("div", { class: "fx-big" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    var opt = cfg.options[0], k = cfg.start || 12;
    function draw() {
      var sg = opt.sigma, w = 320 * (1 - sg);
      free1.setAttribute("x", X(sg)); free1.setAttribute("width", w); free0.setAttribute("width", w);
      lab.textContent = sg >= 1 ? "NO FIXED ZERO-FREE STRIP" : "GREEN: NO ZEROS ALLOWED (WIDTH " + fmt(1 - sg, 3) + " EACH SIDE)";
      var rel = sg >= 1 ? null : Math.pow(10, k * (sg - 1));
      node._state = { sigma: sg, k: k, rel: rel === null ? 1 : rel };
      if (rel === null) {
        big.innerHTML = "<span class='fx-big-num'>?</span><span class='fx-big-unit'> no power-saving guarantee</span>";
        out.innerHTML = "<strong>No fixed strip.</strong> The known zero-free regions shrink toward the line 1, so the error in counting primes up to 10<sup>" + k + "</sup> shrinks more slowly than any power of x.";
      } else {
        big.innerHTML = "<span class='fx-big-num'>" + (rel >= 0.001 ? fmt(100 * rel, rel >= 0.1 ? 0 : 2) + "%" : "10<sup>" + fmt(k * (sg - 1) + 2, 1) + "</sup>%") + "</span><span class='fx-big-unit'> error bound, as a share of the count</span>";
        out.innerHTML = "Counting primes up to <strong>10<sup>" + k + "</sup></strong>: the error is at most about x<sup>" + opt.text + "</sup> = 10<sup>" + fmt(k * sg, 1) + "</sup>, out of roughly x = 10<sup>" + k + "</sup>.";
      }
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, cfg.options.map(function (o) { return o.label; }), function (i) { opt = cfg.options[i]; draw(); });
    slider(body, "Count primes up to x = 10^k", cfg.min || 4, cfg.max || 30, 1, k, function (v) { k = v; draw(); }, function (v) { return "k = " + fmt(v); });
  };

  /* ---------- glossary pop-ups ---------- */
  function glossary() {
    var tip = el("div", { class: "fx-tip", role: "tooltip", hidden: "" }, document.body);
    var openFor = null;
    function place(t) {
      var r = t.getBoundingClientRect();
      tip.style.left = Math.max(12, Math.min(window.innerWidth - 292, r.left + window.scrollX)) + "px";
      tip.style.top = (r.bottom + window.scrollY + 8) + "px";
    }
    var hoverDev = !!(window.matchMedia && window.matchMedia("(hover: hover)").matches);
    document.querySelectorAll("dfn[data-def]").forEach(function (t) {
      t.setAttribute("tabindex", "0");
      t.setAttribute("role", "button");
      function open() { tip.innerHTML = "<strong>" + t.textContent + "</strong> " + t.getAttribute("data-def"); tip.hidden = false; place(t); openFor = t; }
      t.addEventListener("click", function (ev) { ev.stopPropagation(); if (!hoverDev && openFor === t && !tip.hidden) { tip.hidden = true; openFor = null; } else open(); });
      t.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); open(); } if (ev.key === "Escape") tip.hidden = true; });
      if (hoverDev) {
        t.addEventListener("mouseenter", open);
        t.addEventListener("mouseleave", function () { if (openFor === t) { tip.hidden = true; openFor = null; } });
      }
    });
    document.addEventListener("click", function () { tip.hidden = true; openFor = null; });
    window.addEventListener("resize", function () { if (openFor && !tip.hidden) place(openFor); });
  }

  /* ---------- 25 Oct 2026 (v2) figures ---------- */
  // Small line chart: series = [{pts:[[x,y]...], cls}], refs = [{y, label}]
  function lineChart(parent, opt) {
    var W = 400, H = 210, L = 44, Rm = 12, T = 12, B = 30;
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fx-svg", role: "img", "aria-label": opt.label || "Chart" }, parent);
    var X = function (x) { return L + (W - L - Rm) * (x - opt.x0) / (opt.x1 - opt.x0); };
    var Y = function (y) { return T + (H - T - B) * (1 - (y - opt.y0) / (opt.y1 - opt.y0)); };
    svg("line", { x1: L, y1: H - B, x2: W - Rm, y2: H - B, class: "fx-axis-line" }, s);
    svg("line", { x1: L, y1: T, x2: L, y2: H - B, class: "fx-axis-line" }, s);
    (opt.yticks || []).forEach(function (t) { var tx = svg("text", { x: L - 6, y: Y(t) + 3, "text-anchor": "end", class: "fx-svg-small" }, s); tx.textContent = (opt.yfmt ? opt.yfmt(t) : t); });
    (opt.xticks || []).forEach(function (t) { var tx = svg("text", { x: X(t), y: H - B + 14, "text-anchor": "middle", class: "fx-svg-small" }, s); tx.textContent = (opt.xfmt ? opt.xfmt(t) : t); });
    if (opt.xlabel) { var xl = svg("text", { x: W - Rm, y: H - 3, "text-anchor": "end", class: "fx-svg-small" }, s); xl.textContent = opt.xlabel; }
    var g = svg("g", null, s);
    return {
      draw: function (series, refs) {
        while (g.firstChild) g.removeChild(g.firstChild);
        (refs || []).forEach(function (r) {
          svg("line", { x1: L, x2: W - Rm, y1: Y(r.y), y2: Y(r.y), class: "fx-cursor" }, g);
          var t = svg("text", { x: W - Rm - 2, y: Y(r.y) - 4, "text-anchor": "end", class: "fx-svg-small" }, g); t.textContent = r.label;
        });
        series.forEach(function (se) {
          var d = se.pts.map(function (p, i) { var y = Math.max(opt.y0, Math.min(opt.y1, p[1])); return (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(y).toFixed(1); }).join("");
          svg("path", { d: d, class: se.cls || "fx-line-vol" }, g);
          if (se.label) { var last = se.pts[se.pts.length - 1]; var t = svg("text", { x: X(last[0]) - 2, y: Y(Math.max(opt.y0, Math.min(opt.y1, last[1]))) - 6, "text-anchor": "end", class: "fx-svg-small" + (se.cls === "fx-line-surf" ? " fx-surf-label" : "") }, g); t.textContent = se.label; }
        });
      }
    };
  }
  function bars(parent, rows, max, fmtv) {
    parent.innerHTML = "";
    rows.forEach(function (r) {
      var row = el("div", { class: "fx-bar-row" + (r.me ? " me" : "") }, parent);
      el("span", { class: "fx-bar-label" }, row, r.label);
      var track = el("span", { class: "fx-bar-track" }, row);
      el("span", { class: "fx-bar-fill", style: "width:" + Math.max(0, Math.min(100, 100 * r.v / max)) + "%" }, track);
      el("span", { class: "fx-bar-val" }, row, fmtv(r.v));
    });
  }

  /* Debt snowball: debt ratio next year = debt × (1 + r) / (1 + g) − primary balance */
  FIGS.snowball = function (node, cfg) {
    var body = frame(node, cfg.title || "When does debt stop growing on its own?", cfg.note);
    var d0 = cfg.debt || 119, r = cfg.r || 3, g = cfg.g || 3, pb = cfg.pb != null ? cfg.pb : -2;
    var big = el("div", { class: "fx-big" }, body);
    var chart = lineChart(body, { x0: 0, x1: 10, y0: cfg.y0 || 80, y1: cfg.y1 || 180, yticks: [100, 120, 140, 160], xticks: [0, 5, 10], xfmt: function (t) { return "year " + t; }, yfmt: function (t) { return t + "%"; }, label: "Debt as a share of GDP over ten years" });
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var d = d0, pts = [[0, d]];
      for (var t = 1; t <= 10; t++) { d = d * (1 + r / 100) / (1 + g / 100) - pb; pts.push([t, d]); }
      var need = d0 * (r - g) / (100 + g);
      node._state = { r: r, g: g, pb: pb, d0: d0, d10: d, need: need };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(d, 0) + "%</span><span class='fx-big-unit'> of GDP after ten years (starts at " + fmt(d0, 0) + "%)</span>";
      chart.draw([{ pts: pts, cls: "fx-line-surf", label: "debt" }], [{ y: d0, label: "today " + fmt(d0, 0) + "%" }]);
      out.innerHTML = "To hold debt flat at these rates the budget needs a primary balance of <strong>" + (need >= 0 ? "+" : "") + fmt(need, 1) + "% of GDP</strong>. " +
        (r > g ? "Interest above growth makes the pile grow by itself." : "Growth at or above interest shrinks the ratio by itself.");
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Average interest rate on the debt", 1, 6, 0.1, r, function (v) { r = v; draw(); }, function (v) { return fmt(v, 1) + "%"; });
    slider(body, "Nominal growth (real growth + inflation)", 0, 6, 0.1, g, function (v) { g = v; draw(); }, function (v) { return fmt(v, 1) + "%"; });
    slider(body, "Primary balance (budget before interest), % of GDP", -5, 3, 0.1, pb, function (v) { pb = v; draw(); }, function (v) { return (v > 0 ? "+" : "") + fmt(v, 1) + "%"; });
  };

  /* Patrons: a two-sided war of attrition with outside supply */
  FIGS.patrons = function (node, cfg) {
    var body = frame(node, cfg.title || "Why outside backers keep a war going", cfg.note);
    var A = cfg.a || "Army", B = cfg.b || "RSF", pa = cfg.pa != null ? cfg.pa : 6, pr = cfg.pr != null ? cfg.pr : 6;
    var own = 2, k = 0.05, floor = 40, max = cfg.max || 6;
    var big = el("div", { class: "fx-big" }, body);
    var chart = lineChart(body, { x0: 0, x1: 60, y0: 0, y1: 200, yticks: [0, 40, 100, 160], xticks: [0, 12, 24, 36, 48, 60], xfmt: function (t) { return t + "m"; }, label: "Fighting strength of each side by month" });
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var a = 100, b = 100, pa1 = [[0, a]], pb1 = [[0, b]], end = null, loser = null, harm = 0;
      for (var m = 1; m <= 60; m++) {
        harm += k * (a + b);
        var na = a + own + pa - k * b, nb = b + own + pr - k * a; a = na; b = nb;
        pa1.push([m, a]); pb1.push([m, b]);
        if (!end && (a < floor || b < floor)) { end = m; loser = a < b ? A : B; break; }
      }
      node._state = { pa: pa, pr: pr, months: end || 999, loser: loser, harm: harm };
      big.innerHTML = end ? "<span class='fx-big-num'>" + end + " months</span><span class='fx-big-unit'> until the " + loser + " must seek talks</span>"
        : "<span class='fx-big-num'>No end</span><span class='fx-big-unit'> in five years: neither side runs short</span>";
      chart.draw([{ pts: pa1, cls: "fx-line-surf", label: A }, { pts: pb1, cls: "fx-line-vol", label: B }], [{ y: floor, label: "too weak to fight on" }]);
      out.innerHTML = "Losses inflicted per month at the end: <strong>" + fmt(k * (a + b), 1) + "</strong> units (more supply means harder fighting, not a faster end).";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Outside supply to the " + A + " (units a month)", 0, max, 1, pa, function (v) { pa = v; draw(); });
    slider(body, "Outside supply to the " + B + " (units a month)", 0, max, 1, pr, function (v) { pr = v; draw(); });
  };

  /* Flywheel: launch cost per flight = fixed costs / launches + hardware thrown away */
  FIGS.flywheel = function (node, cfg) {
    var body = frame(node, cfg.title || "Why launch costs fall with cadence and reuse", cfg.note);
    var L = cfg.launches || 6, reuse = false, R = cfg.reuses || 10;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var F = reuse ? 400 : 300, hw = reuse ? 40 / R + 5 + 20 : 60, fixed = F / L, cost = fixed + hw;
      node._state = { launches: L, reuse: reuse, reuses: R, cost: cost };
      big.innerHTML = "<span class='fx-big-num'>€" + fmt(cost, 0) + "m</span><span class='fx-big-unit'> per launch (model)</span>";
      bars(bx, [{ label: "Share of fixed costs (factories, pads, staff)", v: fixed }, { label: "Hardware used up each flight", v: hw }, { label: "Total per launch", v: cost, me: true }], Math.max(120, cost), function (v) { return "€" + fmt(v, 0) + "m"; });
      out.innerHTML = reuse ? "Reusable: the booster flies up to " + R + " times, but recovery adds fixed costs." : "Expendable: every flight throws away a whole rocket.";
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, ["Expendable rocket", "Reusable first stage"], function (i) { reuse = i === 1; draw(); });
    slider(body, "Launches a year", 2, 160, 1, L, function (v) { L = v; draw(); });
    slider(body, "Flights per reusable booster", 1, 30, 1, R, function (v) { R = v; draw(); });
  };

  /* Mandate: the interest-rate gap a central bank needs to hold its currency */
  FIGS.mandate = function (node, cfg) {
    var body = frame(node, cfg.title || "What a doubt about the central bank costs", cfg.note);
    var rate = cfg.rate || 5.75, fed = cfg.fed || 3.875, doubt = false, base = cfg.base || 1.5, extra = cfg.extra || 1;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var gap = rate - fed, need = base + (doubt ? extra : 0), steady = gap >= need - 1e-9;
      node._state = { rate: rate, doubt: doubt, steady: steady, gap: gap, need: need };
      big.innerHTML = steady ? "<span class='fx-big-num'>Money stays</span><span class='fx-big-unit'> the rupiah holds</span>"
        : "<span class='fx-big-num'>Money leaves</span><span class='fx-big-unit'> the rupiah weakens</span>";
      bars(bx, [{ label: "Extra return over US rates on offer", v: gap, me: true }, { label: "Extra return investors demand", v: need }, { label: "Borrowers' cost above a 4.5% rate", v: rate - 4.5 }], 4, function (v) { return fmt(v, 2) + " pts"; });
      out.innerHTML = "Policy rate <strong>" + fmt(rate, 2) + "%</strong>; US rate taken as " + fmt(fed, 3) + "%, the middle of the Fed's range.";
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, ["Investors trust the bank", "Investors doubt its independence"], function (i) { doubt = i === 1; draw(); });
    slider(body, "Bank Indonesia's policy rate", 4.5, 7.5, 0.25, rate, function (v) { rate = v; draw(); }, function (v) { return fmt(v, 2) + "%"; });
  };

  /* Hedge: an AI crash pulls yields down, unless inflation stops the fall */
  FIGS.hedge = function (node, cfg) {
    var body = frame(node, cfg.title || "Can an AI crash and a debt scare happen together?", cfg.note);
    var start = cfg.start || 5.0, fall = 0, oil = false, sens = cfg.sens || 0.05, sensOil = cfg.sensOil || 0.02, oilAdd = cfg.oilAdd || 0.5;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var y = start + (oil ? oilAdd : 0) - fall * (oil ? sensOil : sens);
      node._state = { fall: fall, oil: oil, yield: y };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(y, 2) + "%</span><span class='fx-big-unit'> 10-year Treasury yield (model)</span>";
      bars(bx, [{ label: "Yearly interest on $1trn of new 10-year debt", v: y * 10, me: true }, { label: "Same at Friday's 5.00%", v: start * 10 }], 80, function (v) { return "$" + fmt(v, 0) + "bn"; });
      out.innerHTML = (y < start ? "The crash helps the borrower: debt gets cheaper." : "Debt gets dearer even as shares fall: both fears at once.");
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, ["No oil shock", "Oil shock keeps inflation high"], function (i) { oil = i === 1; draw(); });
    slider(body, "Fall in AI and chip shares", 0, 50, 1, fall, function (v) { fall = v; draw(); }, function (v) { return "−" + v + "%"; });
  };

  /* Coalition: build 61 of 120 seats from a final poll */
  FIGS.coalition = function (node, cfg) {
    var body = frame(node, cfg.title || "Can anyone reach 61 seats?", cfg.note);
    var polls = cfg.polls, cur = 0, picked = {};
    var big = el("div", { class: "fx-big" }, body);
    var track = el("div", { class: "fx-bars" }, body);
    var chips = el("div", { class: "fx-toggles" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function seatsOf(name) { return polls[cur].seats[name] || 0; }
    function draw() {
      var n = 0, arab = false, bibi = false;
      cfg.parties.forEach(function (p) { if (picked[p.name]) { n += seatsOf(p.name); if (p.bloc === "arab") arab = true; if (p.bloc === "netanyahu") bibi = true; } });
      node._state = { seats: n, arab: arab, bibi: bibi, lead: !!picked[cfg.lead], poll: polls[cur].name };
      big.innerHTML = "<span class='fx-big-num'>" + n + "</span><span class='fx-big-unit'> of 120 seats · " + (n >= 61 ? "a majority" : (61 - n) + " short of 61") + "</span>";
      bars(track, [{ label: "Your coalition", v: n, me: true }, { label: "Majority line", v: 61 }], 120, function (v) { return fmt(v); });
      chips.innerHTML = "";
      cfg.parties.forEach(function (p) {
        var s = seatsOf(p.name);
        var b = el("button", { type: "button", class: "fx-party", "aria-pressed": String(!!picked[p.name]) }, chips, p.name + " " + s);
        if (s === 0) { b.disabled = true; picked[p.name] = false; b.setAttribute("aria-pressed", "false"); b.textContent = p.name + " · below threshold"; }
        b.addEventListener("click", function () { picked[p.name] = !picked[p.name]; draw(); });
      });
      out.innerHTML = "Blocs in this poll: " + cfg.blocs.map(function (bl) { var t = 0; cfg.parties.forEach(function (p) { if (p.bloc === bl.key) t += seatsOf(p.name); }); return bl.label + " " + t; }).join(" · ") + ".";
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, polls.map(function (p) { return p.name; }), function (i) { cur = i; draw(); });
    body.appendChild(chips); body.appendChild(out);
  };

  /* ---------- Reusable explanatory visuals (from 25 Oct 2026 v3) ----------
     Static diagrams use frameViz(): a visible heading (cfg.title) and an optional note (cfg.note).
     All colours come from CSS classes in brief.css (.vz-*), which use only the site's variables. */
  var vzId = 0;
  function frameViz(node, cfg, kicker) {
    node.innerHTML = "";
    node.classList.add("vz");
    var head = el("div", { class: "fx-head" }, node);
    el("span", { class: "fx-kicker" }, head, kicker || "Diagram");
    el("span", { class: "fx-title" }, head, cfg.title || "");
    var body = el("div", { class: "fx-body" }, node);
    if (cfg.title) el("p", { class: "vz-h" }, body, cfg.title);
    if (cfg.note) el("p", { class: "fx-note" }, node, cfg.note);
    return body;
  }
  // Wrap text into lines of at most n characters.
  function wrap(text, n) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) { if ((cur + " " + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); });
    if (cur) lines.push(cur);
    return lines;
  }
  function svgText(parent, x, y, lines, cls, anchor, lh) {
    var t = svg("text", { x: x, y: y, class: cls, "text-anchor": anchor || "middle" }, parent);
    lines.forEach(function (ln, i) { var s = svg("tspan", { x: x, dy: i ? (lh || 13) : 0 }, t); s.textContent = ln; });
    return t;
  }
  function marker(s, id, cls) {
    var defs = svg("defs", null, s);
    var m = svg("marker", { id: id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    svg("path", { d: "M0,0 L10,5 L0,10 z", class: cls || "vz-arrowhead" }, m);
  }

  /* flow: boxes on a grid joined by labelled arrows.
     cfg: {title, note, cols, nodes:[{id,label,col,row,kind:"plain|good|bad|accent|ink"}],
           edges:[{from,to,label,dashed,side:"left|right" (route a loop around the side)}]} */
  FIGS.flow = function (node, cfg) {
    var body = frameViz(node, cfg, cfg.kicker);
    var W = 360, cols = cfg.cols || 2, gapX = cfg.gapX || (cols > 2 ? 14 : 34), padX = cfg.loop ? 26 : 6;
    var bw = (W - 2 * padX - gapX * (cols - 1)) / cols, chars = Math.floor((bw - 12) / 6.4), lh = 13.5, gapY = 34;
    var rows = 0, byId = {};
    cfg.nodes.forEach(function (n) { n._lines = wrap(n.label, chars); n._h = 14 + n._lines.length * lh; rows = Math.max(rows, n.row + 1); byId[n.id] = n; });
    var rowH = []; for (var r = 0; r < rows; r++) rowH[r] = 0;
    cfg.nodes.forEach(function (n) { rowH[n.row] = Math.max(rowH[n.row], n._h); });
    var rowY = [], y = 6; for (r = 0; r < rows; r++) { rowY[r] = y; y += rowH[r] + gapY; }
    var H = y - gapY + 6;
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fx-svg vz-svg", role: "img", "aria-label": cfg.title || "Flow diagram" }, body);
    var mid = "vzm" + (++vzId); marker(s, mid);
    cfg.nodes.forEach(function (n) {
      var span = n.span || 1, w = bw * span + gapX * (span - 1);
      n._x = padX + n.col * (bw + gapX); n._w = w; n._y = rowY[n.row] + (rowH[n.row] - n._h) / 2;
      n._cx = n._x + w / 2; n._cy = n._y + n._h / 2;
      if (span > 1) { n._lines = wrap(n.label, Math.floor((w - 12) / 6.4)); }
    });
    var eg = svg("g", null, s), ng = svg("g", null, s), lg = svg("g", null, s);
    function edgePt(n, tx, ty) {
      var dx = tx - n._cx, dy = ty - n._cy;
      if (Math.abs(dx) * n._h > Math.abs(dy) * n._w) return [n._cx + Math.sign(dx) * n._w / 2, n._cy + dy * (n._w / 2) / Math.abs(dx || 1)];
      return [n._cx + dx * (n._h / 2) / Math.abs(dy || 1), n._cy + Math.sign(dy) * n._h / 2];
    }
    cfg.edges.forEach(function (e) {
      var a = byId[e.from], b = byId[e.to], d, lx, ly;
      if (e.side) {
        var sx = e.side === "left" ? -1 : 1;
        var ax = e.side === "left" ? a._x : a._x + a._w, bx = e.side === "left" ? b._x : b._x + b._w;
        var ox = (e.side === "left" ? Math.min(a._x, b._x) : Math.max(a._x + a._w, b._x + b._w)) + sx * 16;
        d = "M" + ax + "," + a._cy + " L" + ox + "," + a._cy + " L" + ox + "," + b._cy + " L" + (bx + sx * 2) + "," + b._cy;
        lx = ox; ly = (a._cy + b._cy) / 2;
      } else {
        var p = edgePt(a, b._cx, b._cy), q = edgePt(b, a._cx, a._cy);
        d = "M" + p[0].toFixed(1) + "," + p[1].toFixed(1) + " L" + q[0].toFixed(1) + "," + q[1].toFixed(1);
        lx = (p[0] + q[0]) / 2; ly = (p[1] + q[1]) / 2;
      }
      svg("path", { d: d, class: "vz-edge" + (e.dashed ? " dashed" : ""), "marker-end": "url(#" + mid + ")" }, eg);
      if (e.label && e.side) {
        var rt = svg("text", { x: lx, y: ly, class: "vz-edge-label strong", "text-anchor": "middle", transform: "rotate(-90 " + lx.toFixed(1) + " " + ly.toFixed(1) + ") translate(0 -5)" }, lg);
        rt.textContent = e.label;
      } else if (e.label) {
        var lines = wrap(e.label, a.row === b.row ? Math.max(6, Math.floor((gapX - 10) / 5.6)) : 30), tw = Math.max.apply(null, lines.map(function (l) { return l.length; })) * 5.6 + 8, th = lines.length * 11 + 4;
        svg("rect", { x: lx - tw / 2, y: ly - th / 2, width: tw, height: th, class: "vz-label-bg" }, lg);
        svgText(lg, lx, ly - th / 2 + 11, lines, "vz-edge-label", "middle", 11);
      }
    });
    cfg.nodes.forEach(function (n) {
      svg("rect", { x: n._x, y: n._y, width: n._w, height: n._h, class: "vz-node " + (n.kind || "plain") }, ng);
      svgText(ng, n._cx, n._y + 7 + lh - 3, n._lines, "vz-node-text " + (n.kind || "plain"), "middle", lh);
    });
  };
  // actors: the same engine, read as "who backs whom" (backers in column 0, clients in column 1).
  FIGS.actors = function (node, cfg) { cfg.kicker = cfg.kicker || "Who backs whom"; FIGS.flow(node, cfg); };

  /* steps: an illustrated sequence. cfg: {title, note, steps:[{pic, title, text}]}
     pic names come from PICS below; unknown names draw nothing. */
  var PICS = {};
  function pic(parent, name) {
    var s = svg("svg", { viewBox: "0 0 120 64", class: "vz-pic", "aria-hidden": "true" }, parent);
    (PICS[name] || function () {})(s);
    return s;
  }
  function P(s, tag, a) { return svg(tag, a, s); }
  // Malaria: red cell (circle) and parasite (small oval) at four stages.
  PICS.cell1 = function (s) { P(s, "circle", { cx: 74, cy: 32, r: 26, class: "vz-p-cell" }); P(s, "ellipse", { cx: 30, cy: 32, rx: 11, ry: 7, class: "vz-p-bug" }); P(s, "path", { d: "M44,32 L46,32", class: "vz-p-line" }); };
  PICS.cell2 = function (s) { P(s, "circle", { cx: 74, cy: 32, r: 26, class: "vz-p-cell" }); P(s, "ellipse", { cx: 41, cy: 32, rx: 11, ry: 7, class: "vz-p-bug" }); [-8, 0, 8].forEach(function (d) { P(s, "rect", { x: 47, y: 30 + d, width: 5, height: 4, class: "vz-p-anchor" }); }); };
  PICS.cell3 = function (s) { P(s, "path", { d: "M74,6 A26,26 0 1,1 74,58 C62,50 60,40 58,32 C60,24 62,14 74,6 z", class: "vz-p-cell" }); P(s, "ellipse", { cx: 58, cy: 32, rx: 11, ry: 7, class: "vz-p-bug" }); P(s, "path", { d: "M36,32 L44,32 M40,28 L44,32 L40,36", class: "vz-p-line" }); };
  PICS.cell4 = function (s) { P(s, "circle", { cx: 74, cy: 32, r: 26, class: "vz-p-cell" }); P(s, "ellipse", { cx: 76, cy: 32, rx: 11, ry: 7, class: "vz-p-bug" }); P(s, "circle", { cx: 76, cy: 32, r: 15, class: "vz-p-ring" }); };
  PICS.rocket = function (s) { P(s, "path", { d: "M60,6 C68,14 70,30 68,44 L52,44 C50,30 52,14 60,6 z", class: "vz-p-ink" }); P(s, "path", { d: "M52,36 L44,48 L53,46 z M68,36 L76,48 L67,46 z", class: "vz-p-ink" }); P(s, "path", { d: "M55,48 L60,60 L65,48 z", class: "vz-p-hot" }); };
  PICS.mars = function (s) { P(s, "circle", { cx: 50, cy: 34, r: 22, class: "vz-p-hot" }); P(s, "circle", { cx: 92, cy: 18, r: 6, class: "vz-p-ink" }); P(s, "path", { d: "M50,10 A40,26 0 0,1 100,30", class: "vz-p-orbit" }); };
  PICS.scoop = function (s) { P(s, "path", { d: "M10,52 Q60,34 110,52 L110,64 L10,64 z", class: "vz-p-ground" }); P(s, "rect", { x: 48, y: 14, width: 24, height: 18, class: "vz-p-ink" }); P(s, "path", { d: "M52,32 L46,46 M68,32 L74,46 M60,32 L60,44", class: "vz-p-line" }); };
  PICS.earth = function (s) { P(s, "circle", { cx: 72, cy: 34, r: 22, class: "vz-p-sea" }); P(s, "path", { d: "M58,26 q8,-8 16,0 q4,8 -6,12 q-8,2 -10,-12 z", class: "vz-p-land" }); P(s, "path", { d: "M14,10 L40,26", class: "vz-p-line" }); P(s, "circle", { cx: 40, cy: 26, r: 4, class: "vz-p-ink" }); };
  PICS.school = function (s) { P(s, "path", { d: "M30,30 L60,12 L90,30 z", class: "vz-p-ink" }); P(s, "rect", { x: 34, y: 30, width: 52, height: 26, class: "vz-p-cell" }); P(s, "path", { d: "M40,40 L80,52 M80,40 L40,52", class: "vz-p-bad" }); };
  PICS.fire = function (s) { P(s, "path", { d: "M60,58 C40,58 38,38 50,26 C50,36 56,36 56,30 C56,20 62,12 66,6 C68,20 82,28 78,44 C76,54 70,58 60,58 z", class: "vz-p-hot" }); };
  PICS.tv = function (s) { P(s, "rect", { x: 30, y: 10, width: 60, height: 38, class: "vz-p-cell" }); P(s, "circle", { cx: 60, cy: 26, r: 7, class: "vz-p-ink" }); P(s, "path", { d: "M50,46 Q60,34 70,46 M50,58 L70,58 M60,48 L60,58", class: "vz-p-line" }); };
  PICS.moon = function (s) { P(s, "path", { d: "M70,8 A24,24 0 1,0 86,48 A20,20 0 1,1 70,8 z", class: "vz-p-ink" }); P(s, "rect", { x: 18, y: 40, width: 30, height: 18, class: "vz-p-cell" }); };
  PICS.ban = function (s) { P(s, "circle", { cx: 60, cy: 32, r: 24, class: "vz-p-ring-bad" }); P(s, "path", { d: "M43,15 L77,49", class: "vz-p-bad" }); };
  PICS.satellite = function (s) { P(s, "rect", { x: 52, y: 22, width: 16, height: 16, class: "vz-p-ink" }); P(s, "rect", { x: 22, y: 26, width: 28, height: 8, class: "vz-p-sea" }); P(s, "rect", { x: 70, y: 26, width: 28, height: 8, class: "vz-p-sea" }); P(s, "path", { d: "M60,38 L60,50 M52,58 Q60,48 68,58", class: "vz-p-line" }); };
  PICS.drone = function (s) { P(s, "path", { d: "M30,32 L90,32 M60,22 L60,42", class: "vz-p-line" }); [30, 90].forEach(function (x) { P(s, "ellipse", { cx: x, cy: 26, rx: 12, ry: 3, class: "vz-p-ink" }); }); P(s, "rect", { x: 52, y: 28, width: 16, height: 10, class: "vz-p-ink" }); P(s, "path", { d: "M14,52 L106,52", class: "vz-p-bad" }); };
  PICS.speed = function (s) { P(s, "path", { d: "M20,52 A40,40 0 0,1 100,52", class: "vz-p-orbit" }); P(s, "path", { d: "M60,52 L36,26", class: "vz-p-bad" }); P(s, "circle", { cx: 60, cy: 52, r: 4, class: "vz-p-ink" }); };
  PICS.check = function (s) { P(s, "circle", { cx: 60, cy: 32, r: 24, class: "vz-p-good" }); P(s, "path", { d: "M48,32 L57,41 L73,23", class: "vz-p-tick" }); };
  PICS.index = function (s) { [0, 1, 2, 3].forEach(function (i) { P(s, "rect", { x: 26 + i * 18, y: 50 - (i + 1) * 9, width: 12, height: (i + 1) * 9, class: i === 3 ? "vz-p-bad-fill" : "vz-p-ink" }); }); P(s, "path", { d: "M94,14 L94,46 M88,40 L94,46 L100,40", class: "vz-p-bad" }); };
  PICS.sell = function (s) { P(s, "rect", { x: 20, y: 16, width: 34, height: 30, class: "vz-p-cell" }); P(s, "path", { d: "M58,31 L92,31 M86,25 L92,31 L86,37", class: "vz-p-bad" }); P(s, "circle", { cx: 102, cy: 31, r: 8, class: "vz-p-ink" }); };
  PICS.down = function (s) { P(s, "path", { d: "M14,14 L40,24 L60,20 L80,40 L106,52", class: "vz-p-bad" }); P(s, "path", { d: "M14,58 L106,58", class: "vz-p-line" }); };
  PICS.ballot = function (s) { P(s, "rect", { x: 34, y: 26, width: 52, height: 32, class: "vz-p-cell" }); P(s, "rect", { x: 48, y: 22, width: 24, height: 5, class: "vz-p-ink" }); P(s, "rect", { x: 52, y: 6, width: 16, height: 20, class: "vz-p-sea" }); };
  PICS.cliff = function (s) { P(s, "path", { d: "M10,54 L54,54 L54,20 L110,20", class: "vz-p-line-strong" }); P(s, "path", { d: "M54,6 L54,60", class: "vz-p-bad-dash" }); };
  PICS.seats = function (s) { for (var i = 0; i < 12; i++) P(s, "circle", { cx: 24 + (i % 6) * 14, cy: 22 + Math.floor(i / 6) * 16, r: 5, class: i < 7 ? "vz-p-good" : "vz-p-cell" }); P(s, "path", { d: "M110,8 L110,56", class: "vz-p-bad-dash" }); };
  PICS.coins = function (s) { [0, 1, 2].forEach(function (i) { P(s, "ellipse", { cx: 50, cy: 46 - i * 9, rx: 18, ry: 6, class: "vz-p-gold" }); }); P(s, "path", { d: "M76,32 L104,32 M98,26 L104,32 L98,38", class: "vz-p-line" }); };
  PICS.bank = function (s) { P(s, "path", { d: "M26,22 L60,8 L94,22 z", class: "vz-p-ink" }); [34, 50, 66, 82].forEach(function (x) { P(s, "rect", { x: x - 3, y: 24, width: 6, height: 24, class: "vz-p-ink" }); }); P(s, "rect", { x: 24, y: 50, width: 72, height: 6, class: "vz-p-ink" }); };
  PICS.chain = function (s) { [30, 60, 90].forEach(function (x) { P(s, "ellipse", { cx: x, cy: 32, rx: 16, ry: 9, class: "vz-p-ring" }); }); };

  FIGS.steps = function (node, cfg) {
    var body = frameViz(node, cfg, cfg.kicker || "Step by step");
    var list = el("ol", { class: "vz-steps" }, body);
    cfg.steps.forEach(function (st, i) {
      var li = el("li", { class: "vz-step" + (st.kind ? " " + st.kind : "") }, list);
      var top = el("div", { class: "vz-step-top" }, li);
      el("span", { class: "vz-step-n" }, top, st.n || String(i + 1));
      if (st.when) el("span", { class: "vz-step-when" }, top, st.when);
      if (st.pic) pic(li, st.pic);
      el("strong", { class: "vz-step-t" }, li, st.title);
      if (st.text) el("span", { class: "vz-step-x" }, li, st.text);
    });
  };

  /* scale: bars drawn to one scale. cfg: {title, note, unit, prefix, dp, max, rows:[{label, v, kind, tag}]} */
  FIGS.scale = function (node, cfg) {
    var body = frameViz(node, cfg, cfg.kicker || "To scale");
    var max = cfg.max || Math.max.apply(null, cfg.rows.map(function (r) { return r.v; }));
    var wrapEl = el("div", { class: "vz-scale" }, body);
    cfg.rows.forEach(function (r) {
      var row = el("div", { class: "vz-scale-row" }, wrapEl);
      var top = el("div", { class: "vz-scale-top" }, row);
      el("span", null, top, r.label);
      el("b", null, top, (cfg.prefix || "") + fmt(r.v, cfg.dp || 0) + (cfg.unit || "") + (r.tag ? " " + r.tag : ""));
      var tr = el("div", { class: "vz-scale-track" }, row);
      el("span", { class: "vz-scale-fill " + (r.kind || ""), style: "width:" + Math.max(0.4, 100 * r.v / max).toFixed(2) + "%" }, tr);
    });
  };

  /* dots: one square per unit, coloured by group. cfg: {title, note, perRow, groups:[{label, n, kind}], mark:{at, label}} */
  FIGS.dots = function (node, cfg) {
    var body = frameViz(node, cfg, cfg.kicker || "Counted");
    var per = cfg.perRow || 20, total = cfg.groups.reduce(function (a, g) { return a + g.n; }, 0), rows = Math.ceil(total / per);
    var cell = 360 / per, sz = cell * 0.78, H = rows * cell + 2;
    var s = svg("svg", { viewBox: "0 0 360 " + H, class: "fx-svg vz-svg", role: "img", "aria-label": cfg.title || "Dot chart" }, body);
    var k = 0;
    cfg.groups.forEach(function (g) {
      for (var i = 0; i < g.n; i++, k++) {
        var x = (k % per) * cell + (cell - sz) / 2, y = Math.floor(k / per) * cell + (cell - sz) / 2 + 1;
        svg("rect", { x: x.toFixed(2), y: y.toFixed(2), width: sz.toFixed(2), height: sz.toFixed(2), class: "vz-dot " + (g.kind || "") + (cfg.mark && k === cfg.mark.at - 1 ? " marked" : "") }, s);
      }
    });
    var leg = el("div", { class: "fx-legend vz-legend" }, body);
    cfg.groups.forEach(function (g) { var it = el("span", null, leg); el("span", { class: "vz-sw " + (g.kind || "") }, it); it.appendChild(document.createTextNode(g.label + " " + fmt(g.n))); });
    if (cfg.mark) el("p", { class: "vz-mark-note" }, body, cfg.mark.label);
  };

  /* stack: stacked horizontal bars with an optional reference line.
     cfg: {title, note, max, unit, ref:{v,label}, rows:[{label, parts:[{label, v, kind}]}]} */
  FIGS.stack = function (node, cfg) {
    var body = frameViz(node, cfg, cfg.kicker || "Compared");
    var max = cfg.max || Math.max.apply(null, cfg.rows.map(function (r) { return r.parts.reduce(function (a, p) { return a + p.v; }, 0); }));
    var box = el("div", { class: "vz-stack" }, body), kinds = {};
    cfg.rows.forEach(function (r) {
      var row = el("div", { class: "vz-stack-row" }, box);
      var sum = r.parts.reduce(function (a, p) { return a + p.v; }, 0);
      var top = el("div", { class: "vz-scale-top" }, row);
      el("span", null, top, r.label);
      el("b", null, top, r.total || (fmt(sum, cfg.dp || 0) + (cfg.unit || "")));
      var tr = el("div", { class: "vz-stack-track" }, row);
      r.parts.forEach(function (p) {
        kinds[p.kind || ""] = p.label;
        var seg = el("span", { class: "vz-seg " + (p.kind || ""), style: "width:" + (100 * p.v / max).toFixed(2) + "%", title: p.label + " " + p.v }, tr);
        if (100 * p.v / max > 9) seg.textContent = fmt(p.v, cfg.dp || 0);
      });
      if (cfg.ref) { var m = el("span", { class: "vz-ref", style: "left:" + (100 * cfg.ref.v / max).toFixed(2) + "%" }, tr); m.setAttribute("aria-hidden", "true"); }
    });
    var leg = el("div", { class: "fx-legend vz-legend" }, body);
    Object.keys(kinds).forEach(function (k) { var it = el("span", null, leg); el("span", { class: "vz-sw " + k }, it); it.appendChild(document.createTextNode(kinds[k])); });
    if (cfg.ref) { var it = el("span", null, leg); el("span", { class: "vz-sw ref" }, it); it.appendChild(document.createTextNode(cfg.ref.label)); }
  };

  /* series: a few dated points joined by a line, with an optional reference line and notes on points.
     cfg: {title, note, y0, y1, unit, ref:{v,label}, points:[{x, v, note}]} */
  FIGS.series = function (node, cfg) {
    var body = frameViz(node, cfg, cfg.kicker || "Over time");
    var W = 360, H = 200, L = 34, R = 18, T = 22, B = 30, n = cfg.points.length;
    var X = function (i) { return L + (W - L - R) * (n > 1 ? i / (n - 1) : 0.5); };
    var Y = function (v) { return T + (H - T - B) * (1 - (v - cfg.y0) / (cfg.y1 - cfg.y0)); };
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fx-svg vz-svg", role: "img", "aria-label": cfg.title || "Line chart" }, body);
    svg("line", { x1: L, y1: H - B, x2: W - R, y2: H - B, class: "fx-axis-line" }, s);
    (cfg.ticks || []).forEach(function (t) { svg("line", { x1: L, x2: W - R, y1: Y(t), y2: Y(t), class: "vz-grid" }, s); svgText(s, L - 5, Y(t) + 3, [fmt(t) + (cfg.unit || "")], "fx-svg-small", "end"); });
    if (cfg.ref) { svg("line", { x1: L, x2: W - R, y1: Y(cfg.ref.v), y2: Y(cfg.ref.v), class: "fx-cursor" }, s); svgText(s, L + 4, Y(cfg.ref.v) + 12, [cfg.ref.label], "fx-svg-small", "start"); }
    var d = cfg.points.map(function (p, i) { return (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(p.v).toFixed(1); }).join("");
    svg("path", { d: d, class: "fx-line-surf" }, s);
    cfg.points.forEach(function (p, i) {
      svg("circle", { cx: X(i), cy: Y(p.v), r: 4, class: "vz-pt" }, s);
      var anchor = i === 0 ? "start" : (i === n - 1 ? "end" : "middle");
      svgText(s, X(i), Y(p.v) - 9, [fmt(p.v, cfg.dp || 0) + (cfg.unit || "")], "vz-pt-label", anchor);
      svgText(s, X(i), H - B + 15, [p.x], "fx-svg-small", anchor);
    });
    if (cfg.points.some(function (p) { return p.note; })) {
      var ul = el("ul", { class: "vz-notes" }, body);
      cfg.points.forEach(function (p) { if (p.note) el("li", null, ul, p.x + ": " + p.note); });
    }
  };

  /* schematic: a hand-drawn, not-to-scale map. Coordinates are in a 360-wide box.
     cfg: {title, note, h, regions:[{label, pts:[[x,y]...], kind:"land|sea|focus", lx, ly}], points:[{label, x, y, dx, dy, anchor, kind}],
           links:[{from:[x,y], to:[x,y], label, lx, ly, dashed, kind}]} */
  FIGS.schematic = function (node, cfg) {
    var body = frameViz(node, cfg, cfg.kicker || "Schematic map");
    var H = cfg.h || 260;
    var s = svg("svg", { viewBox: "0 0 360 " + H, class: "fx-svg vz-svg", role: "img", "aria-label": cfg.title || "Schematic map" }, body);
    var mid = "vzm" + (++vzId); marker(s, mid, "vz-arrowhead bad");
    svg("rect", { x: 0, y: 0, width: 360, height: H, class: "vz-map-sea" }, s);
    (cfg.regions || []).forEach(function (r) {
      svg("polygon", { points: r.pts.map(function (p) { return p.join(","); }).join(" "), class: "vz-map-" + (r.kind || "land") }, s);
    });
    (cfg.regions || []).forEach(function (r) { if (r.label) svgText(s, r.lx, r.ly, wrap(r.label, 12), "vz-map-label" + (r.kind === "sea" ? " sea" : ""), "middle", 12); });
    (cfg.links || []).forEach(function (l) {
      svg("path", { d: "M" + l.from.join(",") + " L" + l.to.join(","), class: "vz-edge " + (l.kind || "bad") + (l.dashed ? " dashed" : ""), "marker-end": "url(#" + mid + ")" }, s);
      if (l.label) svgText(s, l.lx, l.ly, wrap(l.label, 18), "vz-edge-label strong", "middle", 11);
    });
    (cfg.points || []).forEach(function (p) {
      svg("circle", { cx: p.x, cy: p.y, r: 3.5, class: "vz-pt " + (p.kind || "") }, s);
      svgText(s, p.x + (p.dx || 6), p.y + (p.dy || 4), wrap(p.label, 16), "vz-pt-label small", p.anchor || "start", 11);
    });
  };

  /* ---------- 1 Nov 2026 figures ---------- */
  /* cashgap: free cash flow = cash from operations − capital spending; a gap must be borrowed or raised.
     cfg: {firms:[{name, ocf, capex}] ($bn a quarter), chg, yield} */
  FIGS.cashgap = function (node, cfg) {
    var body = frame(node, cfg.title || "Who pays for the data centres?", cfg.note);
    var firms = cfg.firms, f = 0, chg = cfg.chg || 0, y = cfg.yield || 5;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var F = firms[f], capex = F.capex * (1 + chg / 100), fcf = F.ocf - capex, gapYear = Math.max(0, -fcf * 4), interest = gapYear * y / 100;
      node._state = { firm: f, name: F.name, chg: chg, yield: y, fcf: fcf, gapYear: gapYear, interest: interest };
      big.innerHTML = "<span class='fx-big-num'>" + (fcf < 0 ? "−$" : "+$") + fmt(Math.abs(fcf), 1) + "bn</span><span class='fx-big-unit'> free cash flow a quarter, " + F.name + "</span>";
      var max = Math.max(F.ocf, capex, 10) * 1.05;
      bars(bx, [{ label: "Cash from operations", v: F.ocf }, { label: "Capital spending", v: capex, me: true }, { label: "Gap to borrow or raise", v: Math.max(0, -fcf) }], max, function (v) { return "$" + fmt(v, 1) + "bn"; });
      out.innerHTML = fcf >= 0 ? "<strong>The business pays for its own build-out.</strong> Nothing has to be borrowed." :
        "<strong>About $" + fmt(gapYear, 0) + "bn a year</strong> must come from lenders or new shares. Borrowed at " + fmt(y, 1) + "%, it adds <strong>$" + fmt(interest, 1) + "bn of interest a year</strong>, and the pile grows every year the gap lasts.";
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, firms.map(function (x) { return x.name; }), function (i) { f = i; draw(); });
    slider(body, "Change in capital spending", -40, 60, 5, chg, function (v) { chg = v; draw(); }, function (v) { return (v > 0 ? "+" : "") + v + "%"; });
    slider(body, "Interest rate on borrowing", 3, 9, 0.5, y, function (v) { y = v; draw(); }, function (v) { return fmt(v, 1) + "%"; });
  };

  /* swing: a group's effect on the national margin = its share of voters × the change in its margin.
     cfg: {groups:[{name, share, swing}]} (share in %, swing in margin points) */
  FIGS.swing = function (node, cfg) {
    var body = frame(node, cfg.title || "Small groups, big swings", cfg.note);
    var g = cfg.groups.map(function (x) { return { name: x.name, share: x.share, swing: x.swing || 0 }; });
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var total = 0, moved = [];
      g.forEach(function (x, i) { total += x.share * x.swing / 100; if (x.swing !== 0) moved.push(i); });
      node._state = { total: total, moved: moved, swings: g.map(function (x) { return x.swing; }) };
      big.innerHTML = "<span class='fx-big-num'>" + (total > 0 ? "+" : "") + fmt(total, 1) + " pts</span><span class='fx-big-unit'> change in the national margin</span>";
      bars(bx, g.map(function (x) { return { label: x.name + " (" + fmt(x.share) + "% of voters)", v: Math.abs(x.share * x.swing / 100), me: x.swing !== 0 }; }), 5, function (v) { return fmt(v, 1) + " pts"; });
      out.innerHTML = "Each bar is that group's share of voters times the change in its margin. A swing of 10 points in a group that is 10% of voters moves the country 1 point.";
      if (node._autoCheck) node._autoCheck();
    }
    g.forEach(function (x, i) {
      slider(body, "Change in margin among " + x.name, -30, 30, 1, x.swing, function (v) { g[i].swing = v; draw(); }, function (v) { return (v > 0 ? "+" : "") + v + " pts"; });
    });
  };

  /* exittax: tax on selling a company under two sets of rules.
     cfg: {regimes:[{label, bands:[{upto, rate}], top}]} (upto in £m, rates in %) */
  FIGS.exittax = function (node, cfg) {
    var body = frame(node, cfg.title || "What a founder pays on a sale", cfg.note);
    var regs = cfg.regimes, r = 0, gain = cfg.gain || 5;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function tax(R, G) {
      var t = 0, prev = 0;
      R.bands.forEach(function (b) { var slice = Math.max(0, Math.min(G, b.upto) - prev); t += slice * b.rate / 100; prev = Math.max(prev, b.upto); });
      t += Math.max(0, G - prev) * R.top / 100;
      return t;
    }
    function draw() {
      var taxes = regs.map(function (R) { return tax(R, gain); }), t = taxes[r], eff = gain > 0 ? 100 * t / gain : 0;
      node._state = { regime: r, gain: gain, tax: t, eff: eff, taxes: taxes, saving: taxes[0] - taxes[taxes.length - 1] };
      big.innerHTML = "<span class='fx-big-num'>£" + fmt(t, 2) + "m</span><span class='fx-big-unit'> tax on a £" + fmt(gain, 2) + "m gain: " + fmt(eff, 1) + "% overall</span>";
      bars(bx, regs.map(function (R, i) { return { label: R.label, v: taxes[i], me: i === r }; }), Math.max.apply(null, taxes.concat([0.5])) * 1.05, function (v) { return "£" + fmt(v, 2) + "m"; });
      var d = taxes[0] - taxes[taxes.length - 1];
      out.innerHTML = "Difference between the two rule books at this gain: <strong>£" + fmt(Math.abs(d), 2) + "m</strong>" + (d >= 0 ? " less tax under the new rules." : " more tax under the new rules.");
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, regs.map(function (R) { return R.label; }), function (i) { r = i; draw(); });
    slider(body, "Lifetime gain from selling shares", 0.25, 30, 0.25, gain, function (v) { gain = v; draw(); }, function (v) { return "£" + fmt(v, 2) + "m"; });
  };

  /* growth: exponential v subexponential running time, on a log scale.
     Steps: brute force 2^n; best known 3-SAT about 1.307^n; illustrative subexponential 2^(c·n/log2 n). */
  FIGS.growth = function (node, cfg) {
    var body = frame(node, cfg.title || "Exponential or not?", cfg.note);
    var c = cfg.c || 10, base = cfg.base || 1.307, logn = cfg.logn || 2;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var n = Math.pow(10, logn), l2 = Math.log(n) / Math.LN2;
      var dBrute = n * Math.LOG10E * Math.LN2, dBest = n * Math.log10(base), dSub = c * n / l2 * Math.LOG10E * Math.LN2;
      var subWins = dSub < dBest;
      node._state = { logn: logn, n: n, subWins: subWins, dBest: dBest, dSub: dSub };
      big.innerHTML = "<span class='fx-big-num'>n = " + (n < 1e6 ? fmt(n) : n.toExponential(1).replace("e+", " × 10^")) + "</span><span class='fx-big-unit'> variables · " + (subWins ? "the subexponential method is faster" : "the exponential method is still faster") + "</span>";
      var max = Math.max(dBrute, dBest, dSub);
      bars(bx, [{ label: "Try every assignment (2^n)", v: dBrute }, { label: "Best known for 3-SAT (about 1.307^n)", v: dBest }, { label: "Illustrative subexponential", v: dSub, me: true }], max, function (v) { return v < 1e6 ? fmt(v, 0) + " digits" : v.toExponential(1).replace("e+", "×10^") + " digits"; });
      out.innerHTML = "Bars show how many digits the number of steps has, so each extra digit means ten times more work. Exponential cost grows in proportion to n; subexponential cost grows a little more slowly than n.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Number of variables (log scale)", 1, 12, 0.1, logn, function (v) { logn = v; draw(); }, function (v) { var n = Math.pow(10, v); return n < 1e6 ? fmt(n) : "10^" + fmt(v, 1); });
  };

  /* onboard: what reaches the ground when power limits onboard computing and the link limits downlink.
     cfg: {rawGB, linkGB, gbPerMin, minPerKw, keep, kw, ratio} — illustrative */
  FIGS.onboard = function (node, cfg) {
    var body = frame(node, cfg.title || "Process in orbit, or send it down?", cfg.note);
    var raw = cfg.rawGB || 400, link = cfg.linkGB || 60, rate = cfg.gbPerMin || 0.5, mpk = cfg.minPerKw || 80, keep = cfg.keep || 0.02;
    var kw = cfg.kw || 1, ratio = cfg.ratio || 2;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var mins = kw * mpk, processed = Math.min(raw, mins * rate), rest = raw - processed;
      var need = processed * keep + rest / ratio, share = Math.min(1, link / need);
      node._state = { kw: kw, ratio: ratio, share: share, processed: processed, need: need };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(100 * share) + "%</span><span class='fx-big-unit'> of each day's data reaches the ground, as results or as compressed pixels</span>";
      bars(bx, [{ label: "Collected a day", v: raw }, { label: "Processed on board (power-limited)", v: processed }, { label: "To send down", v: need, me: true }, { label: "Downlink capacity a day", v: link }], Math.max(raw, need, link), function (v) { return fmt(v, 0) + " GB"; });
      out.innerHTML = "Onboard computing a day: <strong>" + fmt(mins) + " minutes</strong> from " + fmt(kw, 1) + " kW of spare power. " + (share >= 1 ? "Everything gets down." : "<strong>" + fmt(need - link) + " GB a day</strong> stays on board or is never collected.");
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Spare solar power for computing", 0, 4, 0.25, kw, function (v) { kw = v; draw(); }, function (v) { return fmt(v, 2) + " kW"; });
    slider(body, "Compression ratio on raw data", 1, 12, 0.5, ratio, function (v) { ratio = v; draw(); }, function (v) { return fmt(v, 1) + " : 1"; });
  };

  /* condorcet: three voters, three options; pairwise majorities can form a cycle.
     The six rankings sit on a hexagon: neighbours differ by one swap of adjacent options. */
  FIGS.condorcet = function (node, cfg) {
    var body = frame(node, cfg.title || "Can the majority make up its mind?", cfg.note);
    var R = ["ABC", "BAC", "BCA", "CBA", "CAB", "ACB"];
    var start = cfg.voters || ["ABC", "BCA", "CAB"], v = start.slice();
    var big = el("div", { class: "fx-big" }, body);
    var s = svg("svg", { viewBox: "0 0 400 205", class: "fx-svg", role: "img", "aria-label": "Six rankings on a hexagon and the majority between each pair" }, body);
    var mid = "cdm" + Math.floor(Math.random() * 1e6); marker(s, mid, "vz-arrowhead");
    var out = el("p", { class: "fx-readout" }, body);
    var ctr = el("div", { class: "fx-toggles" }, body);
    var pos = R.map(function (r, i) { var a = Math.PI / 2 + i * Math.PI / 3; return [110 + 68 * Math.cos(a), 95 - 68 * Math.sin(a)]; });
    var tri = { A: [290, 40], B: [235, 160], C: [345, 160] };
    function beats(x, y) { var n = 0; v.forEach(function (r) { if (r.indexOf(x) < r.indexOf(y)) n++; }); return n >= 2; }
    function draw() {
      while (s.childNodes.length > 1) s.removeChild(s.lastChild);
      for (var i = 0; i < 6; i++) { var p = pos[i], q = pos[(i + 1) % 6]; svg("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], class: "fx-axis-line" }, s); }
      R.forEach(function (r, i) {
        var n = v.filter(function (x) { return x === r; }).length;
        svg("circle", { cx: pos[i][0], cy: pos[i][1], r: n ? 21 : 18, class: "vz-node " + (n ? "accent" : "plain") }, s);
        svgText(s, pos[i][0], pos[i][1] + 3.5, [r.split("").join(">")], "vz-node-text", "middle");
        if (n) svgText(s, pos[i][0], pos[i][1] + 33, [n + (n > 1 ? " voters" : " voter")], "fx-svg-small", "middle");
      });
      var pairs = [["A", "B"], ["B", "C"], ["A", "C"]], wins = { A: 0, B: 0, C: 0 };
      pairs.forEach(function (pr) {
        var w = beats(pr[0], pr[1]) ? pr[0] : pr[1], l = w === pr[0] ? pr[1] : pr[0]; wins[w]++;
        var a = tri[w], b = tri[l], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy), k = 16 / d;
        svg("path", { d: "M" + (a[0] + dx * k) + "," + (a[1] + dy * k) + " L" + (b[0] - dx * k) + "," + (b[1] - dy * k), class: "vz-edge", "marker-end": "url(#" + mid + ")" }, s);
      });
      ["A", "B", "C"].forEach(function (o) { svg("circle", { cx: tri[o][0], cy: tri[o][1], r: 13, class: "vz-node " + (wins[o] === 2 ? "good" : "plain") }, s); svgText(s, tri[o][0], tri[o][1] + 4, [o], "vz-node-text", "middle"); });
      svgText(s, 290, 195, ["arrow: the majority prefers"], "fx-svg-small", "middle");
      var winner = ["A", "B", "C"].filter(function (o) { return wins[o] === 2; })[0] || null;
      var changed = v.filter(function (x, i) { return x !== start[i]; }).length;
      node._state = { cycle: !winner, winner: winner, changed: changed, voters: v.slice() };
      big.innerHTML = winner ? "<span class='fx-big-num'>" + winner + " wins</span><span class='fx-big-unit'> it beats both rivals head to head</span>" : "<span class='fx-big-num'>A cycle</span><span class='fx-big-unit'> every option loses to another one</span>";
      out.innerHTML = "Voters: " + v.map(function (r, i) { return "<strong>" + (i + 1) + "</strong> " + r.split("").join(" > "); }).join(" · ") + ". Click a voter to move them one step round the hexagon (one swap of neighbours).";
      if (node._autoCheck) node._autoCheck();
    }
    [0, 1, 2].forEach(function (i) {
      var b = el("button", { type: "button", class: "fx-tog" }, ctr, "Voter " + (i + 1) + " →");
      b.addEventListener("click", function () { v[i] = R[(R.indexOf(v[i]) + 1) % 6]; draw(); });
      var b2 = el("button", { type: "button", class: "fx-tog" }, ctr, "← " + (i + 1));
      b2.addEventListener("click", function () { v[i] = R[(R.indexOf(v[i]) + 5) % 6]; draw(); });
    });
    var rs = el("button", { type: "button", class: "fx-tog" }, ctr, "Reset");
    rs.addEventListener("click", function () { v = start.slice(); draw(); });
    draw();
  };


  /* ---------- 8 Nov 2026 figures ---------- */

  /* seatcurve: how a national vote lead turns into House seats.
     Seat share s = v^k / (v^k + (1 − v)^k), v = two-party vote share. k = 3 is the old "cube law". Illustrative. */
  FIGS.seatcurve = function (node, cfg) {
    var body = frame(node, cfg.title || "From votes to seats", cfg.note);
    var total = cfg.seats || 435, need = Math.floor(total / 2) + 1, m = cfg.margin || 0, k = cfg.k || 3;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var v = 0.5 + m / 200, a = Math.pow(v, k), b = Math.pow(1 - v, k), share = a / (a + b), d = Math.round(total * share);
      node._state = { margin: m, k: k, seats: d };
      big.innerHTML = "<span class='fx-big-num'>" + d + " seats</span><span class='fx-big-unit'> for the party ahead by " + (m > 0 ? "+" : "") + m + " points (" + need + " is a majority)</span>";
      bars(bx, [{ label: "Party A seats", v: d, me: true }, { label: "Party B seats", v: total - d }, { label: "Needed for a majority", v: need }], total, function (x) { return fmt(x); });
      out.innerHTML = "A two-party vote share of <strong>" + fmt(100 * v, 1) + "%</strong> becomes <strong>" + fmt(100 * share, 1) + "%</strong> of seats. The higher the responsiveness, the more a lead in votes is magnified into seats.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "National vote margin, Party A minus Party B", -20, 20, 1, m, function (x) { m = x; draw(); }, function (x) { return (x > 0 ? "+" : "") + x + " pts"; });
    slider(body, "Responsiveness of seats to votes (k)", 1, 3, 0.05, k, function (x) { k = x; draw(); }, function (x) { return fmt(x, 2); });
  };

  /* delay: what a delay to all future profits does to a share price today.
     Value factor = (1 − cancelled share) / (1 + r)^delay. Illustrative. cfg.falls: [{name, v}] actual one-day falls (%) */
  FIGS.delay = function (node, cfg) {
    var body = frame(node, cfg.title || "Delayed, not cancelled", cfg.note);
    var d = cfg.delay || 0, r = cfg.rate || 10, c = cfg.cancel || 0, falls = cfg.falls || [];
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var f = 100 * (1 - (1 - c / 100) / Math.pow(1 + r / 100, d));
      node._state = { delay: d, rate: r, cancel: c, fall: f };
      big.innerHTML = "<span class='fx-big-num'>−" + fmt(f, 1) + "%</span><span class='fx-big-unit'> fall in what the profits are worth today</span>";
      var rows = [{ label: "Your scenario", v: f, me: true }].concat(falls.map(function (x) { return { label: x.name, v: x.v }; }));
      bars(bx, rows, 30, function (x) { return "−" + fmt(x, 1) + "%"; });
      out.innerHTML = "Every future profit arrives <strong>" + fmt(d, 2) + " years later</strong>" + (c > 0 ? ", and <strong>" + c + "%</strong> of it never arrives" : "") + ". Investors who want a " + fmt(r, 1) + "% return a year pay less today for money that comes later.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Delay to every future profit", 0, 3, 0.25, d, function (x) { d = x; draw(); }, function (x) { return fmt(x, 2) + " yrs"; });
    slider(body, "Return investors require a year", 6, 14, 0.5, r, function (x) { r = x; draw(); }, function (x) { return fmt(x, 1) + "%"; });
    slider(body, "Share of future profit lost for good", 0, 50, 5, c, function (x) { c = x; draw(); }, function (x) { return x + "%"; });
  };

  /* oddsprice: a price as a probability-weighted average of two outcomes. Illustrative. */
  FIGS.oddsprice = function (node, cfg) {
    var body = frame(node, cfg.title || "What is the market betting on?", cfg.note);
    var p = cfg.p || 50, deal = cfg.deal || 85, war = cfg.war || 118, now = cfg.now || 98;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var e = p / 100 * deal + (1 - p / 100) * war;
      node._state = { p: p, deal: deal, price: e, gap: e - now };
      big.innerHTML = "<span class='fx-big-num'>$" + fmt(e, 1) + "</span><span class='fx-big-unit'> a barrel: the price these odds imply</span>";
      bars(bx, [{ label: "If talks fail (October's peak)", v: war }, { label: "Price these odds imply", v: e, me: true }, { label: "Brent, Friday's close", v: now }, { label: "If a deal is done", v: deal }], 130, function (x) { return "$" + fmt(x, 1); });
      out.innerHTML = "Each point of probability is worth <strong>$" + fmt((war - deal) / 100, 2) + "</strong> a barrel here. A headline that shifts the odds by 10 points moves the price about <strong>$" + fmt((war - deal) / 10, 1) + "</strong>.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Chance of a US–Iran deal", 0, 100, 1, p, function (x) { p = x; draw(); }, function (x) { return x + "%"; });
    slider(body, "Brent if a deal is done", 65, 105, 1, deal, function (x) { deal = x; draw(); }, function (x) { return "$" + x; });
  };

  /* contact: how long an image waits for a way down. Wait ≈ half the gap between ground contacts,
     gap = 1440 / (stations × contacts per station per day). A relay gives a near-continuous link. Illustrative. */
  FIGS.contact = function (node, cfg) {
    var body = frame(node, cfg.title || "How long does a picture wait?", cfg.note);
    var n = cfg.stations || 3, per = cfg.perDay || 4, proc = cfg.proc || 5, relay = false, rw = cfg.relayWait || 3;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var gap = 1440 / (n * per), wait = relay ? rw : gap / 2, total = wait + proc;
      node._state = { stations: n, relay: relay, proc: proc, wait: wait, total: total };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(total) + " min</span><span class='fx-big-unit'> on average from image taken to image delivered</span>";
      bars(bx, [{ label: "Waiting for a way down", v: wait, me: true }, { label: "Downlink and processing", v: proc }, { label: "Total", v: total }], Math.max(60, total), function (x) { return fmt(x) + " min"; });
      out.innerHTML = relay ? "The relay satellite is almost always in view, so the wait no longer depends on ground stations." : "With " + n + " station" + (n > 1 ? "s" : "") + ", a pass comes about every <strong>" + fmt(gap) + " minutes</strong>. A picture taken at a random moment waits half of that, on average.";
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, ["Ground stations only", "Relay through a higher satellite"], function (i) { relay = i === 1; draw(); });
    slider(body, "Ground stations in the network", 1, 40, 1, n, function (x) { n = x; draw(); }, function (x) { return x; });
    slider(body, "Minutes to downlink and process", 1, 30, 1, proc, function (x) { proc = x; draw(); }, function (x) { return x + " min"; });
  };

  /* surrogate: a drug cuts a marker; how much does it cut heart attacks?
     Expected hazard ratio ≈ 1 − cut × share of risk through the marker × share of that risk still reversible. Illustrative. */
  FIGS.surrogate = function (node, cfg) {
    var body = frame(node, cfg.title || "The marker fell. Why didn't the risk?", cfg.note);
    var trials = cfg.trials, t = 0, s = cfg.share || 20, rv = cfg.rev || 100;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var T = trials[t], hr = 1 - (T.cut / 100) * (s / 100) * (rv / 100), inside = hr >= T.lo && hr <= T.hi;
      node._state = { trial: t, share: s, rev: rv, hr: hr, inside: inside };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(hr, 2) + "</span><span class='fx-big-unit'> expected hazard ratio · trial found " + fmt(T.hr, 2) + " (" + fmt(T.lo, 2) + "–" + fmt(T.hi, 2) + ")</span>";
      bars(bx, [{ label: T.marker + " cut by the drug", v: T.cut }, { label: "Expected cut in heart attacks and strokes", v: 100 * (1 - hr), me: true }, { label: "Largest cut the trial allows", v: Math.max(0, 100 * (1 - T.lo)) }], 100, function (x) { return fmt(x) + "%"; });
      out.innerHTML = inside ? "<strong>This fits the trial.</strong> The expected effect lies inside its 95% confidence range." : "<strong>This does not fit.</strong> The trial would have seen a clear benefit.";
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, trials.map(function (x) { return x.name; }), function (i) { t = i; draw(); });
    slider(body, "Share of risk that runs through the marker", 0, 60, 5, s, function (x) { s = x; draw(); }, function (x) { return x + "%"; });
    slider(body, "Share of that risk a late cut can still undo", 0, 100, 5, rv, function (x) { rv = x; draw(); }, function (x) { return x + "%"; });
  };

  /* pbr: the Pusey–Barrett–Rudolph argument as a game. Each system's hidden state is compatible with |0>, |+> or both.
     Outcome i never occurs for joint preparation i. An outcome is possible only if no compatible preparation forbids it. */
  FIGS.pbr = function (node, cfg) {
    var body = frame(node, cfg.title || "Is the wave function real? The PBR game", cfg.note);
    var opts = ["only |0⟩", "only |+⟩", "both (overlap)"], a = 0, b = 1;
    var preps = ["|0⟩|0⟩", "|0⟩|+⟩", "|+⟩|0⟩", "|+⟩|+⟩"];
    var big = el("div", { class: "fx-big" }, body);
    var s = svg("svg", { viewBox: "0 0 400 120", class: "fx-svg", role: "img", "aria-label": "Four measurement outcomes, each ruled out by one preparation" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function compat(x) { return x === 0 ? ["0"] : x === 1 ? ["+"] : ["0", "+"]; }
    function draw() {
      while (s.firstChild) s.removeChild(s.firstChild);
      var ok = {};
      compat(a).forEach(function (p) { compat(b).forEach(function (q) { ok["|" + p + "⟩|" + q + "⟩"] = true; }); });
      var allowed = 0;
      preps.forEach(function (p, i) {
        var bad = !!ok[p], x = 50 + i * 100;
        if (!bad) allowed++;
        svg("rect", { x: x - 42, y: 20, width: 84, height: 44, rx: 6, class: "vz-node " + (bad ? "bad" : "good") }, s);
        svgText(s, x, 38, ["Outcome " + (i + 1)], "vz-node-text", "middle");
        svgText(s, x, 54, [bad ? "impossible" : "possible"], "vz-node-text" + (bad ? " bad" : ""), "middle");
        svgText(s, x, 84, ["never for"], "fx-svg-small", "middle");
        svgText(s, x, 98, [p], "fx-svg-small", "middle");
      });
      node._state = { a: a, b: b, allowed: allowed };
      big.innerHTML = allowed ? "<span class='fx-big-num'>" + allowed + " outcome" + (allowed > 1 ? "s" : "") + " possible</span><span class='fx-big-unit'> no contradiction</span>" : "<span class='fx-big-num'>Contradiction</span><span class='fx-big-unit'> every outcome is ruled out, yet the measurement must give one</span>";
      out.innerHTML = "Hidden state is compatible with: system 1, <strong>" + opts[a] + "</strong>; system 2, <strong>" + opts[b] + "</strong>. Red boxes are ruled out by a preparation this hidden state could have come from.";
      if (node._autoCheck) node._autoCheck();
    }
    el("p", { class: "fx-q" }, body, "System 1's hidden state:");
    toggles(body, opts, function (i) { a = i; draw(); }, 0);
    el("p", { class: "fx-q" }, body, "System 2's hidden state:");
    toggles(body, opts, function (i) { b = i; draw(); }, 1);
  };

  /* annualise: a monthly price rise compounded over twelve months. annual = (1 + m)^12 − 1. */
  FIGS.annualise = function (node, cfg) {
    var body = frame(node, cfg.title || "What a month of inflation means for a year", cfg.note);
    var m = cfg.m != null ? cfg.m : 0.4, target = cfg.target || 2, refs = cfg.refs || [];
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function ann(x) { return (Math.pow(1 + x / 100, 12) - 1) * 100; }
    function draw() {
      var a = ann(m);
      node._state = { m: m, ann: a };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(a, 1) + "%</span><span class='fx-big-unit'> a year, if prices rose " + fmt(m, 3) + "% every month</span>";
      var rows = [{ label: "Your monthly pace, for a year", v: a, me: true }, { label: "The Fed's target", v: target }];
      refs.forEach(function (r) { rows.push({ label: r.label + " (" + fmt(r.m, 1) + "% a month)", v: ann(r.m) }); });
      bars(bx, rows, 10, function (v) { return fmt(v, 1) + "%"; });
      out.innerHTML = a > target + 0.05 ? "This pace is <strong>" + fmt(a / target, 1) + " times</strong> the target." : a < target - 0.05 ? "This pace is below the target." : "This pace is on the target.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Monthly rise in prices", 0, 0.8, 0.005, m, function (v) { m = v; draw(); }, function (v) { return fmt(v, 3) + "%"; });
  };

  /* bustdamage: who absorbs a fall in asset values. Owners lose first, up to their equity; lenders lose the rest. Illustrative. */
  FIGS.bustdamage = function (node, cfg) {
    var body = frame(node, cfg.title || "Who pays when a boom busts?", cfg.note);
    var V = cfg.value || 1000, fall = cfg.fall || 40, debt = cfg.debt || 20;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var loss = V * fall / 100, cushion = V * (1 - debt / 100), owners = Math.min(loss, cushion), lenders = Math.max(0, loss - cushion);
      node._state = { fall: fall, debt: debt, owners: owners, lenders: lenders, credit: lenders * 100 / V };
      big.innerHTML = "<span class='fx-big-num'>$" + fmt(lenders) + "bn</span><span class='fx-big-unit'> lost by lenders, out of $" + fmt(loss) + "bn of total losses</span>";
      bars(bx, [{ label: "Lost by owners (shareholders)", v: owners }, { label: "Lost by lenders (banks, bond funds)", v: lenders, me: true }, { label: "Owners' cushion before the fall", v: cushion }], V, function (v) { return "$" + fmt(v) + "bn"; });
      out.innerHTML = lenders > 0 ? "The fall is bigger than the owners' cushion, so <strong>lenders take losses</strong>. Lenders are themselves borrowers, so losses can spread." : "Owners absorb the whole fall. <strong>Lenders are repaid in full.</strong> Shareholders are poorer, but the banks are safe.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Fall in the value of the assets", 0, 80, 5, fall, function (v) { fall = v; draw(); }, function (v) { return v + "%"; });
    slider(body, "Share of the assets paid for with debt", 0, 90, 5, debt, function (v) { debt = v; draw(); }, function (v) { return v + "%"; });
  };

  /* kaya: emissions change = (1 + growth) × (1 + change in energy per unit of output) × (1 + change in CO2 per unit of energy) − 1 */
  FIGS.kaya = function (node, cfg) {
    var body = frame(node, cfg.title || "How an economy grows while its emissions fall", cfg.note);
    var g = cfg.g != null ? cfg.g : 5, e = cfg.e != null ? cfg.e : -2, c = cfg.c != null ? cfg.c : -1;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var em = ((1 + g / 100) * (1 + e / 100) * (1 + c / 100) - 1) * 100;
      node._state = { g: g, e: e, c: c, em: em };
      big.innerHTML = "<span class='fx-big-num'>" + (em > 0 ? "+" : "") + fmt(em, 1) + "%</span><span class='fx-big-unit'> change in CO₂ emissions in a year</span>";
      bars(bx, [{ label: "Pushes up: economic growth", v: g }, { label: "Pulls down: less energy per unit of output", v: -e }, { label: "Pulls down: less CO₂ per unit of energy", v: -c }, { label: "Net change in emissions (size)", v: Math.abs(em), me: true }], 10, function (v) { return fmt(v, 1) + " pts"; });
      out.innerHTML = em < 0 ? "Emissions <strong>fall</strong>: the two pull-down forces beat growth." : "Emissions <strong>rise</strong>: growth beats the two pull-down forces.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Economic growth", 0, 8, 0.5, g, function (v) { g = v; draw(); }, function (v) { return fmt(v, 1) + "%"; });
    slider(body, "Change in energy used per unit of output", -6, 2, 0.5, e, function (v) { e = v; draw(); }, function (v) { return fmt(v, 1) + "%"; });
    slider(body, "Change in CO₂ per unit of energy (cleaner power, EVs)", -8, 2, 0.5, c, function (v) { c = v; draw(); }, function (v) { return fmt(v, 1) + "%"; });
  };

  /* fullreuse: cost per kg = (booster/flights + ship/flights + fuel and operations) / payload. Illustrative. */
  FIGS.fullreuse = function (node, cfg) {
    var body = frame(node, cfg.title || "What catching the upper stage does to cost", cfg.note);
    var B = cfg.booster || 60, S = cfg.ship || 40, ops = cfg.ops || 10, pay = cfg.payload || 100, nb = cfg.nb || 10, ns = 1, catchShip = false;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var flightsS = catchShip ? ns : 1, b = B / nb, s = S / flightsS, cost = b + s + ops, kg = cost * 1e6 / (pay * 1000);
      node._state = { nb: nb, ns: flightsS, caught: catchShip, cost: cost, perKg: kg };
      big.innerHTML = "<span class='fx-big-num'>$" + fmt(kg) + "</span><span class='fx-big-unit'> per kg to orbit · $" + fmt(cost, 1) + "m a launch (model)</span>";
      bars(bx, [{ label: "Booster, spread over its flights", v: b }, { label: "Upper stage, spread over its flights", v: s }, { label: "Fuel and operations", v: ops }, { label: "Total per launch", v: cost, me: true }], Math.max(110, cost), function (v) { return "$" + fmt(v, 1) + "m"; });
      out.innerHTML = catchShip ? "The ship is caught and flown again, so its cost is shared across flights." : "The ship is thrown away, so every launch pays for a whole new one.";
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, ["Upper stage thrown away", "Upper stage caught and reflown"], function (i) { catchShip = i === 1; draw(); });
    slider(body, "Flights per booster", 1, 20, 1, nb, function (v) { nb = v; draw(); });
    slider(body, "Flights per upper stage (if caught)", 1, 20, 1, ns, function (v) { ns = v; draw(); });
  };

  /* closure: three telescopes. Measured phase on baseline ij = true phase + error_i − error_j.
     Summed round the triangle, the errors cancel. With N stations, closure phases keep (N−2)/N of the phase information. */
  FIGS.closure = function (node, cfg) {
    var body = frame(node, cfg.title || "Why closure phases ignore bad clocks", cfg.note);
    var t = cfg.truePhases || [40, -25, 10], err = [0, 0, 0], N = cfg.n || 3, names = ["A–B", "B–C", "C–A"];
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function wrapDeg(x) { x = ((x + 180) % 360 + 360) % 360 - 180; return x; }
    function draw() {
      var m = [wrapDeg(t[0] + err[0] - err[1]), wrapDeg(t[1] + err[1] - err[2]), wrapDeg(t[2] + err[2] - err[0])];
      var closure = wrapDeg(m[0] + m[1] + m[2]), trueC = wrapDeg(t[0] + t[1] + t[2]);
      var frac = (N - 2) / N;
      node._state = { n: N, frac: frac, closure: closure };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(closure) + "°</span><span class='fx-big-unit'> closure phase · true value " + fmt(trueC) + "°</span>";
      var rows = m.map(function (v, i) { return { label: "Measured phase " + names[i] + " (true " + t[i] + "°)", v: Math.abs(v) }; });
      rows.push({ label: "Closure phase (sum of the three)", v: Math.abs(closure), me: true });
      bars(bx, rows, 180, function (v) { return fmt(v) + "°"; });
      out.innerHTML = "With <strong>" + N + " stations</strong> there are " + (N * (N - 1) / 2) + " baselines but only " + ((N - 1) * (N - 2) / 2) + " independent closure phases. They keep <strong>" + fmt(frac * 100) + "%</strong> of the phase information, and none of the station errors.";
      if (node._autoCheck) node._autoCheck();
    }
    ["A", "B", "C"].forEach(function (s, i) {
      slider(body, "Clock error at telescope " + s, -90, 90, 5, 0, function (v) { err[i] = v; draw(); }, function (v) { return v + "°"; });
    });
    slider(body, "Telescopes in the array", 3, 12, 1, N, function (v) { N = v; draw(); });
  };

  /* eigen: the error threshold. A sequence of length L survives copying if L < ln(s) / μ,
     where μ is the error rate per letter and s the copying advantage of the correct sequence. */
  FIGS.eigen = function (node, cfg) {
    var body = frame(node, cfg.title || "How long a molecule can copying keep?", cfg.note);
    var mu = cfg.mu || 1, s = cfg.s || 10, refs = cfg.refs || [];
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var L = Math.log(s) / (mu / 100);
      node._state = { mu: mu, s: s, L: L };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(L) + "</span><span class='fx-big-unit'> letters: the longest sequence this copier can keep</span>";
      var rows = [{ label: "Longest sequence kept", v: L, me: true }];
      refs.forEach(function (r) { rows.push({ label: r.label, v: r.v }); });
      bars(bx, rows, Math.max(400, L), function (v) { return fmt(v); });
      out.innerHTML = "At " + fmt(mu, 2) + "% errors a letter, about " + fmt(100 - 100 * Math.exp(-L * mu / 100), 0) + "% of copies of a sequence that long carry a mistake. Halve the error rate and the limit doubles; a tenfold bigger advantage adds far less.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Copying errors per letter", 0.1, 5, 0.05, mu, function (v) { mu = v; draw(); }, function (v) { return fmt(v, 2) + "%"; });
    slider(body, "Advantage of the correct sequence (times)", 2, 100, 1, s, function (v) { s = v; draw(); }, function (v) { return v + "×"; });
  };

  /* ---------- problems: one per figure ---------- */
  var solvedCount = 0, problemCount = 0, badge = null;
  function updateBadge() {
    if (!badge) {
      badge = el("div", { class: "fx-badge", role: "status", "aria-live": "polite" }, document.body);
    }
    badge.innerHTML = "<span>Problems solved</span><strong>" + solvedCount + " / " + problemCount + "</strong>";
  }

  /* ---------- 22 Nov 2026 figures ---------- */

  /* greenshoe: banks sell 15% more shares than the base deal (a short position).
     Below the offer price they buy shares back in the market, which props up the price.
     Above it they cover by exercising the greenshoe: buying extra shares from the company at the offer price.
     Once the greenshoe is exercised, the short is closed and no stabilising buyer remains. */
  FIGS.greenshoe = function (node, cfg) {
    var body = frame(node, cfg.title || "Who props up a new share price?", cfg.note);
    var offer = cfg.offer || 83, shoe = cfg.shoe || 147, base = cfg.base || 980, p = cfg.price || 97, exercised = false;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var support = (!exercised && p < offer) ? shoe : 0;
      var extra = (exercised || p >= offer) ? shoe * offer / 1000 : 0;
      var lossIfBuy = p > offer ? (p - offer) * shoe / 1000 : 0;
      node._state = { price: p, exercised: exercised, support: support, extra: extra, lossIfBuy: lossIfBuy };
      if (exercised) big.innerHTML = "<span class='fx-big-num'>No buyer</span><span class='fx-big-unit'> of last resort: the banks' short is closed</span>";
      else if (support) big.innerHTML = "<span class='fx-big-num'>" + fmt(shoe) + "m shares</span><span class='fx-big-unit'> the banks buy back in the market, about $" + fmt(shoe * p / 1000, 1) + "bn of support</span>";
      else big.innerHTML = "<span class='fx-big-num'>$" + fmt(lossIfBuy, 1) + "bn</span><span class='fx-big-unit'> the banks would lose by buying back at this price</span>";
      bars(bx, [
        { label: "Shares the banks stand ready to buy in the market", v: support },
        { label: "Extra shares sold by the company (greenshoe)", v: (exercised || p >= offer) ? shoe : 0 },
        { label: "Base deal, for scale", v: base, me: true }
      ], base, function (v) { return fmt(v) + "m"; });
      out.innerHTML = exercised ? "The banks covered their short at $" + offer + " by buying " + shoe + "m new shares from the company. It raised about $" + fmt(shoe * offer / 1000, 1) + "bn more, but nobody now has a reason to buy if the price slides."
        : (p < offer ? "Below $" + offer + " the banks cover their short by buying in the market. Their buying holds the price up, and they profit $" + fmt((offer - p) * shoe / 1000, 1) + "bn."
        : "Above $" + offer + " buying back would cost the banks more than they sold for, so they take the greenshoe instead and buy new shares from the company at $" + offer + ".");
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Share price after listing", 60, 120, 0.5, p, function (v) { p = v; draw(); }, function (v) { return "$" + fmt(v, 2); });
    toggles(body, ["Banks still short (Thursday)", "Greenshoe exercised (Friday)"], function (i) { exercised = i === 1; draw(); });
  };

  /* badloans: capital after losses. L = NPL share × loss rate on bad loans (% of loans).
     Capital ratio after = (capital − L) / (100 − L). Starting capital is illustrative. */
  FIGS.badloans = function (node, cfg) {
    var body = frame(node, cfg.title || "When do bad loans eat a bank's capital?", cfg.note);
    var cap0 = cfg.capital || 10, npl = cfg.npl || 10, lgd = cfg.lgd || 30, min = cfg.min || 10, actual = cfg.actual;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var L = npl * lgd / 100, ratio = (cap0 - L) / (100 - L) * 100, need = Math.max(0, min * (100 - L) / 100 - (cap0 - L));
      node._state = { npl: npl, lgd: lgd, loss: L, ratio: ratio, need: need };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(ratio, 1) + "%</span><span class='fx-big-unit'> capital left, as a share of loans (minimum " + min + "%)</span>";
      bars(bx, [
        { label: "Capital before losses", v: cap0 },
        { label: "Losses: bad loans × share never repaid", v: L },
        { label: "New capital needed to get back to the minimum", v: need, me: true }
      ], Math.max(25, L, need), function (v) { return fmt(v, 1) + "% of loans"; });
      out.innerHTML = ratio < 0 ? "Losses exceed the capital. On paper the banks owe depositors more than their good loans are worth." + (actual != null ? " The reported sector figure is " + actual + "%." : "")
        : (ratio < min ? "Capital survives but sits below the minimum, so the banks must raise more or shrink their lending." : "Capital absorbs the losses and stays above the minimum.");
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Bad loans, share of all loans", 0, 50, 1, npl, function (v) { npl = v; draw(); }, function (v) { return v + "%"; });
    slider(body, "Share of a bad loan never repaid", 0, 100, 1, lgd, function (v) { lgd = v; draw(); }, function (v) { return v + "%"; });
  };

  /* sarbw: SAR ground-range resolution = c / (2 · bandwidth · sin(incidence)).
     Pixels per km² rise with the square of the resolution gain (azimuth matched to range).
     Extra compression needed = pixel growth ÷ downlink growth, against a 16 cm, 700 Mbps baseline. Illustrative. */
  FIGS.sarbw = function (node, cfg) {
    var body = frame(node, cfg.title || "Sharper radar pictures, same-sized pipe", cfg.note);
    var B = cfg.bw || 1200, ang = cfg.angle || 50, dl = cfg.dl || 700, dl0 = cfg.dl0 || 700, B0 = cfg.bw0 || 1200, a0 = cfg.angle0 || 50;
    function res(b, a) { return 15 / ((b / 1000) * Math.sin(a * Math.PI / 180)); }
    var r0 = res(B0, a0);
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var r = res(B, ang), pix = Math.pow(r0 / r, 2), pipe = dl / dl0, extra = pix / pipe;
      node._state = { bw: B, angle: ang, dl: dl, res: r, pix: pix, extra: extra };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(r, 1) + " cm</span><span class='fx-big-unit'> ground resolution</span>";
      bars(bx, [
        { label: "Pixels per km², against the " + fmt(r0, 0) + " cm product", v: pix },
        { label: "Downlink, against Gen4's " + dl0 + " Mbps", v: pipe },
        { label: "Extra compression needed to send the same area", v: extra, me: true }
      ], Math.max(3, pix), function (v) { return fmt(v, 2) + "×"; });
      out.innerHTML = extra <= 1.0001 ? "The bigger pipe covers the extra pixels. No extra compression is needed."
        : "The pixels grow faster than the pipe. To send the same area each pass, the data must shrink <strong>" + fmt(extra, 2) + "×</strong> more, or the satellite must choose what to send.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Radar bandwidth", 300, 1800, 100, B, function (v) { B = v; draw(); }, function (v) { return fmt(v) + " MHz"; });
    slider(body, "Incidence angle (0° = straight down)", 20, 60, 5, ang, function (v) { ang = v; draw(); }, function (v) { return v + "°"; });
    toggles(body, ["Downlink 700 Mbps (Gen4)", "Downlink 1 Gbps (Gen5)"], function (i) { dl = i ? 1000 : 700; draw(); }, dl === 1000 ? 1 : 0);
  };

  /* reroute: fast failover with local rules. At each router: if the link to D is up, take it;
     otherwise try neighbours in a fixed cyclic order, starting after the one the packet came from,
     skipping failed links. Click a link to fail it. Loop = the same (router, came-from) state twice. */
  FIGS.reroute = function (node, cfg) {
    var body = frame(node, cfg.title || "Can local rules always find a way round?", cfg.note);
    var TOP = {
      dense: { pos: { S: [50, 100], A: [165, 30], B: [165, 170], C: [255, 100], D: [355, 100] },
        edges: ["S-A", "S-B", "S-C", "A-B", "A-C", "A-D", "B-C", "B-D", "C-D"],
        order: { S: ["A", "B", "C"], A: ["S", "B", "C"], B: ["S", "C", "A"], C: ["S", "A", "B"] } },
      ring: { pos: { S: [90, 100], A: [150, 35], B: [250, 35], C: [310, 100], D: [250, 165], E: [150, 165] },
        edges: ["S-A", "A-B", "B-C", "C-D", "D-E", "E-S"],
        order: { S: ["A", "E"], A: ["S", "B"], B: ["A", "C"], C: ["B", "D"], E: ["D", "S"] } }
    };
    var topo = cfg.start === "ring" ? "ring" : "dense", failed = {};
    var big = el("div", { class: "fx-big" }, body);
    var s = svg("svg", { viewBox: "0 0 400 200", class: "fx-svg", role: "img", "aria-label": "A small network; click a link to make it fail" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function key(a, b) { return a < b ? a + "-" + b : b + "-" + a; }
    function has(t, a, b) { return t.edges.indexOf(key(a, b)) >= 0 || t.edges.indexOf(a + "-" + b) >= 0 || t.edges.indexOf(b + "-" + a) >= 0; }
    function up(t, a, b) { return has(t, a, b) && !failed[key(a, b)]; }
    function simulate(t) {
      var names = Object.keys(t.pos), seen = { S: true }, st = ["S"];
      while (st.length) { var v = st.pop(); names.forEach(function (w) { if (!seen[w] && up(t, v, w)) { seen[w] = true; st.push(w); } }); }
      var conn = !!seen.D, cur = "S", from = null, path = ["S"], states = {};
      for (var i = 0; i < 60; i++) {
        if (cur === "D") return { conn: conn, ok: true, path: path };
        var k = cur + "<" + from; if (states[k]) return { conn: conn, ok: false, loop: true, path: path };
        states[k] = true;
        var nxt = null;
        if (up(t, cur, "D")) nxt = "D"; else {
          var o = t.order[cur], j0 = from == null ? -1 : o.indexOf(from);
          for (var j = 1; j <= o.length; j++) { var c = o[(j0 + j + o.length) % o.length]; if (up(t, cur, c)) { nxt = c; break; } }
        }
        if (!nxt) return { conn: conn, ok: false, stuck: true, path: path };
        from = cur; cur = nxt; path.push(cur);
      }
      return { conn: conn, ok: false, loop: true, path: path };
    }
    function draw() {
      var t = TOP[topo], r = simulate(t);
      while (s.firstChild) s.removeChild(s.firstChild);
      var used = {};
      for (var i = 1; i < r.path.length; i++) used[key(r.path[i - 1], r.path[i])] = true;
      t.edges.forEach(function (e) {
        var ab = e.split("-"), p = t.pos[ab[0]], q = t.pos[ab[1]], k = key(ab[0], ab[1]);
        var cls = "vz-edge" + (failed[k] ? " dashed bad" : "");
        svg("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], class: cls }, s);
        if (used[k] && !failed[k]) svg("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], class: r.ok ? "vz-p-line-strong" : "vz-p-bad" }, s);
        if (failed[k]) svgText(s, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 4, ["✕"], "vz-node-text bad", "middle");
        var hit = svg("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: "transparent", "stroke-width": 16, tabindex: "0", role: "button", "aria-label": "Link " + e + (failed[k] ? ", failed" : ", working") }, s);
        hit.style.cursor = "pointer";
        function flip() { if (failed[k]) delete failed[k]; else failed[k] = true; draw(); }
        hit.addEventListener("click", flip);
        hit.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); flip(); } });
      });
      Object.keys(t.pos).forEach(function (n) {
        var p = t.pos[n];
        svg("circle", { cx: p[0], cy: p[1], r: 15, class: "vz-node " + (n === "D" ? "good" : n === "S" ? "accent" : "plain") }, s);
        svgText(s, p[0], p[1] + 4, [n], "vz-node-text", "middle");
      });
      var nf = Object.keys(failed).length;
      node._state = { topo: topo, failed: nf, conn: r.conn, ok: r.ok, loop: !!r.loop };
      if (r.ok) big.innerHTML = "<span class='fx-big-num'>Delivered</span><span class='fx-big-unit'> in " + (r.path.length - 1) + " hops, " + nf + " link" + (nf === 1 ? "" : "s") + " down</span>";
      else if (!r.conn) big.innerHTML = "<span class='fx-big-num'>Cut off</span><span class='fx-big-unit'> no path to D exists, so no rule could help</span>";
      else big.innerHTML = "<span class='fx-big-num'>Trapped</span><span class='fx-big-unit'> a path exists, but the packet circles forever</span>";
      out.innerHTML = "Route: <strong>" + r.path.join(" → ") + (r.loop ? " → and round again" : "") + "</strong>. Click a link to cut it or mend it. Each router knows only its own links and where the packet came from.";
      if (node._autoCheck) node._autoCheck();
    }
    toggles(body, ["Dense network", "Ring network"], function (i) { topo = i ? "ring" : "dense"; failed = {}; draw(); }, topo === "ring" ? 1 : 0);
    var rs = el("button", { type: "button", class: "fx-btn ghost" }, body, "Mend all links");
    rs.addEventListener("click", function () { failed = {}; draw(); });
  };

  /* reliability: a demo is one success; a job is many in a row.
     Chance of a mistake-free day = p^n; expected mistakes per day = n·(1−p). Illustrative. */
  FIGS.reliability = function (node, cfg) {
    var body = frame(node, cfg.title || "Why doing it once is easy and doing it all day is hard", cfg.note);
    var p = cfg.p || 99, n = cfg.n || 50;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var q = p / 100, pday = Math.pow(q, n), errs = n * (1 - q), wk = Math.pow(q, n * 7);
      node._state = { p: p, n: n, pday: pday, errs: errs };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(pday * 100, 1) + "%</span><span class='fx-big-unit'> chance of a whole day with no mistakes</span>";
      bars(bx, [
        { label: "Success on any one try", v: q * 100 },
        { label: "A day of " + n + " tasks with no mistakes", v: pday * 100, me: true },
        { label: "A week with no mistakes", v: wk * 100 }
      ], 100, function (v) { return fmt(v, 1) + "%"; });
      out.innerHTML = "Expected mistakes: <strong>" + fmt(errs, errs < 10 ? 2 : 0) + " a day</strong>, or about " + fmt(errs * 365, 0) + " a year. " +
        (pday < 0.5 ? "On most days something goes wrong, so a person has to stay nearby." : "Most days pass cleanly, but mistakes still pile up over a year.");
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Success rate on one task", 90, 99.99, 0.01, p, function (v) { p = v; draw(); }, function (v) { return fmt(v, 2) + "%"; });
    slider(body, "Tasks a day", 1, 500, 1, n, function (v) { n = v; draw(); }, function (v) { return fmt(v); });
  };

  /* roundtrip: percentage falls and rises are not symmetric. Net = (1 − fall)(1 + rise) − 1.
     Rise needed to undo a fall f = f / (1 − f). */
  FIGS.roundtrip = function (node, cfg) {
    var body = frame(node, cfg.title || "Why a big rise can still leave you behind", cfg.note);
    var f = cfg.fall || 23, r = cfg.rise || 31;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var after = 100 * (1 - f / 100), end = after * (1 + r / 100), need = 100 * f / (100 - f);
      node._state = { fall: f, rise: r, end: end, need: need };
      big.innerHTML = "<span class='fx-big-num'>" + (end >= 100 ? "+" : "") + fmt(end - 100, 1) + "%</span><span class='fx-big-unit'> net change after the fall and the rise</span>";
      bars(bx, [
        { label: "Start", v: 100 },
        { label: "After a fall of " + f + "%", v: after },
        { label: "After a rise of " + r + "%", v: end, me: true }
      ], 160, function (v) { return fmt(v, 1); });
      out.innerHTML = "To undo a fall of " + f + "% takes a rise of <strong>" + fmt(need, 1) + "%</strong>. The rise works on a smaller base than the fall did.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Fall", 0, 60, 1, f, function (v) { f = v; draw(); }, function (v) { return v + "%"; });
    slider(body, "Then a rise", 0, 80, 1, r, function (v) { r = v; draw(); }, function (v) { return v + "%"; });
  };

  /* kingmaker: click parties to build a majority in a council. */
  FIGS.kingmaker = function (node, cfg) {
    var body = frame(node, cfg.title || "Who can build a majority?", cfg.note);
    var total = cfg.total, need = cfg.need, picked = {};
    var big = el("div", { class: "fx-big" }, body);
    var track = el("div", { class: "fx-bars" }, body);
    var chips = el("div", { class: "fx-toggles" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    cfg.parties.forEach(function (p) {
      var b = el("button", { type: "button", class: "fx-party", "aria-pressed": "false" }, chips, p.name + " " + p.seats);
      b.addEventListener("click", function () { picked[p.name] = !picked[p.name]; b.setAttribute("aria-pressed", String(!!picked[p.name])); draw(); });
    });
    function draw() {
      var n = 0, names = [];
      cfg.parties.forEach(function (p) { if (picked[p.name]) { n += p.seats; names.push(p.name); } });
      node._state = { seats: n, picked: names };
      big.innerHTML = "<span class='fx-big-num'>" + n + "</span><span class='fx-big-unit'> of " + total + " seats · " + (n >= need ? "a majority" : (need - n) + " short of " + need) + "</span>";
      bars(track, [{ label: "Your coalition", v: n, me: true }, { label: "Majority line", v: need }], total, function (v) { return fmt(v); });
      out.innerHTML = names.length ? "Picked: " + names.join(" + ") + "." : "Click parties to add them.";
      if (node._autoCheck) node._autoCheck();
    }
    draw();
  };

  /* radiator: in vacuum, heat leaves only as radiation. Area = P / (2 · ε · σ · T⁴), two-sided panel,
     emissivity 0.9, ignoring sunlight and Earth-shine falling on the panel. Illustrative. */
  FIGS.radiator = function (node, cfg) {
    var body = frame(node, cfg.title || "In orbit, power is easy and heat is hard", cfg.note);
    var mw = cfg.mw || 1, T = cfg.T || 300, eps = cfg.eps || 0.9, SIG = 5.670e-8;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var a = mw * 1e6 / (2 * eps * SIG * Math.pow(T, 4)), pitch = a / 7140;
      node._state = { mw: mw, T: T, area: a };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(a, 0) + " m²</span><span class='fx-big-unit'> of radiator to shed " + fmt(mw, 1) + " MW at " + T + " K (" + fmt(T - 273, 0) + "°C)</span>";
      bars(bx, [
        { label: "Radiator area, in football pitches", v: pitch, me: true },
        { label: "One football pitch", v: 1 }
      ], Math.max(2, pitch * 1.1), function (v) { return fmt(v, 2); });
      out.innerHTML = "Each m² of panel sheds about <strong>" + fmt(2 * eps * SIG * Math.pow(T, 4) / 1000, 2) + " kW</strong> at this temperature. Every watt the chips use comes out as heat. With no air to carry it away, the panel must glow it into space, and the heat it sheds rises with the <strong>fourth power</strong> of its temperature.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Computing power", 0.1, 10, 0.1, mw, function (v) { mw = v; draw(); }, function (v) { return fmt(v, 1) + " MW"; });
    slider(body, "Radiator temperature", 250, 450, 5, T, function (v) { T = v; draw(); }, function (v) { return v + " K"; });
  };

  /* darkwave: ultralight dark matter behaves as a wave. Frequency f = mc²/h; de Broglie wavelength
     λ = h/(m·v) with v ≈ 220 km/s (the Sun's speed round the galaxy); coherence ≈ 10⁶ oscillations. */
  FIGS.darkwave = function (node, cfg) {
    var body = frame(node, cfg.title || "How light must dark matter be to act like a wave?", cfg.note);
    var lg = cfg.log != null ? cfg.log : -10;
    var big = el("div", { class: "fx-big" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function len(m) {
      var kpc = 3.086e19;
      if (m >= kpc * 0.1) return fmt(m / kpc, m / kpc < 10 ? 2 : 0) + " kiloparsecs";
      if (m >= 1.496e11 * 0.5) return fmt(m / 1.496e11, 1) + " times the Earth–Sun distance";
      if (m >= 1000) return fmt(m / 1000, 0) + " km";
      if (m >= 1) return fmt(m, 1) + " m";
      if (m >= 1e-3) return fmt(m * 1000, 1) + " mm";
      return fmt(m * 1e6, 2) + " µm";
    }
    function period(s) {
      if (s >= 3.156e13) return fmt(s / 3.156e13, 1) + " million years";
      if (s >= 3.156e9) return fmt(s / 3.156e7, 0) + " years";
      if (s >= 3.156e7) return fmt(s / 3.156e7, 1) + " years";
      if (s >= 86400) return fmt(s / 86400, 1) + " days";
      if (s >= 3600) return fmt(s / 3600, 1) + " hours";
      if (s >= 1) return fmt(s, 1) + " s";
      if (s >= 1e-3) return fmt(s * 1e3, 2) + " ms";
      if (s >= 1e-6) return fmt(s * 1e6, 2) + " µs";
      return fmt(s * 1e9, 2) + " ns";
    }
    function draw() {
      var m = Math.pow(10, lg), f = m * 2.418e14, lam = 1.24e-6 / (m * 7.3e-4), T = 1 / f, coh = 1e6 * T;
      node._state = { log: lg, lamKpc: lam / 3.086e19, f: f };
      big.innerHTML = "<span class='fx-big-num'>" + len(lam) + "</span><span class='fx-big-unit'> wavelength for a particle of 10<sup>" + fmt(lg, 1) + "</sup> eV</span>";
      out.innerHTML = "The field rises and falls once every <strong>" + period(T) + "</strong>, and keeps its rhythm for about <strong>" + period(coh) + "</strong>. " +
        "For scale, an electron is about 5 × 10<sup>5</sup> eV. " +
        (lam > 3.086e18 ? "At this mass the wave is as big as a galaxy's core, so it would smooth out the smallest clumps of dark matter." :
          (lam > 1 ? "The wave is far bigger than any lab, so a detector sits inside one crest and feels the whole field swing together." : "The wave is small, so the particle starts to act like a lump rather than a wave."));
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Particle mass (power of ten, in eV)", -24, 0, 0.5, lg, function (v) { lg = v; draw(); }, function (v) { return "10^" + fmt(v, 1) + " eV"; });
  };

  /* secondround: an energy shock lifts inflation for one year, then drops out of the yearly rate.
     What stays is the part that feeds into wages and other prices (pass-through p). A rate rise is
     modelled as cutting pass-through by 40%. Illustrative toy model, not a forecast. */
  FIGS.secondround = function (node, cfg) {
    var body = frame(node, cfg.title || "When should a central bank fight an energy shock?", cfg.note);
    var E = cfg.shock != null ? cfg.shock : 1.6, p = cfg.p != null ? cfg.p : 0.4, hike = 0, tgt = cfg.target || 2, cut = cfg.cut || 0.4;
    var big = el("div", { class: "fx-big" }, body);
    var chart = lineChart(body, { x0: 0, x1: 3.3, y0: 1, y1: 7, yticks: [2, 4, 6], xticks: [0, 1, 2, 3], xfmt: function (t) { return t ? "year " + t : "now"; }, yfmt: function (t) { return t + "%"; }, label: "Inflation path after an energy shock" });
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var q = p * (hike ? 1 - cut : 1);
      var y1 = tgt + E, y2 = tgt + E * q, y3 = tgt + E * q * q;
      node._state = { shock: E, p: p, hike: !!hike, y2: y2, y3: y3 };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(y2, 1) + "%</span><span class='fx-big-unit'> inflation in year 2, after the energy jump has dropped out</span>";
      chart.draw([
        { pts: [[0, tgt], [1, y1], [2, y2], [3, y3]], cls: "fx-line-vol" }
      ], [{ y: tgt + 0.5, label: "2.5%: target + half a point" }]);
      out.innerHTML = "Year 1 is the shock itself: <strong>" + fmt(y1, 1) + "%</strong>. A rate rise cannot make oil cheaper. " +
        "What it can do is stop the shock spreading into wages and other prices, the <strong>second round</strong>. " +
        (hike ? "With a rise, " + fmt(100 * q, 0) + "% of the shock carries into year 2, at the cost of slower growth." : "Holding, " + fmt(100 * p, 0) + "% of the shock carries into year 2.");
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Energy shock to inflation", 0, 4, 0.1, E, function (v) { E = v; draw(); }, function (v) { return "+" + fmt(v, 1) + " pts"; });
    slider(body, "Pass-through into wages and prices", 0, 0.8, 0.02, p, function (v) { p = v; draw(); }, function (v) { return fmt(100 * v, 0) + "%"; });
    toggles(body, ["Bank holds", "Bank raises rates"], function (i) { hike = i; draw(); });
  };

  /* backlog: a multi-year contract adds its value spread over its life, not all at once. */
  FIGS.backlog = function (node, cfg) {
    var body = frame(node, cfg.title || "How big is a record contract, really?", cfg.note);
    var V = cfg.value || 487, R = cfg.revenue || 432.5, yrs = cfg.years || 3;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var a = V / yrs, share = a / R;
      node._state = { years: yrs, perYear: a, share: share };
      big.innerHTML = "<span class='fx-big-num'>+" + fmt(100 * share, 1) + "%</span><span class='fx-big-unit'> a year on top of this year's revenue guidance</span>";
      bars(bx, [
        { label: "Headline contract value", v: V },
        { label: "Revenue guidance, this year", v: R },
        { label: "Contract revenue per year", v: a, me: true }
      ], Math.max(V, R) * 1.05, function (v) { return "$" + fmt(v, 0) + "m"; });
      out.innerHTML = "Spread evenly over <strong>" + fmt(yrs, 1) + " years</strong>, the deal brings in about <strong>$" + fmt(a, 0) + "m a year</strong>. Backlog counts the whole value at signing; revenue arrives only as the service is delivered.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Contract length", 1, 10, 0.5, yrs, function (v) { yrs = v; draw(); }, function (v) { return fmt(v, 1) + " years"; });
  };

  /* adherence: the average result across everyone who starts a drug mixes those who stay on it and those who stop. */
  FIGS.adherence = function (node, cfg) {
    var body = frame(node, cfg.title || "Why real-world results fall short of trials", cfg.note);
    var s = cfg.stay != null ? cfg.stay : 31, a = cfg.persist != null ? cfg.persist : 8, q = cfg.quit != null ? cfg.quit : 2, trial = cfg.trial || 15;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var avg = s / 100 * a + (1 - s / 100) * q;
      node._state = { stay: s, persist: a, quit: q, avg: avg };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(avg, 1) + "%</span><span class='fx-big-unit'> average weight lost by everyone who started</span>";
      bars(bx, [
        { label: "Trial result", v: trial },
        { label: "Those who stayed on", v: a },
        { label: "Those who stopped", v: q },
        { label: "Everyone who started", v: avg, me: true }
      ], 25, function (v) { return fmt(v, 1) + "%"; });
      out.innerHTML = "<strong>" + s + "%</strong> stay on the drug. Two things pull the real-world number down: fewer people stay on, and those who stay on lose less than trial patients did.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Share still on the drug at one year", 0, 100, 1, s, function (v) { s = v; draw(); }, function (v) { return v + "%"; });
    slider(body, "Weight lost by those who stay on", 0, 25, 0.5, a, function (v) { a = v; draw(); }, function (v) { return fmt(v, 1) + "%"; });
    slider(body, "Weight lost by those who stop (illustrative)", 0, 10, 0.5, q, function (v) { q = v; draw(); }, function (v) { return fmt(v, 1) + "%"; });
  };

  /* spinbarrier: a rubble pile held only by gravity flies apart faster than P = sqrt(3π/Gρ).
     Spinning faster needs internal strength, roughly σ ≈ ρR²(ω²/2 − 2πGρ/3) at the centre of a sphere.
     Order-of-magnitude only. */
  FIGS.spinbarrier = function (node, cfg) {
    var body = frame(node, cfg.title || "How fast can a pile of rubble spin?", cfg.note);
    var rho = cfg.rho || 2, D = cfg.D || 2.5, P = cfg.P || 60, G = 6.674e-11;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function pa(x) { return x >= 1e6 ? fmt(x / 1e6, 1) + " MPa" : x >= 1e3 ? fmt(x / 1e3, 0) + " kPa" : fmt(x, 0) + " Pa"; }
    function draw() {
      var r = rho * 1000, R = D * 500, w = 2 * Math.PI / (P * 60);
      var crit = Math.sqrt(3 * Math.PI / (G * r)) / 3600;
      var need = Math.max(0, r * R * R * (w * w / 2 - 2 * Math.PI * G * r / 3));
      node._state = { rho: rho, D: D, P: P, crit: crit, need: need };
      big.innerHTML = "<span class='fx-big-num'>" + (need > 0 ? pa(need) : "none") + "</span><span class='fx-big-unit'> of internal strength needed to hold together</span>";
      var lg = function (x) { return x > 1 ? Math.log10(x) : 0; };
      bars(bx, [
        { label: "Needed by this asteroid", v: lg(need), me: true },
        { label: "Damp sand (about 1 kPa)", v: 3 },
        { label: "Weak rock (about 1 MPa)", v: 6 }
      ], 8, function (v) { return v ? "10^" + fmt(v, 1) + " Pa" : "0"; });
      out.innerHTML = "A pile of rubble this dense flies apart if it turns faster than once every <strong>" + fmt(crit, 2) + " hours</strong>. This one turns every <strong>" + fmt(P, 1) + " minutes</strong>. " +
        (need > 0 ? "Its spin flings its middle apart harder than gravity holds it, so something must glue it together." : "Gravity alone can hold it together.");
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Bulk density", 1, 3.5, 0.1, rho, function (v) { rho = v; draw(); }, function (v) { return fmt(v, 1) + " g/cm³"; });
    slider(body, "Diameter", 0.1, 3, 0.05, D, function (v) { D = v; draw(); }, function (v) { return fmt(v, 2) + " km"; });
    slider(body, "Spin period", 1, 300, 0.5, P, function (v) { P = v; draw(); }, function (v) { return fmt(v, 1) + " min"; });
  };

  /* truce: a side strikes during a truce if the gain beats the expected cost, p(blamed) × cost if blamed. Illustrative. */
  FIGS.truce = function (node, cfg) {
    var body = frame(node, cfg.title || "Why a truce needs someone to keep score", cfg.note);
    var g = cfg.g != null ? cfg.g : 6, p = cfg.p != null ? cfg.p : 20, c = cfg.c != null ? cfg.c : 10;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var cost = p / 100 * c, holds = cost >= g;
      node._state = { g: g, p: p, c: c, cost: cost, holds: holds };
      big.innerHTML = "<span class='fx-big-num'>" + (holds ? "Holds" : "Breaks") + "</span><span class='fx-big-unit'> · a side " + (holds ? "does better keeping the truce" : "does better striking") + "</span>";
      bars(bx, [
        { label: "Gain from a strike", v: g },
        { label: "Expected cost: chance of blame × cost if blamed", v: cost, me: true }
      ], 20, function (v) { return fmt(v, 1) + " pts"; });
      out.innerHTML = "A strike costs a side only if it is pinned on that side. At a <strong>" + p + "%</strong> chance of blame, a penalty of " + fmt(c) + " points is worth just <strong>" + fmt(cost, 1) + "</strong> points in advance." +
        (holds ? " That outweighs the gain, so both sides are better off keeping the truce." : " The gain is bigger, so striking pays.");
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Gain from a strike (points)", 0, 20, 1, g, function (v) { g = v; draw(); });
    slider(body, "Chance a strike is pinned on the side that made it", 0, 100, 5, p, function (v) { p = v; draw(); }, function (v) { return v + "%"; });
    slider(body, "Cost if blamed (points)", 0, 20, 1, c, function (v) { c = v; draw(); });
  };

  /* bondyear: one year's return on a bond ≈ income (starting yield) − duration × change in yield. Illustrative, ignores convexity. */
  FIGS.bondyear = function (node, cfg) {
    var body = frame(node, cfg.title || "How a bond loses money in a year", cfg.note);
    var y0 = cfg.y0 != null ? cfg.y0 : 4.5, dy = cfg.dy != null ? cfg.dy : 0, d = cfg.d || 8;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var price = -d * dy, total = y0 + price;
      node._state = { y0: y0, dy: dy, d: d, price: price, total: total };
      big.innerHTML = "<span class='fx-big-num'>" + (total >= 0 ? "+" : "−") + fmt(Math.abs(total), 1) + "%</span><span class='fx-big-unit'> return over the year</span>";
      bars(bx, [
        { label: "Interest earned", v: y0 },
        { label: price >= 0 ? "Price gain" : "Price loss", v: Math.abs(price) },
        { label: total >= 0 ? "Total gain" : "Total loss", v: Math.abs(total), me: true }
      ], 16, function (v) { return fmt(v, 1) + "%"; });
      out.innerHTML = "Yields move <strong>" + (dy >= 0 ? "up " : "down ") + fmt(Math.abs(dy), 2) + " points</strong>. With a duration of " + d + " years, the price moves about " + d + " times that, the other way. Gold pays no interest at all, so the same rise in yields makes holding it dearer.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Yield at the start of the year", 0, 8, 0.25, y0, function (v) { y0 = v; draw(); }, function (v) { return fmt(v, 2) + "%"; });
    slider(body, "Change in yield over the year", -2, 2, 0.05, dy, function (v) { dy = v; draw(); }, function (v) { return (v > 0 ? "+" : "") + fmt(v, 2) + " pts"; });
    slider(body, "Duration (how sensitive the price is)", 1, 20, 1, d, function (v) { d = v; draw(); }, function (v) { return v + " years"; });
  };

  /* santa: true behaviour B ~ N(0,1); each year's logbook score S = B + σ·noise. The lowest share q are labelled naughty.
     Precision: share of the labelled who are truly in the bottom fifth. Flip: share of last year's naughty labelled nice next year, behaviour unchanged. */
  FIGS.santa = function (node, cfg) {
    var body = frame(node, cfg.title || "Why so many naughty children are nice next year", cfg.note);
    var sig = cfg.sigma != null ? cfg.sigma : 0.5, q = cfg.cut || 20, N = 4000;
    var seed = 20261227;
    function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    function gauss() { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    var B = [], E1 = [], E2 = [];
    for (var i = 0; i < N; i++) { B.push(gauss()); E1.push(gauss()); E2.push(gauss()); }
    var bSorted = B.slice().sort(function (a, b) { return a - b; }), bCut = bSorted[Math.floor(N * 0.2)];
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var s1 = [], s2 = [], k;
      for (k = 0; k < N; k++) { s1.push(B[k] + sig * E1[k]); s2.push(B[k] + sig * E2[k]); }
      var c1 = s1.slice().sort(function (a, b) { return a - b; })[Math.floor(N * q / 100)];
      var c2 = s2.slice().sort(function (a, b) { return a - b; })[Math.floor(N * q / 100)];
      var lab = 0, truly = 0, flip = 0;
      for (k = 0; k < N; k++) if (s1[k] < c1) { lab++; if (B[k] < bCut) truly++; if (s2[k] >= c2) flip++; }
      var prec = lab ? truly / lab : 0, fl = lab ? flip / lab : 0;
      node._state = { sigma: sig, cut: q, precision: prec, flip: fl };
      big.innerHTML = "<span class='fx-big-num'>" + fmt(fl * 100) + "%</span><span class='fx-big-unit'> of this year's naughty list is nice next year, with no change in behaviour</span>";
      bars(bx, [
        { label: "Of the naughty list, truly in the bottom fifth", v: prec * 100 },
        { label: "Of the naughty list, moved to nice next year", v: fl * 100, me: true }
      ], 100, function (v) { return fmt(v) + "%"; });
      out.innerHTML = "Each child's logbook score is real behaviour plus noise. A child who lands on the list is often one who had a bad-luck year in the logbook. Next year the luck is fresh, so the score drifts back toward the child's true level: <strong>regression to the mean</strong>.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Noise in the logbook (relative to real differences)", 0, 2, 0.05, sig, function (v) { sig = v; draw(); }, function (v) { return fmt(v, 2); });
    slider(body, "Share of children put on the naughty list", 5, 50, 5, q, function (v) { q = v; draw(); }, function (v) { return v + "%"; });
  };

  /* alphabeta: energy bookkeeping for decay routes. α alone needs Qα > 0; β alone needs Qβ > 0;
     simultaneous αβ needs Qβ(parent) + Qα(β-daughter) > 0. Toy numbers in MeV. */
  FIGS.alphabeta = function (node, cfg) {
    var body = frame(node, cfg.title || "When two forbidden steps make one allowed jump", cfg.note);
    var qa = cfg.qa != null ? cfg.qa : 1, qb = cfg.qb != null ? cfg.qb : 0.5, qd = cfg.qd != null ? cfg.qd : 2;
    var big = el("div", { class: "fx-big" }, body);
    var bx = el("div", { class: "fx-bars" }, body);
    var out = el("p", { class: "fx-readout" }, body);
    function draw() {
      var qab = qb + qd, aOpen = qa > 0, bOpen = qb > 0, abOpen = qab > 0;
      node._state = { qa: qa, qb: qb, qd: qd, qab: qab, aOpen: aOpen, bOpen: bOpen, abOpen: abOpen };
      var open = [];
      if (aOpen) open.push("alpha decay");
      if (bOpen) open.push("beta decay" + (qd > 0 ? ", then alpha" : ""));
      if (abOpen) open.push("simultaneous αβ");
      big.innerHTML = "<span class='fx-big-num'>" + (open.length ? open.length : "0") + "</span><span class='fx-big-unit'> route" + (open.length === 1 ? "" : "s") + " open" + (open.length ? ": " + open.join(" · ") : ": the nucleus is stable") + "</span>";
      function row(label, v) { return { label: label + (v > 0 ? " · open" : " · closed"), v: Math.max(0, v + 3) }; }
      bars(bx, [row("Alpha alone", qa), row("Beta alone", qb), row("Alpha and beta at once", qab)].map(function (r, i) { if (i === 2) r.me = true; return r; }), 14, function (v) { return (v - 3 >= 0 ? "+" : "−") + fmt(Math.abs(v - 3), 1) + " MeV"; });
      out.innerHTML = "A route is open only if it releases energy. The combined jump releases the beta step's energy plus the alpha step's, so a big alpha release can pay for a beta step that is <strong>forbidden on its own</strong>. Because it needs the strong and weak forces in one transition, it is very slow.";
      if (node._autoCheck) node._autoCheck();
    }
    slider(body, "Energy released by alpha decay alone", -3, 6, 0.1, qa, function (v) { qa = v; draw(); }, function (v) { return fmt(v, 1) + " MeV"; });
    slider(body, "Energy released by beta decay alone", -3, 3, 0.1, qb, function (v) { qb = v; draw(); }, function (v) { return fmt(v, 1) + " MeV"; });
    slider(body, "Alpha energy of the nucleus beta decay would make", -3, 8, 0.1, qd, function (v) { qd = v; draw(); }, function (v) { return fmt(v, 1) + " MeV"; });
  };

  var CHECKS = {
    // Each returns true when the figure's state answers its problem.
    priceBetween: function (st, p) { return st && st.price >= p.lo && st.price <= p.hi; },
    maxLoan: function (st, p) { return st && st.years === p.years && st.rate >= p.rateLo && st.rate <= p.rateHi && st.pay <= p.budget && st.loan >= p.minLoan; },
    majorityWithout: function (st) { return st && st.seats >= st.need && !st.blocked; },
    cubeSize: function (st, p) { return st && st.n === p.n; },
    netBetween: function (st, p) { return st && st.net >= p.lo && st.net <= p.hi; },
    rearrangeValid: function (st) { return st && st.valid; },
    downlinkAll: function (st, p) { return st && st.share >= 1 && st.passes <= p.maxPasses && st.ratio <= p.maxRatio; },
    uniqueSat: function (st, p) { return st && st.sat >= p.min; },
    darkRatio: function (st, p) { return st && st.inside && st.ratio >= p.lo && st.ratio <= p.hi; },
    relErrBelow: function (st, p) { return st && Math.abs(st.sigma - p.sigma) < 1e-3 && st.rel <= p.max; },
    debtFlat: function (st, p) { return st && Math.abs(st.r - p.r) < 1e-6 && Math.abs(st.g - p.g) < 1e-6 && st.d10 <= st.d0 + 0.05 && st.pb <= p.maxPb + 1e-6; },
    warEnds: function (st, p) { return st && st.months <= p.months && (st.pa >= p.full || st.pr >= p.full); },
    launchBelow: function (st, p) { return st && st.cost <= p.max; },
    rupiahHolds: function (st, p) { return st && st.doubt && st.steady && st.rate <= p.maxRate + 1e-6; },
    bothFears: function (st, p) { return st && st.fall >= p.minFall && st.yield >= p.minYield - 1e-9; },
    majorityNoArab: function (st) { return st && st.seats >= 61 && st.lead && !st.arab; },
    cashBack: function (st, p) { return st && st.firm === p.firm && st.fcf >= 0 && st.chg >= p.minChg; },
    swingOnly: function (st, p) { return st && st.moved.length === 1 && st.moved[0] === p.group && Math.abs(st.total - p.target) <= p.tol + 1e-9; },
    gainAbove: function (st, p) { return st && st.gain >= p.min && st.gain <= p.max && Math.abs(st.saving - p.saving) <= p.tol; },
    subFirst: function (st, p) { return st && st.subWins && st.logn <= p.maxLog + 1e-9; },
    allDown: function (st, p) { return st && st.share >= 1 && st.ratio <= p.maxRatio + 1e-9 && st.kw <= p.maxKw + 1e-9; },
    oneSwapWinner: function (st) { return st && st.winner && st.changed === 1; },
    seatsNear: function (st, p) { return st && st.margin === p.margin && Math.abs(st.seats - p.seats) <= p.tol; },
    fallNear: function (st, p) { return st && st.cancel === 0 && Math.abs(st.rate - p.rate) < 1e-9 && Math.abs(st.fall - p.fall) <= p.tol; },
    impliedOdds: function (st, p) { return st && st.deal === p.deal && Math.abs(st.gap) <= p.tol; },
    latencyUnder: function (st, p) { return st && !st.relay && st.proc === p.proc && st.total <= p.max + 1e-9 && st.stations <= p.maxStations; },
    fitsDespite: function (st, p) { return st && st.trial === p.trial && st.share >= p.minShare && st.inside; },
    annualNear: function (st, p) { return st && Math.abs(st.ann - p.target) <= p.tol; },
    lendersJust: function (st, p) { return st && st.fall === p.fall && st.lenders > 0 && st.credit <= p.max + 1e-9; },
    emisBetween: function (st, p) { return st && st.g === p.g && st.e === p.e && st.em <= p.hi + 1e-9 && st.em >= p.lo - 1e-9; },
    perKgBelow: function (st, p) { return st && st.perKg <= p.max + 1e-9; },
    closureKeep: function (st, p) { return st && st.frac >= p.min - 1e-9 && (st.n - 3) / (st.n - 1) < p.min; },
    eigenFit: function (st, p) { return st && st.s === p.s && st.L >= p.L && st.mu >= p.muLo - 1e-9; },
    badCap: function (st, p) { return st && st.npl === p.npl && st.ratio >= p.lo - 1e-9 && st.ratio <= p.hi + 1e-9; },
    sarFit: function (st, p) { return st && st.dl === p.dl && st.extra <= 1.0001 && st.res <= p.maxRes + 1e-9; },
    loopFound: function (st, p) { return st && st.topo === 'dense' && st.loop && st.conn && st.failed <= p.maxFailed; },
    perfectDay: function (st, p) { return st && st.n === p.n && st.pday >= p.min - 1e-9 && st.p <= p.maxP + 1e-9; },
    waveSize: function (st, p) { return st && st.lamKpc >= p.lo && st.lamKpc <= p.hi; },
    holdLine: function (st, p) { return st && !st.hike && Math.abs(st.shock - p.shock) < 1e-6 && st.y2 <= p.max + 1e-9 && st.p >= p.minP - 1e-9; },
    shareNear: function (st, p) { return st && st.share >= p.lo - 1e-9 && st.share <= p.hi + 1e-9; },
    avgNear: function (st, p) { return st && st.persist === p.persist && st.quit === p.quit && Math.abs(st.avg - p.avg) <= p.tol + 1e-9; },
    truceHolds: function (st, p) { return st && st.g === p.g && st.c === p.c && st.holds && st.p <= p.maxP; },
    bondLoss: function (st, p) { return st && Math.abs(st.y0 - p.y0) < 1e-9 && st.d === p.d && st.total < 0 && st.dy <= p.maxDy + 1e-9; },
    flipNear: function (st, p) { return st && st.cut === p.cut && Math.abs(st.flip - p.flip) <= p.tol; },
    onlyAB: function (st) { return st && !st.aOpen && !st.bOpen && st.abOpen; }
  };
  function problem(node, p) {
    problemCount++;
    var box = el("div", { class: "fx-problem" });
    var head = node.querySelector(".fx-head");
    if (head && head.nextSibling) node.insertBefore(box, head.nextSibling); else node.insertBefore(box, node.firstChild);
    var top = el("div", { class: "fx-problem-top" }, box);
    el("span", { class: "fx-problem-label" }, top, "Problem");
    var status = el("span", { class: "fx-status" }, top, "Unsolved");
    if (p.type !== "predict") el("p", { class: "fx-problem-text" }, box, p.text);
    var controls = el("div", { class: "fx-problem-controls" }, box);
    var feedback = el("p", { class: "fx-feedback", hidden: "" }, box);
    var done = false;
    function solve() {
      if (done) return;
      done = true; solvedCount++; updateBadge();
      status.textContent = "Solved ✓"; status.classList.add("ok"); box.classList.add("solved");
      feedback.hidden = false; feedback.innerHTML = "<strong>Solved.</strong> " + p.why;
      controls.querySelectorAll("button").forEach(function (b) { if (!b.classList.contains("fx-opt-pick")) b.disabled = true; });
    }
    function miss(msg) { if (done) return; feedback.hidden = false; feedback.innerHTML = msg || "Not yet. Keep exploring the figure."; }
    if (p.type === "choice") {
      p.options.forEach(function (o, i) {
        var b = el("button", { type: "button", class: "fx-opt-pick" }, controls, o);
        b.addEventListener("click", function () {
          if (done) return;
          if (i === p.answer) { b.classList.add("right"); solve(); } else { b.classList.add("wrong"); miss("Not quite. Use the figure, then try again."); }
        });
      });
    } else if (p.type === "predict") {
      node._predicted = function (close) { if (close) solve(); else { done = true; status.textContent = "Answered"; feedback.hidden = false; feedback.innerHTML = "Not close this time. The reveal above shows why."; } };
      el("span", { class: "fx-problem-hint-inline" }, controls, "Make your guess in the figure, then press Reveal. Within 15% counts as solved.");
    } else {
      var check = function () { return CHECKS[p.check] && CHECKS[p.check](node._state, p); };
      var btn = el("button", { type: "button", class: "fx-btn" }, controls, "Check my answer");
      btn.addEventListener("click", function () { if (check()) solve(); else miss(p.miss); });
      if (p.auto) node._autoCheck = function () { if (check()) solve(); };
    }
    if (p.hint) {
      var h = el("button", { type: "button", class: "fx-btn ghost" }, controls, "Hint");
      h.addEventListener("click", function () { if (!done) { feedback.hidden = false; feedback.innerHTML = "<strong>Hint:</strong> " + p.hint; } });
    }
    updateBadge();
  }

  /* ---------- people cards ---------- */
  function people() {
    var data = {};
    var src = document.getElementById("people");
    if (src) { try { data = JSON.parse(src.textContent); } catch (e) { data = {}; } }
    var card = el("div", { class: "fx-who", role: "dialog", hidden: "" }, document.body);
    var openFor = null;
    function show(t) {
      var d = data[t.getAttribute("data-who")]; if (!d) return;
      card.innerHTML = (d.img ? "<img src='" + d.img + "' alt='' loading='lazy'>" : "") +
        "<div><strong>" + d.name + "</strong><span class='fx-who-role'>" + (d.role || "") + "</span><p>" + d.bio + "</p>" +
        (d.url ? "<a href='" + d.url + "' target='_blank' rel='noopener'>Wikipedia ↗</a>" : "") + "</div>";
      card.hidden = false; openFor = t;
      var r = t.getBoundingClientRect();
      card.style.left = Math.max(12, Math.min(window.innerWidth - 332, r.left + window.scrollX)) + "px";
      card.style.top = (r.bottom + window.scrollY + 8) + "px";
    }
    function hide() { card.hidden = true; openFor = null; }
    // Mouse: show only while the pointer is on the name and hide the moment
    // it leaves; the card never takes the pointer (CSS .passive), so it can't
    // block text. Touch: tap a name to show, tap anywhere else to close.
    document.querySelectorAll(".who[data-who]").forEach(function (t) {
      var d = data[t.getAttribute("data-who")];
      if (!d) return;
      t.setAttribute("tabindex", "0");
      t.addEventListener("pointerenter", function (ev) { if (ev.pointerType === "mouse") { card.classList.add("passive"); show(t); } });
      t.addEventListener("pointerleave", function (ev) { if (ev.pointerType === "mouse") hide(); });
      t.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (card.classList.contains("passive") && openFor === t) { hide(); if (d.url) window.open(d.url, "_blank", "noopener"); return; }
        card.classList.remove("passive");
        if (openFor === t && !card.hidden) hide(); else show(t);
      });
      t.addEventListener("keydown", function (ev) { if (ev.key === "Enter") show(t); if (ev.key === "Escape") hide(); });
      t.addEventListener("blur", function () { if (card.classList.contains("passive")) hide(); });
    });
    card.addEventListener("click", function (ev) { ev.stopPropagation(); });
    document.addEventListener("click", hide);
    window.addEventListener("scroll", function () { if (card.classList.contains("passive")) hide(); }, { passive: true });
  }

  function init() {
    document.querySelectorAll(".fig[data-fig]").forEach(function (node) {
      var f = FIGS[node.getAttribute("data-fig")];
      if (!f) return;
      var cfg = {};
      try { cfg = JSON.parse(node.getAttribute("data-config") || "{}"); } catch (e) { cfg = {}; }
      try { f(node, cfg); if (cfg.problem) problem(node, cfg.problem); } catch (e) { node.innerHTML = "<p class='fx-note'>This figure couldn't load.</p>"; if (window.console) console.error(e); }
    });
    glossary();
    people();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
