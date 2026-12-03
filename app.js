/* Calendário de postagens do Chris — site estático, sem dependências. */
(function () {
  "use strict";

  const HOUR_START = 6;
  const HOUR_END = 24;
  const HOUR_H = 48;
  const SLOT_MIN = 30;
  const MONTHS = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
  ];
  const DOW = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  const DOW_FULL = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
  const PLATFORMS = ["youtube", "tiktok", "instagram_teste", "instagram_reel", "instagram_feed"];
  const PLATFORM_LABEL = {
    youtube: "YouTube",
    tiktok: "TikTok",
    instagram_teste: "Instagram teste",
    instagram_reel: "Instagram reel",
    instagram_feed: "Instagram feed",
  };
  const PLATFORM_SHORT = {
    youtube: "YT",
    tiktok: "TT",
    instagram_teste: "IG teste",
    instagram_reel: "IG reel",
    instagram_feed: "IG feed",
  };
  const TZ = "America/Sao_Paulo";

  const state = {
    data: null,
    view: "mes",
    cursor: null,
    enabled: { youtube: true, tiktok: true, instagram_teste: true, instagram_reel: true, instagram_feed: true },
    selected: null,
    open: {},
    today: "",
    now: "",
    query: "",
    metaMonth: "",
    goal: "",
  };

  function pad(n) { return String(n).padStart(2, "0"); }
  function toIso(y, m, d) { return y + "-" + pad(m) + "-" + pad(d); }
  function parts(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return { y, m, d };
  }
  function addDays(iso, n) {
    const { y, m, d } = parts(iso);
    const dt = new Date(Date.UTC(y, m - 1, d + n));
    return toIso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  function addMonths(iso, n) {
    const { y, m, d } = parts(iso);
    const dt = new Date(Date.UTC(y, m - 1 + n, 1));
    const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
    return toIso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, Math.min(d, last));
  }
  function mon0(iso) {
    const { y, m, d } = parts(iso);
    return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  }
  function weekStart(iso) { return addDays(iso, -mon0(iso)); }
  function monthStart(iso) { const { y, m } = parts(iso); return toIso(y, m, 1); }
  function monthGrid(iso) {
    const start = weekStart(monthStart(iso));
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }
  function fmtDay(iso) {
    const { d, m, y } = parts(iso);
    return pad(d) + "/" + pad(m) + "/" + y;
  }
  function fmtLong(iso) {
    const { d, m, y } = parts(iso);
    return DOW_FULL[mon0(iso)] + ", " + d + " de " + MONTHS[m - 1].toLowerCase() + " de " + y;
  }
  function monthTitle(iso) {
    const { m, y } = parts(iso);
    return MONTHS[m - 1] + " " + y;
  }
  function timeToMin(time) {
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m;
  }
  function hourLabel(h) { return pad(h) + ":00"; }

  function nowInBRT() {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const bits = Object.fromEntries(fmt.formatToParts(new Date()).map((p) => [p.type, p.value]));
    return { date: bits.year + "-" + bits.month + "-" + bits.day, time: bits.hour + ":" + bits.minute };
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (v == null || v === false) return;
        if (k === "class") node.className = v;
        else if (k === "dataset") Object.assign(node.dataset, v);
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === "text") node.textContent = v;
        else if (k === "html") node.innerHTML = v;
        else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
        else node.setAttribute(k, v === true ? "" : String(v));
      });
    }
    (children || []).forEach((c) => { if (c) node.appendChild(c); });
    return node;
  }

  function svgEl(tag, attrs, children) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    (children || []).forEach((c) => node.appendChild(c));
    return node;
  }

  function logoYouTube(size) {
    const s = size || 16;
    const svg = svgEl("svg", { width: s, height: s, viewBox: "0 0 24 24", "aria-hidden": "true" }, [
      svgEl("rect", { width: 24, height: 24, rx: 6, fill: "#F2A93B" }),
      svgEl("path", { d: "M10 8.2l6.5 3.8L10 15.8V8.2z", fill: "#060606" }),
    ]);
    const wrap = el("span", { class: "logo" });
    wrap.appendChild(svg);
    return wrap;
  }
  function logoTikTok(size) {
    const s = size || 16;
    const note = "M16.2 5.2v9.05a3.65 3.65 0 1 1-2.15-3.32V8.15c1.05.7 2.3 1.15 3.65 1.25V5.2h-1.5z";
    const svg = svgEl("svg", { width: s, height: s, viewBox: "0 0 24 24", "aria-hidden": "true" }, [
      svgEl("rect", { width: 24, height: 24, rx: 6, fill: "#060606" }),
      svgEl("path", { d: note, fill: "#F2A93B" }),
    ]);
    const wrap = el("span", { class: "logo" });
    wrap.appendChild(svg);
    return wrap;
  }
  function logoInstagram(size) {
    const s = size || 16;
    const icon = Math.round(s * 0.68);
    const span = el("span", {
      class: "logo",
      style: {
        width: s + "px",
        height: s + "px",
        borderRadius: Math.max(4, Math.round(s * 0.28)) + "px",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #F2A93B 0%, #C4842A 100%)",
        flexShrink: "0",
      },
    });
    const svg = svgEl("svg", { width: icon, height: icon, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" }, [
      svgEl("rect", { x: 4, y: 4, width: 16, height: 16, rx: 5, stroke: "#060606", "stroke-width": 2 }),
      svgEl("circle", { cx: 12, cy: 12, r: 3.6, stroke: "#060606", "stroke-width": 2 }),
      svgEl("circle", { cx: 16.6, cy: 7.4, r: 1.15, fill: "#060606" }),
    ]);
    span.appendChild(svg);
    return span;
  }
  function platformLogo(platform, size) {
    if (platform === "youtube") return logoYouTube(size);
    if (platform === "tiktok") return logoTikTok(size);
    return logoInstagram(size);
  }

  function statusColor(status, light) {
    if (light) return "#060606";
    if (status === "publicado" || status === "agendado" || status === "rotina") return "#8A5A16";
    return "#060606";
  }
  function statusMark(status, size, light) {
    const s = size || 13;
    const color = statusColor(status, light);
    const svg = svgEl("svg", { width: s, height: s, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" });
    if (status === "publicado") {
      svg.appendChild(svgEl("circle", { cx: 8, cy: 8, r: 6.4, stroke: color, "stroke-width": 1.5 }));
      svg.appendChild(svgEl("path", { d: "M4.9 8.2l2.1 2.15 4.2-4.5", stroke: color, "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    } else if (status === "bloqueado" || status === "atencao") {
      svg.appendChild(svgEl("circle", { cx: 8, cy: 8, r: 6.4, stroke: color, "stroke-width": 1.5 }));
      svg.appendChild(svgEl("path", { d: "M3.6 12.4l8.8-8.8", stroke: color, "stroke-width": 1.6, "stroke-linecap": "round" }));
    } else if (status === "rotina") {
      svg.appendChild(svgEl("circle", { cx: 8, cy: 8, r: 6.4, stroke: color, "stroke-width": 1.5, "stroke-dasharray": "3 1.6" }));
      svg.appendChild(svgEl("path", { d: "M8 4.8v3.7l2.6 1.7", stroke: color, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    } else if (status === "falhou") {
      svg.appendChild(svgEl("circle", { cx: 8, cy: 8, r: 6.4, stroke: color, "stroke-width": 1.5 }));
      svg.appendChild(svgEl("path", { d: "M5.5 5.5l5 5M10.5 5.5l-5 5", stroke: color, "stroke-width": 1.6, "stroke-linecap": "round" }));
    } else if (status === "vazio") {
      svg.appendChild(svgEl("circle", { cx: 8, cy: 8, r: 6.4, stroke: color, "stroke-width": 1.5, "stroke-dasharray": "2.4 2.1" }));
    } else {
      svg.appendChild(svgEl("circle", { cx: 8, cy: 8, r: 6.4, stroke: color, "stroke-width": 1.5 }));
      svg.appendChild(svgEl("path", { d: "M8 4.8v3.7l2.6 1.7", stroke: color, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    }
    return svg;
  }
  function statusWord(status) {
    return ({
      publicado: "Saiu",
      agendado: "Agendado",
      rotina: "Previsto pela rotina",
      falhou: "Falhou",
      bloqueado: "Bloqueado (não enviado)",
      atencao: "Bloqueado (não enviado)",
      pendente: "Pendente",
      vazio: "Sem vídeo",
    })[status] || status;
  }
  function shortTitle(post) {
    const ig = post.platform === "instagram_teste" ? "TESTE · " : post.platform === "instagram_reel" ? "REEL · " : post.platform === "instagram_feed" ? "FEED · " : "";
    return ig + post.kind + " · " + post.title;
  }
  function sortPosts(a, b) {
    return a.time.localeCompare(b.time) || a.platform.localeCompare(b.platform);
  }

  function layoutDay(posts) {
    const items = posts.slice().sort(sortPosts).map((post) => {
      const start = timeToMin(post.time);
      return { post, start, end: start + SLOT_MIN };
    });
    const colEnd = [];
    const colOf = [];
    items.forEach((it) => {
      let c = 0;
      while (c < colEnd.length && colEnd[c] > it.start) c++;
      if (c === colEnd.length) colEnd.push(it.end);
      else colEnd[c] = it.end;
      colOf.push(c);
    });
    const n = items.length;
    const parent = items.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (items[i].start < items[j].end && items[j].start < items[i].end) union(i, j);
      }
    }
    const maxCol = new Map();
    for (let i = 0; i < n; i++) {
      const r = find(i);
      maxCol.set(r, Math.max(maxCol.get(r) || 0, colOf[i]));
    }
    return items.map((it, i) => ({
      post: it.post,
      col: colOf[i],
      cols: (maxCol.get(find(i)) || 0) + 1,
      top: ((it.start - HOUR_START * 60) / 60) * HOUR_H,
      height: (SLOT_MIN / 60) * HOUR_H - 2,
    }));
  }

  function visiblePosts() {
    const q = (state.query || "").trim().toLowerCase();
    return (state.data.posts || []).filter((p) => state.enabled[p.platform]).filter((p) => {
      if (!q) return true;
      const blob = [p.title, p.kind, p.note, p.date, p.time, p.platform, PLATFORM_LABEL[p.platform]].join(" ").toLowerCase();
      return blob.includes(q);
    }).slice().sort(sortPosts);
  }

  function chip(label, active, onClick) {
    return el("button", { type: "button", class: "chip" + (active ? " active" : ""), onClick, text: label });
  }
  function navBtn(label, onClick, aria) {
    return el("button", { type: "button", class: "nav-btn", "aria-label": aria || label, onClick, text: label });
  }

  function renderMiniMonth() {
    const days = monthGrid(state.cursor);
    const { m } = parts(state.cursor);
    const grid = el("div", { class: "mini-grid" }, DOW.map((d) => el("div", { class: "mini-dow", text: d })));
    days.forEach((date) => {
      const isToday = date === state.today;
      const isSel = date === state.cursor && !isToday;
      const inMonth = parts(date).m === m;
      grid.appendChild(el("button", {
        type: "button",
        class: "mini-day" + (isToday ? " today" : "") + (isSel ? " sel" : "") + (inMonth ? "" : " out"),
        title: fmtDay(date),
        text: String(parts(date).d),
        onClick: () => { state.cursor = date; render(); },
      }));
    });
    return el("div", { class: "card mini-month" }, [
      el("div", { class: "mini-head" }, [
        navBtn("‹", () => { state.cursor = addMonths(state.cursor, -1); render(); }, "Mês anterior"),
        el("div", { class: "mini-title", text: monthTitle(state.cursor) }),
        navBtn("›", () => { state.cursor = addMonths(state.cursor, 1); render(); }, "Próximo mês"),
      ]),
      grid,
    ]);
  }

  function renderPlatFilters() {
    const box = el("div", { class: "card plat-card" }, [el("div", { class: "card-kicker", text: "Plataformas" })]);
    PLATFORMS.forEach((p) => {
      const checked = state.enabled[p];
      const btn = el("button", {
        type: "button",
        class: "plat-check",
        "aria-pressed": checked ? "true" : "false",
        onClick: () => { state.enabled[p] = !state.enabled[p]; render(); },
      });
      const mark = el("span", { class: "check plat-" + p + (checked ? " on" : "") });
      if (checked) {
        const svg = svgEl("svg", { width: 10, height: 10, viewBox: "0 0 16 16", "aria-hidden": "true" }, [
          svgEl("path", { d: "M3.5 8.2l3 3.1 6-6.6", stroke: "#060606", "stroke-width": 2, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }),
        ]);
        mark.appendChild(svg);
      }
      btn.appendChild(mark);
      btn.appendChild(platformLogo(p, 16));
      btn.appendChild(el("span", { text: PLATFORM_LABEL[p] }));
      box.appendChild(btn);
    });
    return box;
  }

  function renderLegend() {
    const items = [
      ["publicado", "Saiu (está no ar)"],
      ["agendado", "Agendado (Zernio ou YouTube)"],
      ["rotina", "Previsto pela rotina (ainda sem agendamento)"],
      ["falhou", "Falhou (não foi ao ar)"],
      ["bloqueado", "Bloqueado (nem foi enviado)"],
      ["vazio", "Sem vídeo para o horário"],
    ];
    const box = el("div", { class: "card legend-card" }, [el("div", { class: "card-kicker", text: "Status" })]);
    items.forEach(([st, label]) => {
      const row = el("span", { class: "legend-item" });
      row.appendChild(statusMark(st, 13, false));
      row.appendChild(document.createTextNode(label));
      box.appendChild(row);
    });
    return box;
  }

  function openDay(date) {
    state.cursor = date;
    state.view = "dia";
    render();
  }

  function renderMonth(byDate) {
    const wrap = el("div", { class: "month" });
    const grid = el("div", { class: "month-grid" }, DOW.map((d) => el("div", { class: "month-dow", text: d })));
    monthGrid(state.cursor).forEach((date) => {
      const inMonth = parts(date).m === parts(state.cursor).m;
      const isToday = date === state.today;
      const posts = byDate[date] || [];
      const real = posts.filter(isRealPost);
      let yt = 0, tt = 0, ig = 0;
      real.forEach((p) => {
        if (p.platform === "youtube") yt += 1;
        else if (p.platform === "tiktok") tt += 1;
        else ig += 1;
      });
      const cell = el("div", {
        class: "day-cell" + (inMonth ? "" : " out") + (isToday ? " today" : ""),
        onClick: () => openDay(date),
      });
      const head = el("div", { class: "day-head" }, [
        el("span", { class: "day-num" + (isToday ? " today" : ""), text: String(parts(date).d) }),
      ]);
      if (real.length) {
        head.appendChild(el("span", { class: "day-total", title: "Saíram + agendados + previstos pela rotina (sem contar falhas, bloqueios e horários sem vídeo)", text: real.length + (real.length === 1 ? " post" : " posts") }));
      }
      cell.appendChild(head);
      if (posts.length) {
        const counts = el("div", { class: "plat-counts" });
        if (yt) { const s = el("span"); s.appendChild(logoYouTube(12)); s.appendChild(document.createTextNode(" " + yt)); counts.appendChild(s); }
        if (tt) { const s = el("span"); s.appendChild(logoTikTok(12)); s.appendChild(document.createTextNode(" " + tt)); counts.appendChild(s); }
        if (ig) { const s = el("span"); s.appendChild(logoInstagram(12)); s.appendChild(document.createTextNode(" " + ig)); counts.appendChild(s); }
        cell.appendChild(counts);
        const dots = el("div", { class: "dots" });
        posts.forEach((p) => {
          dots.appendChild(el("span", {
            class: "dot dot-" + p.status,
            title: PLATFORM_SHORT[p.platform] + " · " + statusWord(p.status) + " · " + p.time,
          }));
        });
        cell.appendChild(dots);
      }
      grid.appendChild(cell);
    });
    wrap.appendChild(grid);
    return wrap;
  }

  function renderEvent(ev, compact) {
    const { post, col, cols, top, height } = ev;
    const vazio = post.status === "vazio" || post.status === "rotina" || post.status === "bloqueado" || post.status === "atencao";
    const btn = el("button", {
      type: "button",
      class: "event " + post.platform + (compact ? " compact" : " wide") + (state.selected === post.id ? " selected" : "") + " ev-" + post.status + (vazio ? " vazio" : " solid"),
      title: PLATFORM_LABEL[post.platform] + " · " + statusWord(post.status) + " · " + post.time + " · " + post.title,
      style: {
        top: top + "px",
        left: "calc(" + ((col / cols) * 100) + "% + 1px)",
        width: "calc(" + ((1 / cols) * 100) + "% - 3px)",
        height: Math.max(height, 22) + "px",
      },
      onClick: (e) => { e.stopPropagation(); state.selected = post.id; render(); },
    });
    btn.appendChild(el("span", { class: "event-stripe " + post.platform }));
    const row = el("div", { class: "event-row" });
    row.appendChild(platformLogo(post.platform, compact ? 11 : 12));
    row.appendChild(statusMark(post.status, compact ? 10 : 11, !vazio));
    row.appendChild(el("span", { class: "event-time", text: post.time }));
    row.appendChild(el("span", { class: "event-title", text: shortTitle(post) }));
    btn.appendChild(row);
    return btn;
  }

  function renderTimeGrid(dates, byDate, canOpenDay) {
    const totalH = (HOUR_END - HOUR_START) * HOUR_H;
    const hours = Array.from({ length: HOUR_END - HOUR_START + 1 }, (_, i) => HOUR_START + i);
    const nowMin = timeToMin(state.now);
    const nowTop = ((nowMin - HOUR_START * 60) / 60) * HOUR_H;
    const showNow = nowMin >= HOUR_START * 60 && nowMin <= HOUR_END * 60;
    const compact = dates.length > 1;
    const cols = "56px repeat(" + dates.length + ", minmax(" + (compact ? 108 : 240) + "px, 1fr))";

    const wrap = el("div", { class: "time-grid" });
    const head = el("div", { class: "tg-head", style: { gridTemplateColumns: cols } }, [el("div", { class: "gmt", text: "GMT-3" })]);
    dates.forEach((date) => {
      const isToday = date === state.today;
      const btn = el("button", {
        type: "button",
        class: "day-head-btn" + (canOpenDay ? "" : " static"),
        onClick: canOpenDay ? () => openDay(date) : undefined,
      }, [
        el("div", { class: "dow-label" + (isToday ? " today" : ""), text: DOW[mon0(date)] }),
        el("div", { class: "date-badge" + (isToday ? " today" : ""), text: String(parts(date).d) }),
      ]);
      head.appendChild(btn);
    });
    wrap.appendChild(head);

    const bodyInner = el("div", {
      class: "tg-body",
      style: { gridTemplateColumns: cols, minWidth: compact ? (56 + dates.length * 108) + "px" : undefined },
    });
    const hourCol = el("div", { class: "hour-col", style: { height: (totalH + 8) + "px" } });
    hours.forEach((h) => {
      hourCol.appendChild(el("div", { class: "hour-lab", text: hourLabel(h), style: { top: ((h - HOUR_START) * HOUR_H - 7) + "px" } }));
    });
    if (showNow && dates.includes(state.today)) {
      hourCol.appendChild(el("div", { class: "now-lab", text: state.now, style: { top: (nowTop - 7) + "px" } }));
    }
    bodyInner.appendChild(hourCol);

    dates.forEach((date) => {
      const col = el("div", { class: "day-col", style: { height: (totalH + 8) + "px" } });
      hours.forEach((h) => {
        col.appendChild(el("div", { class: "hour-line", style: { top: ((h - HOUR_START) * HOUR_H) + "px" } }));
      });
      layoutDay(byDate[date] || []).forEach((ev) => col.appendChild(renderEvent(ev, compact)));
      if (date === state.today && showNow) {
        const line = el("div", { class: "now-line", style: { top: nowTop + "px" } });
        line.appendChild(el("span", { class: "now-dot" }));
        col.appendChild(line);
      }
      bodyInner.appendChild(col);
    });
    wrap.appendChild(el("div", { class: "tg-scroll" }, [bodyInner]));
    return wrap;
  }

  function renderDetail(post) {
    const close = el("button", { type: "button", class: "detail-close", text: "Fechar", onClick: () => { state.selected = null; render(); } });
    const aside = el("aside", { class: "detail" }, [
      el("div", { class: "detail-head" }, [el("div", { class: "detail-title", text: post.title }), close]),
    ]);
    const rows = el("div", { class: "detail-rows" });
    function row(label, child) {
      const box = el("div", {}, [el("div", { class: "detail-k", text: label })]);
      const v = el("div", { class: "detail-v" });
      if (typeof child === "string") v.textContent = child;
      else v.appendChild(child);
      box.appendChild(v);
      rows.appendChild(box);
    }
    const plat = el("span", { class: "plat-line" });
    plat.appendChild(platformLogo(post.platform, 18));
    plat.appendChild(document.createTextNode(PLATFORM_LABEL[post.platform]));
    row("Plataforma", plat);
    row("Horário (BRT)", fmtDay(post.date) + ", " + post.time);
    row("Status", el("span", { class: "pill pill-" + post.status, text: statusWord(post.status) }));
    row("Tipo", post.kind);
    if (post.link) {
      row("Link", el("a", { href: post.link, target: "_blank", rel: "noreferrer", text: "Abrir post" }));
    } else {
      row("Link", "Sem link no ar");
    }
    row("Observação", post.note || "—");
    aside.appendChild(rows);
    return aside;
  }


  /* ---------- Resumo por plataforma ---------- */
  const GROUPS = [
    { key: "instagram", label: "Instagram", logo: "instagram_teste", platforms: ["instagram_feed", "instagram_reel", "instagram_teste"] },
    { key: "tiktok", label: "TikTok", logo: "tiktok", platforms: ["tiktok"] },
    { key: "youtube", label: "YouTube", logo: "youtube", platforms: ["youtube"] },
  ];
  function isRealPost(p) {
    return p.status === "publicado" || p.status === "agendado" || p.status === "rotina";
  }
  function isPast(p) {
    return p.date < state.today || (p.date === state.today && p.time <= state.now);
  }
  function bucketOf(p) {
    if (p.status === "publicado") return "saiu";
    if (p.status === "agendado" || p.status === "rotina") return isPast(p) ? "conferir" : "previsto";
    if (p.status === "falhou") return "falhou";
    if (p.status === "bloqueado" || p.status === "atencao") return "bloqueado";
    return "semvideo";
  }
  function tally(list) {
    const t = { saiu: [], previsto: [], conferir: [], falhou: [], bloqueado: [], semvideo: [] };
    list.forEach((p) => t[bucketOf(p)].push(p));
    t.agendados = t.previsto.filter((p) => p.status === "agendado").length;
    t.rotina = t.previsto.filter((p) => p.status === "rotina").length;
    return t;
  }
  function igType(p) {
    if (p.platform === "instagram_feed") return "post no feed";
    if (p.platform === "instagram_reel") return "reel normal";
    if (p.platform === "instagram_teste") return "reel teste";
    return "";
  }
  function postLine(p, withDate) {
    const b = el("button", {
      type: "button",
      class: "sum-post",
      title: "Abrir detalhes",
      onClick: () => { state.selected = p.id; state.cursor = p.date; render(); },
    });
    b.appendChild(statusMark(p.status, 12, false));
    b.appendChild(el("span", { class: "sum-time", text: (withDate ? fmtDay(p.date).slice(0, 5) + " " : "") + p.time }));
    const extra = igType(p);
    b.appendChild(el("span", { class: "sum-title", text: p.kind + (extra ? " (" + extra + ")" : "") + " · " + p.title }));
    b.appendChild(el("span", { class: "sum-st st-" + bucketOf(p), text: bucketOf(p) === "conferir" ? "horário passou" : statusWord(p.status) }));
    return b;
  }
  function statBox(value, label, cls, listKey, list, withDate, sub) {
    const open = !!state.open[listKey];
    const box = el("button", {
      type: "button",
      class: "stat " + cls + (open ? " open" : "") + (value ? "" : " zero"),
      "aria-expanded": open ? "true" : "false",
      title: value ? "Clique para ver quais posts" : "",
      onClick: () => { if (!value) return; state.open[listKey] = !open; render(); },
    }, [
      el("span", { class: "stat-label", text: label }),
      el("span", { class: "stat-value", text: String(value) }),
      sub ? el("span", { class: "stat-sub", text: sub }) : null,
    ]);
    return { box, open: open && value > 0, list };
  }
  function platformCard(group, list, scope, withDate) {
    const t = tally(list);
    const card = el("div", { class: "sum-card sum-" + group.key });
    const head = el("div", { class: "sum-head" });
    head.appendChild(platformLogo(group.logo, 22));
    head.appendChild(el("span", { class: "sum-name", text: group.label }));
    card.appendChild(head);
    const k = scope + "-" + group.key;
    const prevSub = t.previsto.length
      ? [t.agendados ? t.agendados + (t.agendados === 1 ? " agendado" : " agendados") : "", t.rotina ? t.rotina + " pela rotina" : ""].filter(Boolean).join(" + ")
      : "";
    const stats = [
      statBox(t.saiu.length, t.saiu.length === 1 ? "Saiu" : "Saíram", "s-saiu", k + "-saiu", t.saiu, withDate),
      statBox(t.previsto.length, "Previstos", "s-prev", k + "-prev", t.previsto, withDate, prevSub),
    ];
    if (t.falhou.length) stats.push(statBox(t.falhou.length, "Falharam", "s-fail", k + "-fail", t.falhou, withDate));
    if (t.bloqueado.length) stats.push(statBox(t.bloqueado.length, "Bloqueados", "s-block", k + "-block", t.bloqueado, withDate, "não enviados"));
    if (t.conferir.length) stats.push(statBox(t.conferir.length, "Horário passou", "s-check", k + "-check", t.conferir, withDate, "aguardando atualização"));
    const row = el("div", { class: "stat-row" });
    stats.forEach((st) => row.appendChild(st.box));
    card.appendChild(row);
    stats.forEach((st) => {
      if (!st.open) return;
      const ul = el("div", { class: "sum-list" });
      st.list.forEach((p) => ul.appendChild(postLine(p, withDate)));
      card.appendChild(ul);
    });
    if (group.key === "youtube" && !t.saiu.length && !t.previsto.length) {
      card.appendChild(el("p", { class: "sum-note", text: "Nada agendado no YouTube para este período." }));
    }
    if (t.semvideo.length && scope === "hoje") {
      const times = t.semvideo.map((p) => p.time + " " + p.kind.toLowerCase()).join(", ");
      card.appendChild(el("p", { class: "sum-note", text: "Sem vídeo (não conta): " + times + "." }));
    }
    return card;
  }
  function renderSummary(posts, weekDays) {
    const wrap = el("section", { class: "summary", "aria-label": "Resumo por plataforma" });
    const groups = GROUPS.filter((g) => g.platforms.some((p) => state.enabled[p]));
    const block = (scope, title, sub, filterFn, withDate) => {
      const sec = el("div", { class: "sum-block" });
      const list = posts.filter(filterFn);
      const t = tally(list);
      sec.appendChild(el("div", { class: "sum-block-head" }, [
        el("h2", { class: "sum-block-title", text: title }),
        el("span", { class: "sum-block-sub", text: sub }),
        el("span", { class: "sum-total", text: "Total: " + t.saiu.length + (t.saiu.length === 1 ? " saiu" : " saíram") + " · " + t.previsto.length + " previstos" + (t.falhou.length ? " · " + t.falhou.length + " falhou" + (t.falhou.length > 1 ? "ram" : "") : "") }),
      ]));
      const grid = el("div", { class: "sum-grid" });
      groups.forEach((g) => grid.appendChild(platformCard(g, list.filter((p) => g.platforms.includes(p.platform)), scope, withDate)));
      sec.appendChild(grid);
      return sec;
    };
    wrap.appendChild(block("hoje", "Hoje", fmtLong(state.today) + " · até " + state.now + " (BRT)", (p) => p.date === state.today, false));
    const w0 = weekDays[0], w6 = weekDays[6];
    wrap.appendChild(block("semana-" + w0, "Semana", fmtDay(w0).slice(0, 5) + " a " + fmtDay(w6), (p) => p.date >= w0 && p.date <= w6, true));
    wrap.appendChild(el("p", { class: "sum-help", text: "Saíram = já estão no ar. Previstos = agendados (Zernio ou YouTube) + horários da rotina que ainda vão sair. Falharam = tentativa feita que não foi ao ar. Bloqueados = nem foram enviados. Clique num número para ver os posts." }));
    return wrap;
  }

  function currentTab() {
    return location.hash === "#meta" ? "meta" : "calendario";
  }

  function railIcon(kind) {
    if (kind === "meta") {
      return svgEl("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" }, [
        svgEl("circle", { cx: 12, cy: 12, r: 8, stroke: "currentColor", "stroke-width": 1.8 }),
        svgEl("circle", { cx: 12, cy: 12, r: 4, stroke: "currentColor", "stroke-width": 1.8 }),
        svgEl("circle", { cx: 12, cy: 12, r: 1.4, fill: "currentColor" }),
      ]);
    }
    return svgEl("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" }, [
      svgEl("rect", { x: 3.5, y: 5, width: 17, height: 15, rx: 3, stroke: "currentColor", "stroke-width": 1.8 }),
      svgEl("path", { d: "M3.5 9.5h17M8 3.5v3M16 3.5v3", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round" }),
    ]);
  }

  function railButton(id, label) {
    const active = currentTab() === id;
    const btn = el("button", {
      type: "button",
      class: "rail-btn" + (active ? " active" : ""),
      "aria-label": label,
      "data-tip": label,
      onClick: () => { location.hash = id; },
    }, [railIcon(id), el("span", { class: "rail-label", text: label })]);
    if (active) btn.setAttribute("aria-current", "page");
    return btn;
  }

  function renderRail(extraClass) {
    return el("nav", { class: "rail " + (extraClass || ""), "aria-label": "Seções" }, [
      railButton("calendario", "Calendário"),
      railButton("meta", "Meta"),
    ]);
  }

  function kpiCard(value, label, sub, extra) {
    return el("article", { class: "card kpi" + (extra ? " " + extra : "") }, [
      el("div", { class: "kpi-value", text: value }),
      el("div", { class: "kpi-label", text: label }),
      sub ? el("div", { class: "kpi-sub", text: sub }) : null,
    ]);
  }

  function gaugeCard(pct, label, sub) {
    const p = Math.max(0, Math.min(100, pct));
    const r = 46;
    const arc = Math.PI * r;
    const dash = (p / 100) * arc;
    const gid = "gauge-" + Math.random().toString(36).slice(2, 8);
    const svg = svgEl("svg", { class: "gauge", viewBox: "0 0 120 74", "aria-hidden": "true" });
    const defs = svgEl("defs");
    const grad = svgEl("linearGradient", { id: gid, x1: "0", x2: "1", y1: "1", y2: "0" });
    grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#8A5A16" }));
    grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#F2A93B" }));
    defs.appendChild(grad);
    svg.appendChild(defs);
    const d = "M14 62 A46 46 0 0 1 106 62";
    svg.appendChild(svgEl("path", { d, fill: "none", stroke: "rgba(6,6,6,0.14)", "stroke-width": 10, "stroke-linecap": "round" }));
    svg.appendChild(svgEl("path", { d, fill: "none", stroke: "url(#" + gid + ")", "stroke-width": 10, "stroke-linecap": "round", "stroke-dasharray": dash.toFixed(2) + " " + arc.toFixed(2) }));
    const card = el("article", { class: "card kpi gauge-card" }, [
      svg,
      el("div", { class: "gauge-pct", text: Math.round(p) + "%" }),
      el("div", { class: "kpi-label", text: label }),
      sub ? el("div", { class: "kpi-sub", text: sub }) : null,
    ]);
    return card;
  }

  function renderCalendarKpis(posts) {
    const todayList = posts.filter((p) => p.date === state.today);
    const t = tally(todayList);
    const monthKey = state.cursor.slice(0, 7);
    const monthReal = posts.filter((p) => p.date.slice(0, 7) === monthKey && isRealPost(p));
    const onAir = monthReal.filter((p) => p.status === "publicado").length;
    const pct = monthReal.length ? Math.round((100 * onAir) / monthReal.length) : 0;
    return el("section", { class: "bento", "aria-label": "Indicadores" }, [
      kpiCard(String(t.saiu.length), "Saíram hoje", "já estão no ar"),
      kpiCard(String(t.previsto.length), "Previstos hoje", "agendados e rotina"),
      gaugeCard(pct, "No ar neste mês", onAir + " de " + monthReal.length + " peças reais"),
      kpiCard(String(t.falhou.length + t.bloqueado.length + t.conferir.length), "Para conferir", "falhas, bloqueios e horário passado"),
    ]);
  }

  function isNarrow() {
    return window.matchMedia("(max-width: 800px), (max-height: 520px) and (max-width: 980px)").matches;
  }

  function renderAgenda(dates, byDate) {
    const wrap = el("div", { class: "agenda", "aria-label": "Agenda" });
    dates.forEach((date) => {
      const items = (byDate[date] || []).slice().sort(sortPosts);
      const empty = !items.length;
      const day = el("section", {
        class: "agenda-day" + (date === state.today ? " is-today" : "") + (empty ? " is-empty" : ""),
      });
      day.appendChild(el("h3", { class: "agenda-date", text: fmtLong(date) }));
      if (empty) {
        day.appendChild(el("p", { class: "agenda-empty", text: "Sem postagens" }));
      } else {
        items.forEach((post) => {
          const btn = el("button", {
            type: "button",
            class: "agenda-item" + (state.selected === post.id ? " selected" : ""),
            onClick: () => {
              state.selected = state.selected === post.id ? null : post.id;
              render();
            },
          });
          btn.appendChild(platformLogo(post.platform, 22));
          btn.appendChild(el("span", { class: "agenda-time", text: post.time }));
          btn.appendChild(el("span", { class: "agenda-title", text: shortTitle(post) }));
          btn.appendChild(el("span", { class: "agenda-st", text: statusWord(post.status) }));
          day.appendChild(btn);
        });
      }
      wrap.appendChild(day);
    });
    return wrap;
  }

  function renderCalendar() {
    const posts = visiblePosts();
    const selectedPost = posts.find((p) => p.id === state.selected) || null;
    const week0 = weekStart(state.cursor);
    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(week0, i));
    const headerLabel = state.view === "mes"
      ? monthTitle(state.cursor)
      : state.view === "semana"
        ? fmtDay(weekDays[0]).slice(0, 5) + " – " + fmtDay(weekDays[6])
        : fmtLong(state.cursor);
    const byDate = {};
    posts.forEach((p) => { (byDate[p.date] ||= []).push(p); });

    const page = el("div", { class: "cal-page" });
    const toolbar = el("div", { class: "cal-toolbar" });
    toolbar.appendChild(el("div", { class: "nav-group" }, [
      navBtn("‹", () => {
        if (state.view === "mes") state.cursor = addMonths(state.cursor, -1);
        else if (state.view === "semana") state.cursor = addDays(state.cursor, -7);
        else state.cursor = addDays(state.cursor, -1);
        render();
      }, "Anterior"),
      el("div", { class: "header-label", text: headerLabel }),
      navBtn("›", () => {
        if (state.view === "mes") state.cursor = addMonths(state.cursor, 1);
        else if (state.view === "semana") state.cursor = addDays(state.cursor, 7);
        else state.cursor = addDays(state.cursor, 1);
        render();
      }, "Próximo"),
    ]));
    toolbar.appendChild(chip("Hoje", state.cursor === state.today, () => { state.cursor = state.today; render(); }));
    toolbar.appendChild(el("div", { class: "view-toggle" }, [
      chip("Mês", state.view === "mes", () => { state.view = "mes"; render(); }),
      chip("Semana", state.view === "semana", () => { state.view = "semana"; render(); }),
      chip("Dia", state.view === "dia", () => { state.view = "dia"; render(); }),
    ]));
    page.appendChild(toolbar);
    page.appendChild(el("div", { class: "updated", text: "Atualizado em " + (state.data.updated || "") }));
    page.appendChild(renderCalendarKpis(posts));

    const layout = el("div", { class: "layout" });
    layout.appendChild(el("aside", { class: "sidebar" }, [
      renderMiniMonth(),
      renderPlatFilters(),
      renderLegend(),
    ]));
    const main = el("div", { class: "main" });
    const narrow = isNarrow();
    if (narrow && selectedPost) main.appendChild(renderDetail(selectedPost));
    main.appendChild(renderSummary(posts, weekDays));
    if (narrow) {
      const dates = state.view === "mes"
        ? monthGrid(state.cursor).filter((d) => d.slice(0, 7) === state.cursor.slice(0, 7))
        : state.view === "semana"
          ? weekDays
          : [state.cursor];
      main.appendChild(renderAgenda(dates, byDate));
    } else if (state.view === "mes") main.appendChild(renderMonth(byDate));
    else if (state.view === "semana") main.appendChild(renderTimeGrid(weekDays, byDate, true));
    else main.appendChild(renderTimeGrid([state.cursor], byDate, false));
    layout.appendChild(main);
    if (!narrow && selectedPost) layout.appendChild(renderDetail(selectedPost));
    page.appendChild(layout);
    return page;
  }

  function inclusiveDays(a, b) {
    if (!a || !b || b < a) return 0;
    const pa = parts(a);
    const pb = parts(b);
    const ms = Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d);
    return Math.round(ms / 86400000) + 1;
  }

  function monthsInRange(inicio, fim) {
    const out = [];
    let cur = monthStart(inicio);
    const end = monthStart(fim);
    while (cur <= end && out.length < 36) {
      out.push(cur);
      cur = monthStart(addMonths(cur, 1));
    }
    return out;
  }

  function daysOfMonth(iso) {
    const { y, m } = parts(iso);
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return Array.from({ length: last }, (_, i) => toIso(y, m, i + 1));
  }

  function dowShort(iso) {
    return ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][new Date(Date.UTC(parts(iso).y, parts(iso).m - 1, parts(iso).d)).getUTCDay()];
  }

  function monthPillLabel(iso) {
    const { m, y } = parts(iso);
    const names = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return names[m - 1] + "/" + String(y).slice(2);
  }

  function fmtCount(n) {
    const v = Number(n) || 0;
    return v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  }

  function signed(n) {
    const r = Math.round(n);
    return (r > 0 ? "+" : "") + r.toLocaleString("pt-BR");
  }

  function renderMeta() {
    const meta = state.data && state.data.meta;
    const titulo = (meta && meta.titulo) || "Desafio 1000 Reels";
    if (!meta || !meta.inicio || !meta.fim || !Number(meta.alvo)) {
      return el("section", { class: "card meta-empty" }, [
        el("h2", { text: "Desafio 1000 Reels" }),
        el("p", { text: "Ainda não há um bloco meta no data.json. Quando os números do desafio forem publicados, o progresso, o ritmo e a tabela diária aparecem aqui." }),
      ]);
    }
    const alvo = Number(meta.alvo);
    const inicio = meta.inicio;
    const fim = meta.fim;
    const today = state.today;
    const dias = Array.isArray(meta.dias) ? meta.dias : [];
    const inPeriod = (iso) => iso >= inicio && iso <= fim;
    const published = dias.reduce((sum, day) => {
      if (!day || !inPeriod(day.data) || day.data > today) return sum;
      return sum + (Number(day.reels) || 0) + (Number(day.carrosseis) || 0) + (Number(day.fotos) || 0) + (Number(day.teste) || 0);
    }, 0);
    const periodDays = inclusiveDays(inicio, fim) || 1;
    let elapsed = 0;
    let daysLeft = 0;
    if (today < inicio) {
      elapsed = 0;
      daysLeft = periodDays;
    } else if (today > fim) {
      elapsed = periodDays;
      daysLeft = 0;
    } else {
      elapsed = inclusiveDays(inicio, today);
      daysLeft = inclusiveDays(today, fim);
    }
    const expected = (alvo * elapsed) / periodDays;
    const ritmo = published - expected;
    const remaining = Math.max(0, alvo - published);
    const precisa = daysLeft > 0 ? remaining / daysLeft : null;
    const media = elapsed > 0 ? published / elapsed : 0;
    const paceLine = "≈ " + fmtCount(alvo / periodDays) + " por dia no período";
    let projecao = "Sem ritmo ainda";
    let projSub = "publique peças para estimar";
    if (published >= alvo) {
      projecao = "Meta atingida";
      projSub = fmtDay(today);
    } else if (today > fim) {
      projecao = "Prazo encerrado";
      projSub = remaining.toLocaleString("pt-BR") + " peças abaixo do alvo";
    } else if (media > 0) {
      const extra = Math.ceil(remaining / media);
      projecao = fmtDay(addDays(today, extra));
      projSub = "no ritmo atual";
    }
    const pct = alvo ? Math.min(100, (100 * published) / alvo) : 0;
    const byDate = {};
    dias.forEach((day) => { if (day && day.data) byDate[day.data] = day; });
    const months = monthsInRange(inicio, fim);
    if (!state.metaMonth || !months.includes(monthStart(state.metaMonth))) {
      const prefer = today >= inicio && today <= fim ? today : inicio;
      state.metaMonth = monthStart(prefer);
    }
    const monthDays = daysOfMonth(state.metaMonth);
    const q = (state.query || "").trim().toLowerCase();
    const shownDays = monthDays.filter((iso) => !q || iso.includes(q) || fmtDay(iso).toLowerCase().includes(q));

    const head = el("header", { class: "meta-head card" }, [
      el("h2", { class: "meta-title", text: titulo }),
      el("p", { class: "meta-period", text: fmtDay(inicio) + " → " + fmtDay(fim) + " · meta: " + alvo.toLocaleString("pt-BR") + " peças (reels + carrosséis + fotos + teste) · " + paceLine }),
      el("div", { class: "progress-row" }, [
        el("span", { class: "progress-count", text: published.toLocaleString("pt-BR") + " / " + alvo.toLocaleString("pt-BR") + " peças" }),
        el("span", { class: "progress-pct", text: Math.round(pct) + "%" }),
      ]),
      el("div", { class: "progress-track", "aria-hidden": "true" }, [
        el("div", { class: "progress-fill", style: { width: pct + "%" } }),
      ]),
    ]);

    const kpis = el("section", { class: "bento", "aria-label": "Indicadores do desafio" }, [
      kpiCard(published.toLocaleString("pt-BR"), "Postagens", "reels + carrosséis + fotos + teste"),
      gaugeCard(pct, "Do alvo", published.toLocaleString("pt-BR") + " de " + alvo.toLocaleString("pt-BR")),
      kpiCard(signed(ritmo), "Ritmo vs. meta", "esperado até hoje: " + Math.round(expected).toLocaleString("pt-BR"), ritmo >= 0 ? "kpi-up" : "kpi-down"),
      kpiCard(precisa == null ? "—" : fmtCount(precisa), "Precisa por dia", daysLeft ? daysLeft + " dias restantes (contando hoje)" : "sem dias restantes"),
      kpiCard(fmtCount(media), "Média por dia", elapsed ? elapsed + " dias desde o início" : "o período ainda não começou"),
      kpiCard(projecao, "Projeção de término", projSub),
    ]);

    const pills = el("div", { class: "month-pills", role: "tablist", "aria-label": "Meses" });
    months.forEach((iso) => {
      const on = iso === state.metaMonth;
      pills.appendChild(el("button", {
        type: "button",
        class: "month-pill" + (on ? " active" : ""),
        role: "tab",
        "aria-selected": on ? "true" : "false",
        text: monthPillLabel(iso),
        onClick: () => { state.metaMonth = iso; render(); },
      }));
    });

    const negocio = (state.data && state.data.negocio) || {};
    const bizByDate = {};
    (Array.isArray(negocio.dias) ? negocio.dias : []).forEach((day) => { if (day && day.data) bizByDate[day.data] = day; });
    const cell = (obj, key, kind) => {
      if (!obj || !Object.prototype.hasOwnProperty.call(obj, key) || obj[key] == null || obj[key] === "") return null;
      const n = Number(obj[key]);
      if (!Number.isFinite(n)) return null;
      return kind === "money" ? n : n;
    };
    const showInt = (n) => (n == null ? "—" : String(n));
    const totals = { reels: 0, carrosseis: 0, fotos: 0, teste: 0, leads: 0, vendas: 0, investimento: 0, valor: 0 };
    const seen = { reels: false, carrosseis: false, fotos: false, teste: false, leads: false, vendas: false, investimento: false, valor: false };
    const body = el("tbody");
    shownDays.forEach((iso) => {
      const day = byDate[iso];
      const biz = bizByDate[iso];
      const reels = day ? cell(day, "reels") : 0;
      const carrosseis = day ? cell(day, "carrosseis") : 0;
      const fotos = day ? cell(day, "fotos") : 0;
      const teste = day ? cell(day, "teste") : 0;
      const leads = cell(biz, "leads");
      const vendas = cell(biz, "vendas");
      const investimento = cell(biz, "investimento", "money");
      const valor = cell(biz, "valor", "money");
      [["reels", reels], ["carrosseis", carrosseis], ["fotos", fotos], ["teste", teste], ["leads", leads], ["vendas", vendas], ["investimento", investimento], ["valor", valor]].forEach(([k, v]) => {
        if (v != null) { totals[k] += v; seen[k] = true; }
      });
      const content = [reels, carrosseis, fotos, teste].reduce((s, v) => s + (v || 0), 0);
      const weekend = dowShort(iso) === "sáb" || dowShort(iso) === "dom";
      body.appendChild(el("tr", { class: (iso === today ? "is-today" : "") + (weekend ? " is-weekend" : "") + (content ? "" : " is-zero") }, [
        el("th", { scope: "row", text: fmtDay(iso).slice(0, 5) + " " + dowShort(iso) }),
        el("td", { text: showInt(reels) }),
        el("td", { text: showInt(carrosseis) }),
        el("td", { text: showInt(fotos) }),
        el("td", { text: showInt(teste) }),
        el("td", { class: "total", text: [reels, carrosseis, fotos, teste].some((v) => v == null) && day ? "—" : String([reels, carrosseis, fotos, teste].reduce((s, v) => s + (v || 0), 0)) }),
        el("td", { text: showInt(leads) }),
        el("td", { text: showInt(vendas) }),
        el("td", { class: "money", text: investimento == null ? "—" : fmtBRL(investimento) }),
        el("td", { class: "money", text: valor == null ? "—" : fmtBRL(valor) }),
      ]));
    });
    const grand = ["reels", "carrosseis", "fotos", "teste"].reduce((s, k) => s + totals[k], 0);
    const sumCell = (key, money) => {
      if (!seen[key]) return "—";
      return money ? fmtBRL(totals[key]) : String(totals[key]);
    };
    const foot = el("tfoot", {}, [
      el("tr", {}, [
        el("th", { scope: "row", text: "Total do mês" }),
        el("td", { text: sumCell("reels") }),
        el("td", { text: sumCell("carrosseis") }),
        el("td", { text: sumCell("fotos") }),
        el("td", { text: sumCell("teste") }),
        el("td", { class: "total", text: String(grand) }),
        el("td", { text: sumCell("leads") }),
        el("td", { text: sumCell("vendas") }),
        el("td", { class: "money", text: sumCell("investimento", true) }),
        el("td", { class: "money", text: sumCell("valor", true) }),
      ]),
    ]);
    const headers = ["Data", "Reels", "Carrosséis", "Fotos", "Reel teste", "Total", "Leads", "Vendas", "Investimento", "Valor"];
    const table = el("table", { class: "meta-table" }, [
      el("thead", {}, [el("tr", {}, headers.map((h) => el("th", { text: h })))]),
      body,
      foot,
    ]);
    const tableCard = el("section", { class: "card table-card" }, [
      el("h3", { class: "card-kicker", text: monthTitle(state.metaMonth) }),
      pills,
      el("p", { class: "table-hint", text: "Deslize para o lado para ver todas as colunas. A data fica fixa." }),
      el("div", { class: "table-scroll" }, [table]),
    ]);
    return el("div", { class: "meta-page" }, [head, kpis, renderNegocio(negocio), tableCard]);
  }

  function numField(obj, key) {
    if (!obj || !Object.prototype.hasOwnProperty.call(obj, key) || obj[key] == null || obj[key] === "") return null;
    const n = Number(obj[key]);
    return Number.isFinite(n) ? n : null;
  }

  function fmtBRL(n) {
    return Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function fmtPct(n) {
    return (n * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
  }

  function parseMoney(raw) {
    if (raw == null || String(raw).trim() === "") return null;
    let t = String(raw).replace(/[^\d,.-]/g, "");
    if (t.includes(",") && t.includes(".")) t = t.replace(/\./g, "").replace(",", ".");
    else if (t.includes(",")) t = t.replace(",", ".");
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }

  function fmtRoas(n) {
    return Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "x";
  }

  function renderNegocio(negocio) {
    const fat = numField(negocio, "faturamento");
    const vendas = numField(negocio, "vendas");
    const leads = numField(negocio, "leads");
    const invest = numField(negocio, "investimento");
    const ticket = fat != null && vendas > 0 ? fat / vendas : null;
    const taxaLV = leads > 0 && vendas != null ? vendas / leads : null;
    const cpl = invest != null && leads > 0 ? invest / leads : null;
    const roas = fat != null && invest > 0 ? fat / invest : null;
    const mes = negocio && negocio.mes ? negocio.mes : null;
    const mesLabel = mes && /^\d{4}-\d{2}$/.test(mes) ? monthTitle(mes + "-01") : "mês não informado";
    const want = parseMoney(state.goal);
    const vendasNeed = want != null && ticket ? want / ticket : null;
    const leadsNeed = vendasNeed != null && taxaLV > 0 ? vendasNeed / taxaLV : null;
    const investNeed = leadsNeed != null && cpl != null ? leadsNeed * cpl : null;
    let explain = "Informe um valor para ver quantas vendas, quantos leads e quanto de anúncio o ritmo deste mês pediria.";
    if (want != null && ticket == null) explain = "Falta faturamento ou vendas no mês para calcular o ticket.";
    else if (want != null && vendasNeed != null) {
      explain = "Para faturar " + fmtBRL(want) + " no mês, com as taxas de agora, seriam cerca de " +
        fmtCount(vendasNeed) + " vendas, " +
        (leadsNeed == null ? "—" : fmtCount(leadsNeed)) + " leads e " +
        (investNeed == null ? "—" : fmtBRL(investNeed)) + " em anúncios.";
    }
    const input = el("input", {
      class: "goal-input",
      type: "text",
      inputmode: "decimal",
      placeholder: "Ex.: 84000",
      value: state.goal || "",
      "aria-label": "Quanto você quer faturar por mês?",
      onInput: (e) => { state.goal = e.target.value; render(); },
    });
    return el("section", { class: "negocio", "aria-label": "Negócio" }, [
      el("h2", { class: "section-title", text: "Negócio" }),
      el("p", { class: "section-sub", text: "Números de " + mesLabel + ". Funil: investimento em anúncios → leads (cliques no WhatsApp da carta aberta) → vendas → faturamento. Campos ausentes ficam como —." }),
      el("div", { class: "card goal-card" }, [
        el("label", { class: "goal-label", text: "Quanto você quer faturar por mês?" }),
        input,
        el("p", { class: "goal-explain", text: explain }),
      ]),
      el("div", { class: "bento" }, [
        kpiCard(leads == null ? "—" : String(leads), "Leads no mês", "cliques no WhatsApp da carta aberta"),
        kpiCard(cpl == null ? "—" : fmtBRL(cpl), "Custo por lead", "investimento ÷ leads"),
        kpiCard(taxaLV == null ? "—" : fmtPct(taxaLV), "Taxa lead→venda", leads == null || vendas == null ? "faltam números" : leads + " leads · " + vendas + " vendas"),
        kpiCard(ticket == null ? "—" : fmtBRL(ticket), "Ticket médio", "faturamento ÷ vendas"),
        kpiCard(fat == null ? "—" : fmtBRL(fat), "Faturamento", mesLabel),
        kpiCard(vendas == null ? "—" : String(vendas), "Vendas", ticket == null ? "ticket —" : "ticket " + fmtBRL(ticket)),
        kpiCard(invest == null ? "—" : fmtBRL(invest), "Investimento", "anúncios no mês"),
        kpiCard(roas == null ? "—" : fmtRoas(roas), "ROAS", "faturamento ÷ investimento"),
      ]),
    ]);
  }

  function renderTopbar() {
    const tab = currentTab();
    const bar = el("header", { class: "topbar" });
    bar.appendChild(el("div", { class: "brand-block" }, [
      el("p", { class: "eyebrow", text: tab === "meta" ? "Desafio" : "Painel" }),
      el("h1", { text: tab === "meta" ? "Meta" : (state.data.title || "Calendário") }),
    ]));
    const search = el("label", { class: "search-pill" }, [
      el("span", { class: "search-icon", "aria-hidden": "true", text: "⌕" }),
    ]);
    const input = el("input", {
      class: "search-input",
      type: "search",
      placeholder: tab === "meta" ? "Buscar dia" : "Buscar postagem",
      value: state.query || "",
      "aria-label": tab === "meta" ? "Buscar dia na tabela" : "Buscar postagem",
      onInput: (e) => { state.query = e.target.value; render(); },
    });
    search.appendChild(input);
    bar.appendChild(search);
    bar.appendChild(el("div", { class: "avatar", title: "Chris", text: "CS" }));
    return bar;
  }

  function render() {
    const clock = nowInBRT();
    state.today = clock.date;
    state.now = clock.time;
    if (!state.cursor) state.cursor = state.today;
    const shell = el("div", { class: "shell" });
    shell.appendChild(renderRail("rail-side"));
    const workspace = el("div", { class: "workspace" });
    workspace.appendChild(renderTopbar());
    workspace.appendChild(currentTab() === "meta" ? renderMeta() : renderCalendar());
    shell.appendChild(workspace);
    shell.appendChild(renderRail("rail-mobile"));
    const root = document.getElementById("app");
    const prev = document.activeElement;
    const keepSearch = prev && prev.classList && prev.classList.contains("search-input");
    const keepGoal = prev && prev.classList && prev.classList.contains("goal-input");
    const caret = (keepSearch || keepGoal) ? prev.selectionStart : null;
    root.replaceChildren(shell);
    const next = keepGoal ? root.querySelector(".goal-input") : keepSearch ? root.querySelector(".search-input") : null;
    if (next) {
      next.focus();
      const pos = caret == null ? next.value.length : caret;
      try { next.setSelectionRange(pos, pos); } catch (e) { /* alguns tipos de campo não aceitam seleção */ }
    }
  }

  function boot() {
    const root = document.getElementById("app");
    if (!location.hash || (location.hash !== "#calendario" && location.hash !== "#meta")) {
      history.replaceState(null, "", location.pathname + location.search + "#calendario");
    }
    window.addEventListener("hashchange", render);
    const narrowMq = window.matchMedia("(max-width: 800px), (max-height: 520px) and (max-width: 980px)");
    if (narrowMq.addEventListener) narrowMq.addEventListener("change", () => { if (state.data) render(); });
    fetch("data.json", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then((data) => {
        state.data = data;
        const clock = nowInBRT();
        state.today = clock.date;
        state.now = clock.time;
        state.cursor = clock.date;
        const params = new URLSearchParams(location.search);
        if (["mes", "semana", "dia"].includes(params.get("view"))) state.view = params.get("view");
        if (/^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "")) state.cursor = params.get("date");
        document.title = data.title || document.title;
        render();
      })
      .catch((err) => {
        root.replaceChildren(el("p", { class: "error", text: "Não foi possível carregar o calendário. Abra o site por um servidor (não pelo arquivo local). " + err.message }));
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
