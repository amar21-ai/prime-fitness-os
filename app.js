/* ════════════════════════════════════════════════════════════════════════
   PRIME — Fitness OS · app shell, router, state, views
   ════════════════════════════════════════════════════════════════════════ */

(function () {

  const D = window.PRIME;
  const STORAGE_KEY = 'prime.azazy.state.v2';

  /* ──────────────────────────────────────── state */
  const state = {
    view: 'overview',
    todayDay: 1,                 // which day of the cycle are we on (1..7)
    selectedDay: 1,              // nutrition picker
    activeWorkout: 'push',       // training picker
    weightLog: [],               // [{week, date, weight, note}]
    exDone: {},                  // {workoutKey-exIdx: true}
    todos: {},                   // {todayKey-itemId: true}
    hydration: {},               // {day: cups} — each cup = 500 ml
    expandedMeals: new Set(),
    expandedEx: new Set(),
    sidebarOpen: false,
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      Object.assign(state, parsed);
      state.expandedMeals = new Set(parsed.expandedMeals || []);
      state.expandedEx = new Set(parsed.expandedEx || []);
    } catch {}
  }
  function save() {
    const snap = {
      todayDay: state.todayDay,
      selectedDay: state.selectedDay,
      activeWorkout: state.activeWorkout,
      weightLog: state.weightLog,
      exDone: state.exDone,
      todos: state.todos,
      hydration: state.hydration,
      expandedMeals: [...state.expandedMeals],
      expandedEx: [...state.expandedEx],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
  }

  /* ──────────────────────────────────────── macro ring helper */
  function macroRing(kind, value, unit, pct) {
    const r = 22;
    const c = 2 * Math.PI * r;
    const dashoffset = (c * (1 - Math.min(pct, 100) / 100)).toFixed(2);
    const labels = { protein: 'Protein', carbs: 'Carbs', fats: 'Fats' };
    return html`
      <div class="mring ${kind}">
        <div class="mring-svg-wrap">
          <svg class="mring-svg" viewBox="0 0 60 60">
            <circle class="track" cx="30" cy="30" r="${r}"/>
            <circle class="arc" cx="30" cy="30" r="${r}"
              stroke-dasharray="${c.toFixed(2)}"
              stroke-dashoffset="${dashoffset}"/>
          </svg>
          <div class="mring-val-overlay">${value}${unit}</div>
        </div>
        <div class="label">${labels[kind]}</div>
        <div class="pct">${pct}%</div>
      </div>`;
  }

  /* ──────────────────────────────────────── exercise image helper */
  const EXDB_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
  function exImage(folder, idx = 0) {
    return folder ? `${EXDB_BASE}${folder}/${idx}.jpg` : '';
  }

  /* ──────────────────────────────────────── exercise card renderer */
  function exerciseCard(ex, wk, i) {
    const key = `${wk}-${i}`;
    const done = !!state.exDone[key];
    const open = state.expandedEx.has(key);
    const setsReps = `${ex.sets}<span class="x">×</span>${esc(ex.reps)}`;
    const imgStart = exImage(ex.image, 0);
    const imgEnd   = exImage(ex.image, 1);
    return html`
      <div class="ex-card ${done ? 'done' : ''} ${open ? 'open' : ''}" data-ex="${key}">
        <div class="ex-row">
          <span class="ex-num">${String(i+1).padStart(2,'0')}</span>
          <div class="ex-meta">
            <div class="ex-name">${esc(ex.name)}</div>
            <div class="ex-sub-line">
              <span class="ex-group-tag">${esc(ex.group)}</span>
              <span class="ex-meta-text">${ex.primary ? 'Main lift' : 'Accessory'}<span class="sep">·</span>RIR ${esc(ex.rir)}</span>
            </div>
          </div>
          <div class="ex-prescribe">
            <div class="ex-prescribe-main">${setsReps}</div>
            <div class="ex-prescribe-sub"><span class="mat">timer</span>${esc(ex.rest)} rest</div>
          </div>
          <button class="ex-toggle ${open ? 'open' : ''}" data-toggle-ex="${key}" aria-label="Expand"><span class="mat sm">expand_more</span></button>
        </div>
        <div class="ex-expand">
          <div class="ex-stats-row">
            <div class="ex-stat-cell"><div class="lbl">Sets</div><div class="val">${ex.sets}</div></div>
            <div class="ex-stat-cell"><div class="lbl">Reps</div><div class="val">${esc(ex.reps)}</div></div>
            <div class="ex-stat-cell"><div class="lbl">Rest</div><div class="val">${esc(ex.rest)}</div></div>
            <div class="ex-stat-cell" title="Tempo — seconds per phase: lower · pause · lift · pause"><div class="lbl">Tempo</div><div class="val">${esc(ex.tempo)}</div></div>
            <div class="ex-stat-cell" title="RIR — Reps In Reserve. How many more reps you could do at the end of the set. Lower = harder. RIR 0 = full failure."><div class="lbl">RIR</div><div class="val">${esc(ex.rir)}</div></div>
          </div>
          <div class="ex-stats-help">
            <span><strong>RIR</strong> · reps in reserve — how many more reps you could still do at the end of the set <span class="dim">(lower = harder)</span></span>
            <span><strong>Tempo</strong> · seconds per phase — <span class="dim">lower · pause · lift · pause</span></span>
          </div>

          ${ex.image ? html`
            <div class="demo-card">
              <div class="demo-head">
                <span class="mat sm">image</span>
                <span class="demo-title">How to perform</span>
                <span class="demo-sub">start &nbsp;→&nbsp; end position</span>
              </div>
              <div class="demo-pair">
                <figure class="demo-frame">
                  <img src="${imgStart}" alt="${esc(ex.name)} — start" loading="lazy" onerror="this.parentElement.classList.add('failed')">
                  <figcaption>START</figcaption>
                </figure>
                <figure class="demo-frame">
                  <img src="${imgEnd}" alt="${esc(ex.name)} — end" loading="lazy" onerror="this.parentElement.classList.add('failed')">
                  <figcaption>END</figcaption>
                </figure>
              </div>
            </div>` : ''}

          <div class="ex-cues">
            <div class="ex-cue">
              <div class="lbl"><span class="mat sm">campaign</span> Coach cue</div>
              <div class="txt">${esc(ex.cue)}</div>
            </div>
            <div class="ex-cue form">
              <div class="lbl"><span class="mat sm">accessibility</span> Form</div>
              <div class="txt">${esc(ex.form)}</div>
            </div>
          </div>

          <div style="display:flex; gap:8px;">
            <button class="btn" data-toggle-done="${key}"><span class="mat sm">${done ? 'undo' : 'check'}</span> ${done ? 'Undo' : 'Mark done'}</button>
            <button class="btn ghost" data-toggle-ex="${key}"><span class="mat sm">close</span> Collapse</button>
          </div>
        </div>
      </div>`;
  }

  /* ──────────────────────────────────────── helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;' }[c]));
  }

  function html(strings, ...values) {
    let out = '';
    strings.forEach((s, i) => {
      out += s;
      if (i < values.length) {
        const v = values[i];
        if (Array.isArray(v)) out += v.join('');
        else if (v == null || v === false) out += '';
        else out += v;
      }
    });
    return out;
  }

  function toast(msg, ico = 'check_circle') {
    const t = $('#toast');
    t.innerHTML = `<span class="mat sm">${ico}</span> ${esc(msg)}`;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), 2200);
  }

  function trainTypeOf(day) {
    return D.cycle.find(c => c.day === day) || D.cycle[0];
  }

  function weightProgress() {
    const start = D.client.weight;
    const target = D.client.targetWeight;
    const latest = [...state.weightLog].filter(w => w.weight).pop();
    const current = latest ? +latest.weight : start;
    const total = target - start;
    const done = Math.max(0, current - start);
    const pct = Math.min(100, Math.max(0, (done / total) * 100));
    return { start, target, current, pct, done, total };
  }

  /* ──────────────────────────────────────── routing */
  function go(view, opts = {}) {
    if (!views[view]) return;
    state.view = view;
    if (opts.day) {
      state.selectedDay = opts.day;
      state.todayDay = opts.day;
    }
    if (opts.workout) state.activeWorkout = opts.workout;
    window.location.hash = view;
    render();
    document.querySelector('.main').scrollTo({ top: 0, behavior: 'smooth' });
    if (window.innerWidth < 880) $('#sidebar').classList.remove('open');
  }

  function handleRoute() {
    const hash = window.location.hash.slice(1) || 'overview';
    if (views[hash]) state.view = hash;
  }

  /* ──────────────────────────────────────── shared partials */
  function partials() {
    return {
      badge(tag) {
        const labels = {
          iron: 'IRON', d3: 'D3', milga: 'MILGA',
          create: 'CREATINE', omega: 'OMEGA-3',
          train: 'TRAIN', rest: 'REST',
        };
        return `<span class="badge ${tag}">${labels[tag] || tag.toUpperCase()}</span>`;
      },
      kpi({ tone='', icon, label, value, unit, sub, deltaIcon, deltaText, deltaDown, progress, spark }) {
        return html`
          <div class="kpi ${tone}">
            <div class="top">
              <div class="ic"><span class="mat sm">${icon}</span></div>
              ${deltaText ? `<span class="delta ${deltaDown ? 'dn' : ''}"><span class="mat">${deltaIcon || 'trending_up'}</span>${esc(deltaText)}</span>` : ''}
            </div>
            <div class="lbl">${esc(label)}</div>
            <div class="val">${value}${unit ? `<span class="unit">${esc(unit)}</span>` : ''}</div>
            ${sub ? `<div class="small">${sub}</div>` : ''}
            ${progress != null ? `<div class="progress-bar"><div class="fill" style="width:${progress}%"></div></div>` : ''}
            ${spark ? `<div class="spark">${spark}</div>` : ''}
          </div>`;
      },
    };
  }

  /* ──────────────────────────────────────── sparkline helper */
  function sparkSVG(values, color = 'var(--accent)') {
    const w = 100, h = 36, pad = 2;
    const min = Math.min(...values), max = Math.max(...values);
    const range = max - min || 1;
    const step = (w - pad * 2) / (values.length - 1);
    const pts = values.map((v, i) => {
      const x = pad + i * step;
      const y = h - pad - ((v - min) / range) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const d = 'M ' + pts.join(' L ');
    const area = `${d} L ${(pad + (values.length-1) * step).toFixed(1)},${h-pad} L ${pad},${h-pad} Z`;
    return html`
      <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:100%">
        <defs>
          <linearGradient id="sg-${Math.random().toString(36).slice(2,7)}" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.4"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${area}" fill="${color}" opacity="0.15"/>
        <path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
  }

  /* ════════════════════════════════════════ VIEWS ════════════════════════ */
  const views = {

    /* ──────────────────────────────────────── OVERVIEW v4 · compact dense */
    overview() {
      const today = trainTypeOf(state.todayDay);
      const prog = weightProgress();
      const exTotal = D.workouts[today.type] ? D.workouts[today.type].exercises.length : 0;
      const exDoneToday = Object.keys(state.exDone).filter(k => k.startsWith(`${today.type}-`) && state.exDone[k]).length;
      const checklist = todayChecklist();
      const checkedCount = checklist.filter(t => state.todos[`d${today.day}-${t.id}`]).length;
      const date = new Date();
      const dayLong = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][date.getDay()];
      const month = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][date.getMonth()];
      const dateStr = `${dayLong}  •  ${month} ${date.getDate()}, ${date.getFullYear()}  •  Week ${state.weightLog.length} / ${D.status.totalWeeks}  •  Day ${String(today.day).padStart(2,'0')} of cycle`;
      const greeting = (() => {
        const h = date.getHours();
        if (h < 5) return 'Stay focused';
        if (h < 12) return 'Good morning';
        if (h < 17) return 'Good afternoon';
        return 'Good evening';
      })();

      const totalKcal = D.targets.calories;
      const bmr = D.targets.bmr;
      const tdee = D.targets.tdee;
      const surplus = D.targets.surplus;
      const activity = tdee - bmr;

      // cycle metrics
      const daysDone = D.cycle.filter(c => {
        if (!['push','pull','legs','upper'].includes(c.type)) return false;
        const exs = D.workouts[c.type].exercises;
        return exs.some((_, i) => state.exDone[`${c.type}-${i}`]);
      }).length;
      const trainDays = D.cycle.filter(c => ['push','pull','legs','upper'].includes(c.type)).length;
      const restDays = D.cycle.filter(c => c.type === 'rest').length;
      const cyclePct = trainDays ? Math.round((daysDone / trainDays) * 100) : 0;

      // checklist verdict for insights
      const gainRate = weeklyGain();
      const hydraDaysHit = Object.values(state.hydration).filter(c => c >= 6).length;
      const hydraDaysShort = Object.values(state.hydration).filter(c => c > 0 && c < 6).length;

      const insights = [];
      if (gainRate != null && gainRate >= 0.25 && gainRate <= 0.40) {
        insights.push({ tone: 'ok', icon: 'check', ttl: 'On track', desc: "You're hitting your targets." });
      } else if (gainRate != null && gainRate < 0.25) {
        insights.push({ tone: 'warn', icon: 'trending_down', ttl: 'Below target', desc: `Average ${gainRate.toFixed(2)} kg/wk — add 200 kcal.` });
      } else if (gainRate != null) {
        insights.push({ tone: 'warn', icon: 'trending_up', ttl: 'Above target', desc: `Average ${gainRate.toFixed(2)} kg/wk — cut 200 kcal.` });
      } else {
        insights.push({ tone: 'info', icon: 'rocket_launch', ttl: 'Ready to begin', desc: 'Log your first weight to start tracking.' });
      }
      if (checkedCount >= checklist.length - 1) {
        insights.push({ tone: 'ok', icon: 'check', ttl: 'Daily compliance', desc: `${checkedCount} / ${checklist.length} items checked today.` });
      } else {
        insights.push({ tone: 'info', icon: 'fact_check', ttl: 'Daily checklist', desc: `${checkedCount} / ${checklist.length} items checked — finish today's list.` });
      }
      if (hydraDaysShort > 0) {
        insights.push({ tone: 'warn', icon: 'water_drop', ttl: 'Hydration', desc: `Below target on ${hydraDaysShort} day${hydraDaysShort > 1 ? 's' : ''} this week.` });
      } else if (hydraDaysHit) {
        insights.push({ tone: 'ok', icon: 'water_drop', ttl: 'Hydration', desc: `Hit 3 L on ${hydraDaysHit} day${hydraDaysHit > 1 ? 's' : ''}.` });
      } else {
        insights.push({ tone: 'info', icon: 'water_drop', ttl: 'Hydration', desc: 'No water logged yet. Aim for 3 L / day.' });
      }
      // projected goal date
      const planRate = (D.targets.weeklyGain.min + D.targets.weeklyGain.max) / 2;
      const effectiveRate = (gainRate && gainRate > 0) ? gainRate : planRate;
      const remainingKg = Math.max(0, D.client.targetWeight - prog.current);
      const estWeeks = effectiveRate > 0 ? Math.ceil(remainingKg / effectiveRate) : null;
      const projDate = new Date();
      if (estWeeks) projDate.setDate(projDate.getDate() + estWeeks * 7);
      const projStr = estWeeks
        ? `${month} ${projDate.getDate()}, ${projDate.getFullYear()}`
        : '—';
      insights.push({ tone: 'info', icon: 'flag', ttl: 'Projected goal date', desc: projStr });

      // top-checklist preview (5 items)
      const previewList = checklist.slice(0, 5);

      return html`
        <div class="cc fade-in">

          <!-- STATUS LINE -->
          <div class="cc-status">
            <div class="greet">
              <h1>${greeting}, ${esc(D.client.name)} <span style="font-family: 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif;">👋</span></h1>
              <div class="sub">${dateStr}</div>
            </div>
            <div class="cc-pill">
              <span class="dot"></span>
              <span class="label">ALL SYSTEMS READY</span>
            </div>
          </div>

          <!-- HERO ROW · Today's Mission + Goal Trajectory -->
          <div class="cc-hero-row">

            <!-- TODAY'S MISSION -->
            <div class="cc-card glow">
              <div class="mission-figure"><span class="mat">${today.icon}</span></div>
              <div class="cc-kicker">Today's mission</div>
              <div class="mission-head">
                <div>
                  <div class="mission-title">${esc(today.title)}</div>
                  <div class="mission-tags">
                    ${today.muscles.map(m => `<span class="tag-chip">${esc(m)}</span>`).join('')}
                  </div>
                </div>
              </div>

              <div class="stat-strip">
                <div class="cell">
                  <div class="lbl"><span class="mat sm" style="color:var(--accent); vertical-align:middle; margin-right:4px;">local_fire_department</span>FUEL</div>
                  <div class="val">${today.calories.toLocaleString()}<span class="u"> kcal</span></div>
                </div>
                <div class="cell">
                  <div class="lbl"><span class="mat sm" style="color:var(--accent); vertical-align:middle; margin-right:4px;">egg</span>PROTEIN</div>
                  <div class="val accent">${today.protein}<span class="u"> g</span></div>
                </div>
                <div class="cell">
                  <div class="lbl"><span class="mat sm" style="color:var(--accent); vertical-align:middle; margin-right:4px;">schedule</span>SESSION</div>
                  <div class="val">${(D.workouts[today.type] || {duration:'—'}).duration || '—'}<span class="u"> min</span></div>
                </div>
                <div class="cell">
                  <div class="lbl"><span class="mat sm" style="color:var(--accent); vertical-align:middle; margin-right:4px;">water_drop</span>WATER</div>
                  <div class="val">${D.targets.water}<span class="u"> L</span></div>
                </div>
              </div>

              <div class="cta-row">
                <button class="cta-primary" data-action="open-training">
                  <span class="mat sm">play_arrow</span> Start session
                </button>
                <button class="cta-ghost" data-action="open-today">
                  Full brief <span class="mat sm">arrow_forward</span>
                </button>
              </div>
            </div>

            <!-- GOAL TRAJECTORY (new layout) -->
            <div class="cc-card" style="display:flex; flex-direction:column;">
              <div class="traj-head">
                <div class="cc-kicker" style="margin-bottom:0;">Goal trajectory</div>
                <span class="traj-tag">LEAN BULK</span>
              </div>

              <div class="gt-row">
                <div class="gt-now">
                  <span class="v">${prog.current}<span class="u"> kg</span></span>
                  <span class="l">CURRENT</span>
                </div>
                <div class="gt-mid">
                  <div class="pct">${prog.pct.toFixed(0)}%</div>
                  <div class="l">OF GOAL</div>
                </div>
                <div class="gt-target">
                  <span class="v">${prog.target}<span class="u"> kg</span></span>
                  <span class="l">TARGET</span>
                </div>
              </div>

              <div class="gt-bar-row">
                <div class="gt-bar">
                  <div class="fill" style="width:${prog.pct}%"></div>
                  <div class="marker" style="left:${Math.max(prog.pct, 0.5)}%"></div>
                </div>
                <div class="gt-bar-labels">
                  <span>+${prog.done.toFixed(1)} kg</span>
                  <span>+${(prog.total - prog.done).toFixed(1)} kg to go</span>
                </div>
              </div>

              <div class="gt-foot">
                <div class="gt-foot-cell">
                  <div class="ic"><span class="mat">trending_up</span></div>
                  <div>
                    <div class="v">${D.targets.weeklyGain.min}–${D.targets.weeklyGain.max}<span class="u"> kg/wk</span></div>
                    <div class="l">TARGET RATE</div>
                  </div>
                </div>
                <div class="gt-foot-cell">
                  <div class="ic"><span class="mat">event</span></div>
                  <div>
                    <div class="v">~${D.client.estimatedWeeks}<span class="u"> weeks</span></div>
                    <div class="l">EST. TO TARGET</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- MIDDLE ROW: Today checklist + Weekly cycle + Insights -->
          <div class="cc-mid-row">

            <!-- TODAY CHECKLIST (compact, 5 items) -->
            <div class="tcl-card">
              <div class="tcl-head">
                <span class="title">Today checklist</span>
                <span class="count">${checkedCount} / ${checklist.length}</span>
              </div>
              <div class="tcl-list">
                ${previewList.map(t => {
                  const k = `d${today.day}-${t.id}`;
                  const done = !!state.todos[k];
                  const tone = t.badge && t.badge.cls === 'iron' ? '#FF6B5A'
                             : t.badge && t.badge.cls === 'milga' ? '#B388FF'
                             : t.badge && t.badge.cls === 'd3' ? '#F5B544'
                             : t.badge && t.badge.cls === 'create' ? '#CBFF4D'
                             : t.badge && t.badge.cls === 'omega' ? '#5FD08A'
                             : t.badge && t.badge.cls === 'train' ? '#CBFF4D'
                             : '#5BA8F5';
                  return html`
                    <div class="tcl-item ${done ? 'on' : ''}" data-todo="${k}">
                      <div class="tcl-check"></div>
                      <span class="tcl-lbl">${esc(t.label)}</span>
                      ${t.badge ? `<span class="tcl-tag" style="color:${tone}; border-color:${tone}40">${esc(t.badge.txt || '')}</span>` : ''}
                    </div>`;
                }).join('')}
              </div>
              <div class="tcl-foot" data-action="open-today">
                <span>View all tasks</span>
                <span class="mat sm">arrow_forward</span>
              </div>
            </div>

            <!-- WEEKLY CYCLE -->
            <div class="wc-card">
              <div class="wc-head">
                <span class="title">Weekly cycle</span>
                <span class="sub">2-ON · 1-OFF</span>
              </div>
              <div class="wc-days">
                ${D.cycle.map(c => html`
                  <div class="wc-day ${c.type} ${c.day === state.todayDay ? 'now' : ''}" data-go-day="${c.day}">
                    <div class="lbl">D${String(c.day).padStart(2,'0')}</div>
                    <div class="ic"><span class="mat">${c.icon}</span></div>
                    <div class="nm">${esc(c.name)}</div>
                  </div>`).join('')}
              </div>
              <div class="wc-metrics">
                <div class="wc-metric">
                  <div class="stat-body">
                    <div class="v">${daysDone}<span class="t"> / ${trainDays}</span></div>
                    <div class="l">DAYS DONE</div>
                  </div>
                </div>
                <div class="wc-metric">
                  <div class="stat-body">
                    <div class="v">${trainDays}</div>
                    <div class="l">TRAIN DAYS</div>
                  </div>
                </div>
                <div class="wc-metric">
                  <div class="stat-body">
                    <div class="v">${restDays}</div>
                    <div class="l">REST DAYS</div>
                  </div>
                </div>
                <div class="wc-metric">
                  <div class="stat-body">
                    <div class="v">${cyclePct}<span class="t">%</span></div>
                    <div class="l">CYCLE PROGRESS</div>
                  </div>
                  <div class="wc-mini-ring">
                    <svg viewBox="0 0 32 32">
                      <circle class="track" cx="16" cy="16" r="13"/>
                      <circle class="arc" cx="16" cy="16" r="13"
                        stroke-dasharray="${(2*Math.PI*13).toFixed(2)}"
                        stroke-dashoffset="${((2*Math.PI*13) * (1 - cyclePct/100)).toFixed(2)}"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <!-- INSIGHTS -->
            <div class="ins-card">
              <div class="ins-head">
                <span class="title">Insights</span>
              </div>
              <div class="ins-list">
                ${insights.map(i => html`
                  <div class="ins-row ${i.tone}">
                    <div class="ic"><span class="mat sm">${i.icon}</span></div>
                    <div class="body">
                      <div class="ttl">${esc(i.ttl)}</div>
                      <div class="desc">${esc(i.desc)}</div>
                    </div>
                  </div>`).join('')}
              </div>
              <div class="ins-foot" data-view="progress">
                <span>View full analytics</span>
                <span class="mat sm">arrow_forward</span>
              </div>
            </div>
          </div>

          <!-- BOTTOM ROW: Weight projection + Energy balance + System status -->
          <div class="cc-bot-row">

            <!-- WEIGHT PROJECTION (compact 24-week trajectory) -->
            <div class="wp-card">
              <div class="wp-head">
                <span class="title">Weight projection</span>
                <div class="legend">
                  <span class="item"><span class="dot current"></span>Current</span>
                  <span class="item"><span class="dot target"></span>Target</span>
                </div>
              </div>
              <div class="wp-sub">${D.status.totalWeeks}-week lean-bulk trajectory</div>
              ${projectionMiniSVG()}
            </div>

            <!-- ENERGY BALANCE -->
            <div class="eb-card">
              <div class="eb-head">
                <span class="title">Energy balance</span>
              </div>
              <div class="eb-sub">Daily target · +${surplus} kcal surplus</div>
              <div class="eb-total">
                <span class="v">${totalKcal.toLocaleString()}</span>
                <span class="u">KCAL/DAY</span>
              </div>
              <div class="eb-bar">
                <div class="seg bmr" style="flex:${bmr}"></div>
                <div class="seg act" style="flex:${activity}"></div>
                <div class="seg sur" style="flex:${surplus}"></div>
              </div>
              <div class="eb-rows">
                <div class="eb-row">
                  <span class="sw bmr"></span>
                  <span class="nm">BMR</span>
                  <span class="v">${bmr.toLocaleString()}</span>
                </div>
                <div class="eb-row">
                  <span class="sw act"></span>
                  <span class="nm">Activity (TDEE ${tdee.toLocaleString()})</span>
                  <span class="v">+${activity.toLocaleString()}</span>
                </div>
                <div class="eb-row surplus">
                  <span class="sw sur"></span>
                  <span class="nm">Lean-bulk surplus</span>
                  <span class="v">+${surplus}</span>
                </div>
              </div>
            </div>

            <!-- SYSTEM STATUS (compact list) -->
            <div class="ss-card">
              <div class="ss-head">
                <span class="title">System status</span>
              </div>
              <div class="ss-list">
                <div class="ss-row training">
                  <div class="ic"><span class="mat">fitness_center</span></div>
                  <span class="nm">Training</span>
                  <span class="stat">${exDoneToday} / ${exTotal || 0}</span>
                  <span class="badge-status ${exDoneToday === exTotal && exTotal ? 'good' : 'ready'}">${exDoneToday === exTotal && exTotal ? 'DONE' : 'READY'}</span>
                </div>
                <div class="ss-row nutrition">
                  <div class="ic"><span class="mat">restaurant</span></div>
                  <span class="nm">Nutrition</span>
                  <span class="stat">${checkedCount > 0 ? '1' : '0'} / 6</span>
                  <span class="badge-status ${checkedCount > 0 ? 'ontrack' : 'pending'}">${checkedCount > 0 ? 'ON TRACK' : 'PENDING'}</span>
                </div>
                <div class="ss-row supplements">
                  <div class="ic"><span class="mat">medication</span></div>
                  <span class="nm">Supplements</span>
                  <span class="stat">0 / ${todaySupps().length}</span>
                  <span class="badge-status pending">PENDING</span>
                </div>
                <div class="ss-row recovery">
                  <div class="ic"><span class="mat">monitor_weight</span></div>
                  <span class="nm">Recovery</span>
                  <span class="stat">${prog.current.toFixed(1)} kg</span>
                  <span class="badge-status good">GOOD</span>
                </div>
              </div>
            </div>
          </div>

          <!-- FOOTER BANNER -->
          <div class="cc-foot-banner">
            <div class="ic"><span class="mat sm">info</span></div>
            <div class="copy">
              <strong>Consistency is the multiplier.</strong> Trust the plan. Build by rep, by meal, by day.
            </div>
          </div>

        </div>
      `;
    },

    /* ──────────────────────────────────────── TODAY */
    today() {
      const today = trainTypeOf(state.todayDay);
      const meals = D.meals[today.day] || [];
      const workout = D.workouts[today.type];

      return html`
        <div class="briefing ${today.type} fade-in" style="margin-bottom:18px;">
          <div class="top">
            <div class="day-glyph"><span class="mat">${today.icon}</span></div>
            <div class="day-meta">
              <div class="k">TODAY · DAY ${String(today.day).padStart(2,'0')}</div>
              <h2>${esc(today.title)}</h2>
              <div class="tags">
                ${today.muscles.map(m => `<span class="muscle-chip"><span class="dot"></span>${esc(m)}</span>`).join('')}
                ${today.supps.map(s => `<span class="badge ${s}">${s.toUpperCase()}</span>`).join('')}
              </div>
            </div>
          </div>
          <div class="brief-stats">
            <div class="brief-stat"><div class="lbl">Calories</div><div class="val">${today.calories.toLocaleString()}<span class="unit">kcal</span></div></div>
            <div class="brief-stat"><div class="lbl">Protein</div><div class="val">${today.protein}<span class="unit">g</span></div></div>
            <div class="brief-stat"><div class="lbl">Meals</div><div class="val">${meals.length}</div></div>
            <div class="brief-stat"><div class="lbl">Training</div><div class="val">${workout ? workout.duration : '—'}<span class="unit">${workout ? 'min' : ''}</span></div></div>
          </div>
        </div>

        <div class="row-2 fade-in">
          <div class="card elevated">
            <div class="head">
              <span class="mat" style="color:var(--accent)">fitness_center</span>
              <h3>Today's workout</h3>
              ${workout ? `<span class="badge train" style="margin-left:auto;">${workout.exercises.length} exercises</span>` : ''}
            </div>
            ${ workout && workout.exercises.length ? html`
              <div class="today-ex-list">
                ${workout.exercises.slice(0,5).map((ex, i) => html`
                  <div class="today-ex-row">
                    <span class="today-ex-num">${String(i+1).padStart(2,'0')}</span>
                    <div>
                      <div class="today-ex-name">${esc(ex.name)}</div>
                      <div class="today-ex-group">${esc(ex.group)}</div>
                    </div>
                    <div class="today-ex-presc">
                      <div class="today-ex-presc-main">${ex.sets} × ${esc(ex.reps)}</div>
                      <div class="today-ex-presc-sub">${esc(ex.rest)} rest</div>
                    </div>
                  </div>`).join('')}
                ${workout.exercises.length > 5 ? `<div style="text-align:center; color:var(--text-3); font-size:12px; padding:8px; font-family:var(--f-mono); letter-spacing:0.12em;">+ ${workout.exercises.length - 5} MORE</div>` : ''}
              </div>
              <button class="btn" style="margin-top:14px;" data-action="open-training"><span class="mat sm">play_arrow</span> Start workout</button>`
              : `<div style="padding:14px; color:var(--text-3); font-size:13px;">Rest day — light walk, foam roll, mobility.</div>`
            }
          </div>

          <div class="card elevated">
            <div class="head">
              <span class="mat" style="color:var(--green)">restaurant</span>
              <h3>Today's meals</h3>
              <span class="badge" style="margin-left:auto;">${meals.length} meals</span>
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${meals.map(m => html`
                <div style="display:grid; grid-template-columns:30px 1fr auto; gap:10px; align-items:center; padding:8px 4px; border-bottom:1px solid var(--border-soft);">
                  <div style="width:24px; height:24px; border-radius:8px; background:var(--accent-soft); color:var(--accent); display:flex; align-items:center; justify-content:center; font-family:var(--f-mono); font-size:10px; font-weight:600;">${m.time.slice(0,2)}</div>
                  <div>
                    <div style="font-weight:600; color:var(--text-0); font-size:13.5px;">${esc(m.name)}</div>
                    <div style="font-family:var(--f-mono); font-size:11px; color:var(--text-3); margin-top:2px;">${m.foods.length} items · ${m.time}</div>
                  </div>
                  <div style="text-align:right;">
                    <div style="font-family:var(--f-display); font-weight:700; color:var(--text-0); font-size:15px;">${m.calories}</div>
                    <div style="font-family:var(--f-mono); font-size:10.5px; color:var(--green); font-weight:600;">${m.protein} g</div>
                  </div>
                </div>`).join('')}
            </div>
            <button class="btn ghost" style="margin-top:14px;" data-action="open-nutrition"><span class="mat sm">arrow_forward</span> See full menu</button>
          </div>
        </div>

        <div class="card elevated mt-18 fade-in">
          <div class="head">
            <span class="mat" style="color:var(--violet)">medication</span>
            <h3>Today's supplements</h3>
            <span class="badge" style="margin-left:auto;">${todaySupps().length} doses</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px,1fr)); gap:10px;">
            ${todaySupps().map(s => html`
              <div style="background:var(--bg-3); border-radius:12px; padding:14px; border-left: 3px solid var(--accent);">
                <div style="font-family:var(--f-mono); font-size:11px; color:var(--text-3); letter-spacing:0.16em; text-transform:uppercase;">${esc(s.time)}</div>
                <div style="font-weight:600; color:var(--text-0); font-size:14px; margin-top:4px;">${esc(s.name)}</div>
                <div style="font-family:var(--f-mono); font-size:12.5px; color:var(--accent); margin-top:4px; font-weight:600;">${esc(s.dose)}</div>
              </div>`).join('')}
          </div>
        </div>
      `;
    },

    /* ──────────────────────────────────────── TRAINING */
    training() {
      const wk = state.activeWorkout;
      const workout = D.workouts[wk];
      const exercises = workout.exercises;
      const types = ['push', 'pull', 'legs', 'upper'];
      const doneCount = exercises.filter((_, i) => state.exDone[`${wk}-${i}`]).length;
      const pct = exercises.length ? (doneCount / exercises.length) * 100 : 0;

      return html`
        <div class="view-header fade-in">
          <div class="vh-title">
            <h1>Training Plan</h1>
            <span class="vh-sub">${esc(D.client.name)} · ${esc(D.client.goal)} · ${types.length}-day split</span>
          </div>
          <div class="export-group">
            <button class="export-btn ghost" data-action="export-pdf-training-today" title="Export only the currently selected workout">
              <span class="mat sm">today</span> Today's PDF
            </button>
            <button class="export-btn" data-action="export-pdf-training-week" title="Export the full weekly training plan (all workouts + images)">
              <span class="mat sm">picture_as_pdf</span> Full plan PDF
            </button>
          </div>
        </div>

        <div class="train-tabs fade-in">
          ${types.map(t => html`
            <button class="train-tab ${t} ${t === wk ? 'active' : ''}" data-workout="${t}">
              <span class="dot"></span>${t.charAt(0).toUpperCase() + t.slice(1)}
            </button>`).join('')}
        </div>

        <div class="workout-hero fade-in">
          <div class="left">
            <div class="k">DAY · ${esc(wk.toUpperCase())} SESSION</div>
            <h2>${esc(wk.charAt(0).toUpperCase() + wk.slice(1))} Day</h2>
            <div class="muscles">
              ${workout.muscles.map(m => `<span class="muscle-chip"><span class="dot"></span>${esc(m)}</span>`).join('')}
            </div>
          </div>
          <div class="right">
            <div class="workout-progress-lbl">Progress</div>
            <div class="workout-progress">${doneCount}<span class="total"> / ${exercises.length}</span></div>
            <div class="progress-line"><div class="fill" style="width:${pct}%"></div></div>
            <div style="display:flex; gap:6px; margin-top:6px;">
              <span class="badge"><span class="mat sm">schedule</span> ${workout.duration} min</span>
              <span class="badge train"><span class="mat sm">bolt</span> ${exercises.length} ex</span>
            </div>
          </div>
        </div>

        <div class="exercise-list fade-in">
          ${exercises.map((ex, i) => exerciseCard(ex, wk, i)).join('')}
        </div>
      `;
    },

    /* ──────────────────────────────────────── NUTRITION v2 */
    nutrition() {
      const day = state.selectedDay;
      const dayMeta = trainTypeOf(day);
      const meals = D.meals[day] || [];

      // macro math for the day's plan
      const totKcal = dayMeta.calories;
      const tgtKcal = D.targets.calories;
      const tgtPct = Math.round((totKcal / tgtKcal) * 100);
      const protein = dayMeta.protein;
      const fats = D.targets.fats;
      const carbs = Math.round((totKcal - protein * 4 - fats * 9) / 4);
      const pPct = Math.round((protein * 4 / totKcal) * 100);
      const cPct = Math.round((carbs * 4 / totKcal) * 100);
      const fPct = Math.round((fats * 9 / totKcal) * 100);

      // hydration — 6 cups × 500 ml = 3 L
      const cups = state.hydration[day] || 0;
      const cupMax = 6;
      const liters = (cups * 0.5).toFixed(1);
      const hydraPct = Math.min(100, (cups / cupMax) * 100);

      // adherence — from today's checklist
      const checklist = todayChecklist();
      const checked = checklist.filter(t => state.todos[`d${day}-${t.id}`]).length;
      const adhPct = checklist.length ? Math.round((checked / checklist.length) * 100) : 0;
      const allMeals = meals.length;
      const mealsDone = 0; // placeholder until per-meal logging exists
      const suppsCount = todaySupps().length;
      const suppsDone = 0;

      return html`
        <div class="nut-layout fade-in">

          <!-- ─── LEFT: meals -->
          <div class="nut-main">
            <div class="nut-head">
              <h1>Today's Nutrition</h1>
              <span class="nut-day-pill">Day ${String(dayMeta.day).padStart(2,'0')} · ${esc(dayMeta.title)}</span>
              <div class="export-group nh-export">
                <button class="export-btn ghost" data-action="export-pdf-nutrition-today" title="Export only the selected day">
                  <span class="mat sm">today</span> Today's PDF
                </button>
                <button class="export-btn" data-action="export-pdf-nutrition-week" title="Export the full 7-day nutrition plan">
                  <span class="mat sm">picture_as_pdf</span> Full plan PDF
                </button>
              </div>
            </div>

            <!-- day tabs -->
            <div class="day-tabs">
              ${D.cycle.map(c => html`
                <div class="day-tab ${c.day === day ? 'active' : ''}" data-day-pick="${c.day}">
                  <div class="no">DAY ${String(c.day).padStart(2,'0')}</div>
                  <div class="nm">${esc(c.name)}</div>
                </div>`).join('')}
            </div>

            <!-- meal cards -->
            <div>
              ${meals.map((m, i) => {
                const key = `d${day}-m${i}`;
                const open = state.expandedMeals.has(key);
                const tagCls = m.tag ? tagClass(m.tag) : '';
                return html`
                  <div class="mc ${m.type} ${open ? 'open' : ''}" data-meal="${key}">
                    <div class="mc-row">
                      <div class="mc-time">
                        <div class="mc-time-ico"><span class="mat">${mealIcon(m.type)}</span></div>
                        <div class="mc-time-text">${esc(m.time)}</div>
                      </div>
                      <div class="mc-body">
                        <div class="mc-head-line">
                          <span class="mc-name">${esc(m.name)}</span>
                          ${m.tag ? `<span class="mc-tag ${tagCls}">${esc(m.tag)}</span>` : ''}
                        </div>
                        <div class="mc-foods">
                          ${m.foods.slice(0, 4).map(f => html`
                            <span class="fchip">
                              <span class="fchip-ico">${f.em}</span>
                              <span class="fchip-meta">
                                <span class="fchip-nm">${esc(f.nm)}</span>
                                <span class="fchip-qty">${esc(f.qty)}</span>
                              </span>
                            </span>`).join('')}
                          ${m.foods.length > 4 ? `<span class="fchip"><span class="fchip-ico" style="background:var(--accent-soft-2); color:var(--accent); font-family:var(--f-mono); font-weight:700; font-size:11px;">+${m.foods.length-4}</span></span>` : ''}
                        </div>
                      </div>
                      <div class="mc-stats">
                        <div class="mc-kcal">${m.calories}</div>
                        <div class="mc-kcal-unit">KCAL</div>
                        <div class="mc-protein">${m.protein}g P</div>
                      </div>
                      <button class="mc-toggle" data-meal-toggle="${key}" aria-label="Expand"><span class="mat sm">expand_more</span></button>
                    </div>
                    <div class="mc-expand">
                      ${m.foods.length > 4 ? html`
                        <div class="mc-foods">
                          ${m.foods.slice(4).map(f => html`
                            <span class="fchip">
                              <span class="fchip-ico">${f.em}</span>
                              <span class="fchip-meta">
                                <span class="fchip-nm">${esc(f.nm)}</span>
                                <span class="fchip-qty">${esc(f.qty)}</span>
                              </span>
                            </span>`).join('')}
                        </div>` : ''}
                      ${m.notes ? `<div class="mc-notes">${esc(m.notes)}</div>` : ''}
                    </div>
                  </div>`;
              }).join('')}
            </div>

            <!-- pro tip -->
            <div class="pro-tip">
              <div class="ic"><span class="mat">tips_and_updates</span></div>
              <div class="text">
                <div class="label">Pro Tip</div>
                <div class="copy">Focus on hitting your protein target and staying hydrated. Consistency &gt; Perfection.</div>
              </div>
            </div>
          </div>

          <!-- ─── RIGHT: analytics rail -->
          <div class="nut-rail">

            <!-- DAY TOTAL -->
            <div class="rail-card day-total">
              <div class="rc-head">
                <span class="rc-title">Day total</span>
                <span class="rc-info" title="Daily calorie & macro plan for this training day">ⓘ</span>
              </div>
              <div class="kcal-big">${totKcal.toLocaleString()}<span class="u">kcal</span></div>
              <div class="target-line">
                <span>Target: ${tgtKcal.toLocaleString()} kcal</span>
                <span class="pct">${tgtPct}%</span>
              </div>
              <div class="target-bar"><div class="fill" style="width:${Math.min(tgtPct, 100)}%"></div></div>

              <div class="macro-rings">
                ${macroRing('protein', protein, 'g', pPct)}
                ${macroRing('carbs', carbs, 'g', cPct)}
                ${macroRing('fats', fats, 'g', fPct)}
              </div>
            </div>

            <!-- HYDRATION -->
            <div class="rail-card">
              <div class="rc-head">
                <span class="rc-title">Hydration</span>
                <span class="rc-info" title="Target 3 L · click a cup to log 500 ml">ⓘ</span>
              </div>
              <div class="hydra-row">
                <div class="hydra-radial">
                  <svg viewBox="0 0 60 60">
                    <circle class="track" cx="30" cy="30" r="25"/>
                    <circle class="arc" cx="30" cy="30" r="25"
                      stroke-dasharray="${(2*Math.PI*25).toFixed(2)}"
                      stroke-dashoffset="${((2*Math.PI*25)*(1 - hydraPct/100)).toFixed(2)}"/>
                  </svg>
                  <div class="drop"><span class="mat">water_drop</span></div>
                </div>
                <div class="hydra-text">
                  <div class="big">${liters}L<span class="t"> / ${D.targets.water}L</span></div>
                  <div class="desc">+ 0.5 L on training days</div>
                </div>
              </div>
              <div class="cup-row">
                ${Array.from({length: cupMax}, (_, i) => html`
                  <div class="cup ${i < cups ? 'full' : ''}" data-cup="${day}-${i+1}" title="${(i+1)*500} ml">
                    <span class="mat sm">water_drop</span>
                  </div>`).join('')}
                <button class="cup-add" data-cup-add="${day}" title="Add 500 ml"><span class="mat">add</span></button>
              </div>
            </div>

            <!-- KEY NUTRIENTS -->
            <div class="rail-card">
              <div class="rc-head">
                <span class="rc-title">Key nutrients</span>
                <span class="rc-info" title="Estimated daily totals from this day's meal plan">ⓘ</span>
              </div>
              <div class="nutri-grid">
                <div class="nutri-item fiber">
                  <div class="top">
                    <span class="nm">Fiber</span>
                    <span class="t">${D.targets.fibre}g target</span>
                  </div>
                  <div class="v">28<span class="t" style="font-size:11px; color:var(--text-3); margin-left:2px;">g</span></div>
                  <div class="bar"><div class="fill" style="width:93%"></div></div>
                </div>
                <div class="nutri-item sodium">
                  <div class="top">
                    <span class="nm">Sodium</span>
                    <span class="t">&gt; ${D.targets.sodium}g</span>
                  </div>
                  <div class="v">3.2<span class="t" style="font-size:11px; color:var(--text-3); margin-left:2px;">g</span></div>
                  <div class="bar"><div class="fill" style="width:100%"></div></div>
                </div>
                <div class="nutri-item caffeine">
                  <div class="top">
                    <span class="nm">Caffeine</span>
                    <span class="t">&lt; ${D.targets.caffeine}mg</span>
                  </div>
                  <div class="v">120<span class="t" style="font-size:11px; color:var(--text-3); margin-left:2px;">mg</span></div>
                  <div class="bar"><div class="fill" style="width:30%"></div></div>
                </div>
                <div class="nutri-item sugar">
                  <div class="top">
                    <span class="nm">Sugar</span>
                    <span class="t">no target</span>
                  </div>
                  <div class="v">58<span class="t" style="font-size:11px; color:var(--text-3); margin-left:2px;">g</span></div>
                  <div class="bar"><div class="fill" style="width:55%"></div></div>
                </div>
              </div>
            </div>

            <!-- TODAY ADHERENCE -->
            <div class="rail-card">
              <div class="rc-head">
                <span class="rc-title">Today adherence</span>
                <span class="rc-info" title="Percentage of daily checklist items completed">ⓘ</span>
              </div>
              <div class="adherence">
                <div class="adherence-left">
                  <div class="adherence-trophy"><span class="mat sm">emoji_events</span></div>
                  <div class="adherence-pct">${adhPct}%</div>
                  <div class="adherence-msg">${adhPct >= 90 ? 'Great job!' : adhPct >= 50 ? 'On track' : 'Just starting'}</div>
                </div>
                <div class="adherence-right">
                  <div class="adh-line">
                    <span class="check ${mealsDone ? '' : 'off'}"><span class="mat">${mealsDone ? 'check' : 'remove'}</span></span>
                    <span>Meals ${mealsDone}/${allMeals}</span>
                  </div>
                  <div class="adh-line">
                    <span class="check ${suppsDone ? '' : 'off'}"><span class="mat">${suppsDone ? 'check' : 'remove'}</span></span>
                    <span>Supplements ${suppsDone}/${suppsCount}</span>
                  </div>
                  <div class="adh-line">
                    <span class="check ${cups >= cupMax ? '' : 'off'}"><span class="mat">${cups >= cupMax ? 'check' : 'remove'}</span></span>
                    <span>Hydration ${liters}/${D.targets.water}L</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      `;
    },

    /* ──────────────────────────────────────── SUPPLEMENTS v2 */
    supplements() {
      const day = state.selectedDay;
      const dayMeta = trainTypeOf(day);
      const isIronDay = dayMeta.supps.includes('iron');
      const isMilgaDay = dayMeta.supps.includes('milga');
      const isD3Day = dayMeta.supps.includes('d3');

      const t = id => !!state.todos[`d${day}-${id}`];
      const dailyIds = ['creatine', 'omega', 'cazn'];
      const dailyTaken = dailyIds.filter(t).length;
      const dailyTotal = dailyIds.length;
      const ironTaken = t('iron');
      const cups = state.hydration[day] || 0;
      const hydraDone = cups >= 6;
      const hydraLiters = (cups * 0.5).toFixed(1);

      return html`
        <div class="supp-layout fade-in">

          <!-- ─── LEFT: timeline -->
          <div class="supp-main">
            <div class="supp-head">
              <div>
                <h1>Supplement Timeline</h1>
                <div class="sub">Timing-safe stack &nbsp;·&nbsp; Research-backed &nbsp;·&nbsp; Built for results</div>
              </div>
              <button class="how-btn" data-action="how-it-works">
                <span class="play-ic"><span class="mat">play_arrow</span></span>
                How it works
              </button>
            </div>

            <!-- day tabs -->
            <div class="day-tabs">
              ${D.cycle.map(c => html`
                <div class="day-tab ${c.day === day ? 'active' : ''}" data-day-pick="${c.day}">
                  <div class="no">DAY ${String(c.day).padStart(2,'0')}</div>
                  <div class="nm">${esc(c.name)}</div>
                </div>`).join('')}
            </div>

            <!-- coffee timing callout -->
            <div class="coffee-tip">
              <div class="ic"><span class="mat">coffee</span></div>
              <div class="body">
                <div class="nm">Coffee &amp; tea window</div>
                <div class="meta">
                  ${isIronDay
                    ? html`<strong>Iron day — skip morning coffee.</strong> Defer to <b>after 14:00</b> (≥ 3 h after the 11:00 iron dose). Coffee tannins drop iron absorption by 50–90 %.`
                    : html`Drink coffee or tea around <b>09:30</b> — ~2 h after breakfast. Avoid pairing it with meals or the Ca-Mg-Zn dose (calcium + tannins block each other).`
                  }
                </div>
              </div>
            </div>

            <!-- vertical timeline -->
            <div class="supp-tl">

              ${isMilgaDay ? html`
              <!-- MORNING (Milga days only) -->
              <div class="supp-tl-row">
                <div class="supp-time-col">
                  <div class="supp-time-circle morning"><span class="mat">wb_sunny</span></div>
                  <div class="supp-time-label">
                    <div class="t">07:30</div>
                    <div class="p">MORNING</div>
                  </div>
                </div>
                <div class="supp-card-v2 morning">
                  <div class="head">
                    <span class="mat">wb_sunny</span>
                    <span class="title">Morning</span>
                    <span class="sep">·</span>
                    <span class="context">Breakfast</span>
                    <span class="badge-status milga">MILGA DAY</span>
                  </div>
                  <div class="supp-chips">
                    <div class="supp-chip-v2 milga">
                      <div class="ico"><span class="mat">medication</span></div>
                      <div class="meta">
                        <div class="nm">Milga Max</div>
                        <div class="dose">1 tab</div>
                      </div>
                    </div>
                  </div>
                  <div class="supp-info-note">
                    <strong>Milga:</strong> B-complex + Mg + CoQ10
                    <span class="schedule-tag">ALT DAYS · 4 WK ON / 2 WK OFF</span>
                  </div>
                </div>
              </div>` : ''}

              ${isIronDay ? html`
              <!-- MIDDAY (Iron days only) -->
              <div class="supp-tl-row">
                <div class="supp-time-col">
                  <div class="supp-time-circle midday"><span class="mat">light_mode</span></div>
                  <div class="supp-time-label">
                    <div class="t">11:00</div>
                    <div class="p">MIDDAY</div>
                  </div>
                </div>
                <div class="supp-card-v2 midday">
                  <div class="head">
                    <span class="mat">light_mode</span>
                    <span class="title">Midday</span>
                    <span class="sep">·</span>
                    <span class="context">Iron window</span>
                    <span class="badge-status iron">IRON DAY</span>
                  </div>
                  <div class="supp-chips">
                    <div class="supp-chip-v2 iron">
                      <div class="ico"><span class="mat">medication</span></div>
                      <div class="meta">
                        <div class="nm">Iron (ferrous sulfate)</div>
                        <div class="dose">65 mg</div>
                      </div>
                    </div>
                    <div class="supp-chip-v2 vitc">
                      <div class="ico"><span class="mat">nutrition</span></div>
                      <div class="meta">
                        <div class="nm">Vitamin C</div>
                        <div class="dose">500 mg</div>
                      </div>
                    </div>
                  </div>
                  <div class="supp-warn-inline">
                    <div class="copy">Take with a <strong>250 ml glass of fresh orange juice</strong>. NO dairy, coffee, tea, or calcium 2 h either side.</div>
                    <button class="more" data-action="supp-safety">Learn more</button>
                  </div>
                </div>
              </div>` : ''}

              <!-- PRE-WORKOUT -->
              <div class="supp-tl-row">
                <div class="supp-time-col">
                  <div class="supp-time-circle preworkout"><span class="mat">bolt</span></div>
                  <div class="supp-time-label">
                    <div class="t">16:30</div>
                    <div class="p">PRE-WORKOUT</div>
                  </div>
                </div>
                <div class="supp-card-v2 preworkout">
                  <div class="head">
                    <span class="mat">bolt</span>
                    <span class="title">Pre-workout</span>
                    <span class="badge-status daily">DAILY</span>
                  </div>
                  <div class="supp-chips">
                    <div class="supp-chip-v2 creatine">
                      <div class="ico"><span class="mat">fitness_center</span></div>
                      <div class="meta">
                        <div class="nm">Creatine Monohydrate</div>
                        <div class="dose">5 g</div>
                      </div>
                    </div>
                  </div>
                  <div class="supp-info-note">
                    Take 30–60 min before training. Mix in water, juice, or shake.
                  </div>
                </div>
              </div>

              <!-- EVENING -->
              <div class="supp-tl-row">
                <div class="supp-time-col">
                  <div class="supp-time-circle evening"><span class="mat">nightlight</span></div>
                  <div class="supp-time-label">
                    <div class="t">20:00</div>
                    <div class="p">EVENING</div>
                  </div>
                </div>
                <div class="supp-card-v2 evening">
                  <div class="head">
                    <span class="mat">nightlight</span>
                    <span class="title">Evening</span>
                    <span class="sep">·</span>
                    <span class="context">Dinner</span>
                    <span class="badge-status daily">DAILY</span>
                  </div>
                  <div class="supp-chips">
                    <div class="supp-chip-v2 cazn">
                      <div class="ico"><span class="mat">medication</span></div>
                      <div class="meta">
                        <div class="nm">Calcium-Magnesium-Zinc</div>
                        <div class="dose">2 caplets</div>
                      </div>
                    </div>
                    <div class="supp-chip-v2 omega">
                      <div class="ico"><span class="mat">water_drop</span></div>
                      <div class="meta">
                        <div class="nm">Omega-3 (fish oil)</div>
                        <div class="dose">1 softgel</div>
                      </div>
                    </div>
                    ${isD3Day ? html`
                    <div class="supp-chip-v2 d3">
                      <div class="ico"><span class="mat">wb_sunny</span></div>
                      <div class="meta">
                        <div class="nm">Vitamin D3 5000 IU</div>
                        <div class="dose">1 softgel</div>
                      </div>
                    </div>` : ''}
                  </div>
                  ${isD3Day
                    ? html`<div class="supp-schedule-pill">Vitamin D3 today — sublingual after a fatty meal. <span class="tag">D3 DAY</span></div>`
                    : html`<div class="supp-info-note" style="margin-top:6px;">Vitamin D3 5 000 IU — 2 × per week only (not today)</div>`
                  }
                </div>
              </div>

            </div>

            <!-- consistency banner -->
            <div class="consistency-banner">
              <div class="ic"><span class="mat">info</span></div>
              <div class="copy">
                <strong>Consistency &gt; Perfection.</strong> Supplements support your plan — nutrition and training build the results.
              </div>
            </div>
          </div>

          <!-- ─── RIGHT: rail -->
          <div class="supp-rail">

            <!-- Today's Overview -->
            <div class="rail-card">
              <div class="rc-head">
                <span class="rc-title">Today's Overview</span>
              </div>
              <div class="today-ov-row ${dailyTaken === dailyTotal ? 'taken' : ''}">
                <div class="today-ov-ic"><span class="mat sm">medication</span></div>
                <div class="body">
                  <div class="nm">Daily supplements</div>
                  <div class="meta">${dailyTaken} / ${dailyTotal} taken</div>
                </div>
                <div class="today-ov-check ${dailyTaken === dailyTotal ? 'on' : ''}">
                  <span class="mat">${dailyTaken === dailyTotal ? 'check' : 'schedule'}</span>
                </div>
              </div>
              <div class="today-ov-row iron">
                <div class="today-ov-ic"><span class="mat sm">water_drop</span></div>
                <div class="body">
                  <div class="nm">Iron window</div>
                  <div class="meta">${isIronDay ? (ironTaken ? 'Taken' : 'Scheduled · 11:00') : 'Not today'}</div>
                </div>
                <div class="today-ov-check ${ironTaken ? 'on' : ''}">
                  <span class="mat">${ironTaken ? 'check' : (isIronDay ? 'schedule' : 'remove')}</span>
                </div>
              </div>
              <div class="today-ov-row hydra">
                <div class="today-ov-ic"><span class="mat sm">water_full</span></div>
                <div class="body">
                  <div class="nm">Hydration target</div>
                  <div class="meta">${hydraLiters} / ${D.targets.water}.0 L</div>
                </div>
                <div class="today-ov-check ${hydraDone ? 'on' : ''}">
                  <span class="mat">${hydraDone ? 'check' : 'schedule'}</span>
                </div>
              </div>
            </div>

            <!-- Key Supplements -->
            <div class="rail-card">
              <div class="rc-head">
                <span class="rc-title">Key Supplements</span>
              </div>
              <div>
                <div class="key-supp-row">
                  <div class="key-supp-ic creatine"><span class="mat">bolt</span></div>
                  <div>
                    <div class="nm">Creatine Monohydrate</div>
                    <div class="meta">5 g daily · Performance &amp; strength</div>
                  </div>
                </div>
                <div class="key-supp-row">
                  <div class="key-supp-ic omega"><span class="mat">water_drop</span></div>
                  <div>
                    <div class="nm">Omega-3 (Fish Oil)</div>
                    <div class="meta">1 softgel daily · Heart &amp; joints</div>
                  </div>
                </div>
                <div class="key-supp-row">
                  <div class="key-supp-ic iron"><span class="mat">medication</span></div>
                  <div>
                    <div class="nm">Iron (Ferrous Sulfate)</div>
                    <div class="meta">65 mg · Iron days only</div>
                  </div>
                </div>
                <div class="key-supp-row">
                  <div class="key-supp-ic d3"><span class="mat">wb_sunny</span></div>
                  <div>
                    <div class="nm">Vitamin D3 5000 IU</div>
                    <div class="meta">2 × per week (D3 days)</div>
                  </div>
                </div>
                <div class="key-supp-row">
                  <div class="key-supp-ic milga"><span class="mat">medication</span></div>
                  <div>
                    <div class="nm">Milga Max</div>
                    <div class="meta">1 tab · Alt days · 4 wk on / 2 wk off</div>
                  </div>
                </div>
                <div class="key-supp-row">
                  <div class="key-supp-ic cazn"><span class="mat">medication</span></div>
                  <div>
                    <div class="nm">Ca-Mg-Zn</div>
                    <div class="meta">2 caplets daily with dinner · Recovery</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Avoid with Iron -->
            <div class="avoid-iron">
              <div class="rc-head">
                <span class="mat sm">warning</span>
                <span class="rc-title">Avoid with Iron</span>
              </div>
              <div class="tiles">
                <div class="avoid-tile">
                  <span class="em">☕</span>
                  <div class="nm">Coffee</div>
                </div>
                <div class="avoid-tile">
                  <span class="em">🍵</span>
                  <div class="nm">Tea</div>
                </div>
                <div class="avoid-tile">
                  <span class="em">🥛</span>
                  <div class="nm">Dairy</div>
                </div>
                <div class="avoid-tile">
                  <span class="em">💊</span>
                  <div class="nm">Calcium</div>
                </div>
              </div>
              <div class="footnote">
                Take iron with vitamin C source and away from the above.
              </div>
            </div>

          </div>
        </div>
      `;
    },

    /* ──────────────────────────────────────── PROGRESS v2 */
    progress() {
      const log = state.weightLog;
      const sorted = [...log].sort((a, b) => a.week - b.week);
      const start = D.client.weight;
      const target = D.client.targetWeight;
      const totalKg = target - start;
      const latest = sorted.filter(e => e.weight).slice(-1)[0];
      const current = latest ? +latest.weight : start;
      const prev = sorted.filter(e => e.weight).slice(-2)[0];
      const lastDelta = prev && latest ? (+latest.weight - +prev.weight) : null;

      // gain rate over logged weeks
      let gainRate = null;
      const withW = sorted.filter(e => e.weight);
      if (withW.length >= 2) {
        const first = withW[0], last = withW[withW.length - 1];
        const span = last.week - first.week;
        if (span > 0) gainRate = ((+last.weight - +first.weight) / span);
      }

      // estimated completion (use real rate if available, else plan target rate)
      const planRate = (D.targets.weeklyGain.min + D.targets.weeklyGain.max) / 2;
      const effectiveRate = (gainRate && gainRate > 0) ? gainRate : planRate;
      const remainingKg = Math.max(0, target - current);
      const estWeeks = effectiveRate > 0 ? Math.ceil(remainingKg / effectiveRate) : null;
      const estDate = new Date();
      estDate.setDate(estDate.getDate() + (estWeeks || 0) * 7);
      const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const estStr = estWeeks != null ? `${MON[estDate.getMonth()]} ${estDate.getDate()}, ${estDate.getFullYear()}` : '—';

      const doneKg = Math.max(0, current - start);
      const pct = totalKg > 0 ? Math.min(100, (doneKg / totalKg) * 100) : 0;

      // status interpretation
      const status = (() => {
        if (!withW.length)        return { tone: 'neu',  kicker: 'Ready to begin', msg: 'Log your first weigh-in to start tracking.', praise: null };
        if (gainRate == null)     return { tone: 'neu',  kicker: 'Building data', msg: 'Log a second week to compute your gain rate.', praise: null };
        if (gainRate < 0.10)      return { tone: 'slow', kicker: 'Below target rate', msg: 'Add 200 kcal — see the adjustment guide below.', praise: null };
        if (gainRate <= 0.40)     return { tone: 'ok',   kicker: "You're on track!", msg: "Keep going — you're building consistency and results.", praise: "You're in the optimal gain range." };
        if (gainRate <= 0.50)     return { tone: 'ok',   kicker: 'Slightly above target', msg: 'Acceptable for a beginner. Hold for another week.', praise: null };
        return                             { tone: 'warn', kicker: 'Gaining too fast', msg: 'Remove 200 kcal — see the adjustment guide below.', praise: null };
      })();

      // KPI delta strings
      const currentDelta = lastDelta != null
        ? `${lastDelta > 0 ? '↑' : '↓'} ${Math.abs(lastDelta).toFixed(1)} kg vs last week`
        : 'no comparison yet';
      const gainRateText = gainRate != null ? gainRate.toFixed(2) : '—';
      const gainRateMeta = gainRate == null ? 'log 2 weeks' :
        gainRate < 0.10 ? 'Below target' :
        gainRate <= 0.40 ? 'On track' :
        gainRate <= 0.50 ? 'Slightly above' : 'Too fast';
      const gainRateClass = gainRate == null ? '' :
        gainRate >= 0.10 && gainRate <= 0.40 ? 'accent' :
        gainRate < 0.10 ? 'neg' : 'pos';

      // build 8-week grid with derived data
      const startDate = new Date(D.client.startDate);
      const totalWeeks = D.status.totalWeeks;
      const weeks = Array.from({length: 8}, (_, i) => {
        const wkNum = i + 1;
        const d = new Date(startDate);
        d.setDate(d.getDate() + (wkNum - 1) * 7);
        const dateStr = `${MON[d.getMonth()]} ${d.getDate()}`;
        const entry = log.find(e => e.week === wkNum);
        const prevEntry = log.find(e => e.week === wkNum - 1);
        const delta = (entry && prevEntry && entry.weight && prevEntry.weight)
          ? (+entry.weight - +prevEntry.weight) : null;
        return { wkNum, dateStr, entry, delta };
      });
      const nextWeek = (withW.length || 0) + 1;

      // Insights
      const checkPct = todoCompliance();
      const totalCups = Object.values(state.hydration).reduce((s, c) => s + c, 0);
      const hydraDaysHit = Object.values(state.hydration).filter(c => c >= 6).length;

      const insights = [];
      if (withW.length) {
        if (gainRate != null && gainRate >= 0.25 && gainRate <= 0.40) {
          insights.push({ tone: 'ok',   icon: 'verified',     ttl: 'On track',          desc: 'Your weekly gain rate is perfect.' });
        } else if (gainRate != null && gainRate < 0.25) {
          insights.push({ tone: 'warn', icon: 'trending_down',ttl: 'Below target',      desc: `Average ${gainRate.toFixed(2)} kg/wk vs 0.25–0.4 target.` });
        } else if (gainRate != null) {
          insights.push({ tone: 'warn', icon: 'trending_up',  ttl: 'Above target',      desc: `Average ${gainRate.toFixed(2)} kg/wk — consider reducing intake.` });
        }
      } else {
        insights.push({ tone: 'info', icon: 'info', ttl: 'Ready to begin', desc: 'Log your first weight to populate insights.' });
      }
      insights.push({ tone: 'info', icon: 'water_drop', ttl: 'Hydration', desc: hydraDaysHit ? `Hit 3 L on ${hydraDaysHit} day${hydraDaysHit>1?'s':''}.` : 'No water logged yet this week.' });
      insights.push({ tone: 'good', icon: 'fact_check', ttl: 'Daily checklist', desc: checkPct ? `${checkPct}% complete today.` : 'Tick today\'s items on Overview.' });
      insights.push({ tone: 'info', icon: 'flag',       ttl: 'Projected goal date', desc: estStr });

      return html`
        <div class="prog-layout fade-in">

          <!-- HEAD -->
          <div class="prog-head">
            <div>
              <h1>Your Progress</h1>
              <div class="sub">Track your journey. Stay consistent. Get results.</div>
            </div>
            <div class="actions">
              <span class="prog-pill"><span class="mat">date_range</span> 8 Weeks</span>
              <button class="prog-pill" data-action="export-progress"><span class="mat">file_download</span> Export</button>
            </div>
          </div>

          <!-- KPI ROW -->
          <div class="prog-kpi-row">
            <div class="prog-kpi">
              <div class="ic"><span class="mat">monitor_weight</span></div>
              <div class="body">
                <div class="lbl">Current weight</div>
                <div class="val">${current.toFixed(1)}<span class="u">kg</span></div>
                <div class="meta ${lastDelta == null ? '' : (lastDelta < 0 ? 'neg' : 'pos')}">${esc(currentDelta)}</div>
              </div>
            </div>
            <div class="prog-kpi">
              <div class="ic"><span class="mat">target</span></div>
              <div class="body">
                <div class="lbl">Target weight</div>
                <div class="val">${target.toFixed(1)}<span class="u">kg</span></div>
                <div class="meta">Goal weight</div>
              </div>
            </div>
            <div class="prog-kpi">
              <div class="ic"><span class="mat">trending_up</span></div>
              <div class="body">
                <div class="lbl">Weekly gain rate</div>
                <div class="val">${gainRateText}${gainRate != null ? '<span class="u">kg / wk</span>' : ''}</div>
                <div class="meta ${gainRateClass}">${esc(gainRateMeta)}</div>
              </div>
            </div>
            <div class="prog-kpi">
              <div class="ic"><span class="mat">event</span></div>
              <div class="body">
                <div class="lbl">Est. completion</div>
                <div class="val">${estWeeks != null ? estWeeks : '—'}${estWeeks != null ? '<span class="u">weeks</span>' : ''}</div>
                <div class="meta">${esc(estStr)}</div>
              </div>
            </div>
          </div>

          <!-- MAIN ROW: chart + goal radial -->
          <div class="prog-main-row">

            <div class="prog-chart">
              <div class="head">
                <h3>Weight Trend</h3>
                <span class="unit-picker">kg <span class="mat sm">expand_more</span></span>
              </div>
              <div class="legend">
                <span class="item"><span class="swatch"></span> Actual</span>
                <span class="item"><span class="swatch trend"></span> Trend</span>
                <span class="item"><span class="swatch goal"></span> Goal</span>
              </div>
              ${progressChartSVG()}
            </div>

            <div class="prog-goal-card">
              <h3>Goal Progress</h3>
              <div class="top-row">
                <div class="prog-radial">
                  <svg viewBox="0 0 120 120">
                    <defs>
                      <linearGradient id="progGoalGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#CBFF4D"/>
                        <stop offset="100%" stop-color="#A9E22E"/>
                      </linearGradient>
                    </defs>
                    <circle class="track" cx="60" cy="60" r="50"/>
                    <circle class="arc" cx="60" cy="60" r="50"
                      stroke-dasharray="${(2*Math.PI*50).toFixed(2)}"
                      stroke-dashoffset="${((2*Math.PI*50) * (1 - pct/100)).toFixed(2)}"/>
                  </svg>
                  <div class="inner">
                    <div class="pct">${pct.toFixed(0)}<span class="sm">%</span></div>
                    <div class="pct-lbl">of goal</div>
                  </div>
                </div>
                <div class="copy">
                  <div class="status-line ${status.tone === 'ok' ? '' : status.tone}">${esc(status.kicker)}</div>
                  <div class="msg">${esc(status.msg)}</div>
                </div>
              </div>

              <div class="prog-goal-stats">
                <div class="prog-goal-stat"><span class="l">Weight progress</span><span class="v">${doneKg.toFixed(1)} kg</span></div>
                <div class="prog-goal-stat"><span class="l">Remaining</span><span class="v">${remainingKg.toFixed(1)} kg</span></div>
                <div class="prog-goal-stat"><span class="l">To goal</span><span class="v">${estWeeks != null ? estWeeks + ' weeks' : '—'}</span></div>
              </div>

              ${status.praise ? html`
                <div class="prog-praise">
                  <div class="star"><span class="mat">star</span></div>
                  <div>
                    <div class="t">Great job!</div>
                    <div class="m">${esc(status.praise)}</div>
                  </div>
                </div>` : ''}
            </div>
          </div>

          <!-- CHECK-IN ROW: weeks + insights -->
          <div class="prog-checkin-row">

            <div class="prog-checkin">
              <div class="head">
                <h3>Weekly Check-ins</h3>
              </div>
              <div class="prog-week-grid">
                ${weeks.map(w => {
                  const isLogged = w.entry && w.entry.weight;
                  const isCurrent = w.wkNum === nextWeek && !isLogged;
                  const isUpcoming = w.wkNum > nextWeek;
                  const cls = isCurrent ? 'current' : isUpcoming ? 'upcoming' : '';
                  return html`
                    <div class="prog-week ${cls}">
                      <div class="wk">W${w.wkNum}</div>
                      <div class="date">${esc(w.dateStr)}</div>
                      ${isLogged ? html`
                        <div class="wt">${(+w.entry.weight).toFixed(1)} kg</div>
                        <div class="check-pill"><span class="mat">check</span></div>
                        ${w.delta != null ? `<div class="delta ${w.delta >= 0 ? 'pos' : 'neg'}">${w.delta >= 0 ? '+' : ''}${w.delta.toFixed(1)} kg</div>` : ''}
                      ` : isCurrent ? html`
                        <div class="wt-placeholder">—</div>
                        <div class="pill">Current</div>
                      ` : html`
                        <div class="wt-placeholder">—</div>
                        <div class="upcoming-lbl">Upcoming</div>
                      `}
                    </div>`;
                }).join('')}
              </div>
              <div class="foot">
                <div class="copy">Log your weight every week on the same day, same time, same conditions.</div>
                <button class="btn log-btn" data-action="log-weight"><span class="mat sm">add</span> Log Weight</button>
              </div>
            </div>

            <div class="prog-insights">
              <svg class="target-bg" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="80" fill="none" stroke="#CBFF4D" stroke-width="1.5"/>
                <circle cx="100" cy="100" r="58" fill="none" stroke="#CBFF4D" stroke-width="1.5"/>
                <circle cx="100" cy="100" r="36" fill="none" stroke="#CBFF4D" stroke-width="1.5"/>
                <circle cx="100" cy="100" r="14" fill="#CBFF4D" opacity="0.45"/>
                <path d="M 30 30 L 96 96" stroke="#CBFF4D" stroke-width="3" stroke-linecap="round"/>
                <path d="M 96 96 l -10 -2 l 2 10" fill="#CBFF4D"/>
              </svg>
              <h3>Insights</h3>
              ${insights.map(i => html`
                <div class="prog-insight-row ${i.tone}">
                  <div class="ic"><span class="mat sm">${i.icon}</span></div>
                  <div class="body">
                    <div class="ttl">${esc(i.ttl)}</div>
                    <div class="desc">${esc(i.desc)}</div>
                  </div>
                </div>`).join('')}
            </div>
          </div>

          <!-- ADJUSTMENT GUIDE -->
          <div class="prog-adjust-card">
            <div class="head">
              <h3>Adjustment Guide</h3>
              <span class="sub">After 2 weeks of data</span>
            </div>
            <div class="prog-adjust-grid">
              <div class="prog-adjust-cell slow">
                <div>
                  <div class="when">If you gain</div>
                  <div class="rate">&lt; 0.1 kg / wk</div>
                </div>
                <div class="right">
                  <div class="arrow-line">→ Add 200 kcal</div>
                  <div class="ex">Example: Banana + 1 tbsp olive oil</div>
                </div>
              </div>
              <div class="prog-adjust-cell ok">
                <div>
                  <div class="when">If you gain</div>
                  <div class="rate">0.25–0.4 kg / wk</div>
                </div>
                <div class="right">
                  <div class="arrow-line">→ Keep going</div>
                  <div class="ex">You're in the optimal range.</div>
                </div>
              </div>
              <div class="prog-adjust-cell fast">
                <div>
                  <div class="when">If you gain</div>
                  <div class="rate">&gt; 0.5 kg / wk</div>
                </div>
                <div class="right">
                  <div class="arrow-line">→ Remove 200 kcal</div>
                  <div class="ex">Example: Remove rice or PB</div>
                </div>
              </div>
            </div>
          </div>

          <div class="prog-foot-tag">
            Consistency is the multiplier. <span class="accent">Trust the plan.</span> Build by rep, by meal, by day.
          </div>

        </div>
      `;
    },

    /* ──────────────────────────────────────── SWAPS */
    swaps() {
      return html`
        <div class="section-head" style="margin-top:0;">
          <h2>Food swaps</h2>
          <span class="sub">Same macros · any item in the row works</span>
        </div>
        <div class="fade-in">
          ${D.swaps.map(s => html`
            <div class="swap-section ${s.group}">
              <div class="head">
                <span class="pill">${esc(s.label)}</span>
                <span class="qty">${esc(s.qty)}</span>
              </div>
              <div class="swap-grid">
                ${s.items.map(it => html`
                  <div class="swap-tile" tabindex="0">
                    <span class="em">${it.em}</span>
                    <div class="nm">${esc(it.nm)}</div>
                    <div class="meta">${esc(it.meta)}</div>
                  </div>`).join('')}
              </div>
            </div>`).join('')}
        </div>

        <div class="card elevated mt-18">
          <div class="head">
            <span class="mat" style="color:var(--green)">restaurant</span>
            <h3>Pair these for better absorption</h3>
          </div>
          <div class="row-2">
            <div style="padding:14px; background:var(--bg-3); border-radius:12px; border-left:3px solid var(--green);">
              <div style="font-weight:600; color:var(--text-0); margin-bottom:4px;">Iron + Vitamin C</div>
              <div style="font-size:13px; color:var(--text-2);">Orange · lemon · guava with foul = 2–4× iron absorption.</div>
            </div>
            <div style="padding:14px; background:var(--bg-3); border-radius:12px; border-left:3px solid var(--amber);">
              <div style="font-weight:600; color:var(--text-0); margin-bottom:4px;">D3 + dietary fat</div>
              <div style="font-size:13px; color:var(--text-2);">Eggs · olive oil at dinner. D3 is fat-soluble.</div>
            </div>
            <div style="padding:14px; background:var(--bg-3); border-radius:12px; border-left:3px solid var(--blue);">
              <div style="font-weight:600; color:var(--text-0); margin-bottom:4px;">Olive oil + raw veg</div>
              <div style="font-size:13px; color:var(--text-2);">Boosts vitamin K + A uptake from greens.</div>
            </div>
            <div style="padding:14px; background:var(--bg-3); border-radius:12px; border-left:3px solid var(--accent);">
              <div style="font-weight:600; color:var(--text-0); margin-bottom:4px;">Creatine + carbs</div>
              <div style="font-size:13px; color:var(--text-2);">Banana · oats · dates. Insulin pulse improves muscle uptake.</div>
            </div>
          </div>
        </div>
      `;
    },

  };

  /* ──────────────────────────────────────── derived stats from state */
  function exDoneCount() {
    return Object.values(state.exDone).filter(Boolean).length;
  }
  function exTotalCount() {
    return ['push','pull','legs','upper'].reduce((s, t) => s + D.workouts[t].exercises.length, 0);
  }
  function todoCompliance() {
    // ratio of checked todos vs total over all logged days (simple aggregate)
    const today = trainTypeOf(state.todayDay);
    const list = todayChecklist();
    const checked = list.filter(t => state.todos[`d${today.day}-${t.id}`]).length;
    return list.length ? Math.round((checked / list.length) * 100) : 0;
  }
  function weeklyGain() {
    if (state.weightLog.length < 2) return null;
    const sorted = [...state.weightLog].sort((a,b) => a.week - b.week);
    const first = sorted[0], last = sorted[sorted.length-1];
    const span = last.week - first.week;
    return span > 0 ? +((last.weight - first.weight) / span).toFixed(2) : null;
  }
  function kpiStats() {
    const exDone = exDoneCount();
    const exTotal = exTotalCount();
    const gain = weeklyGain();
    const compliance = todoCompliance();
    const hasWeight = state.weightLog.length > 0;
    return [
      { icon: 'local_fire_department',    label: 'Avg daily calories', value: '—',                                unit: 'kcal',   sub: 'log meals to track' },
      { tone:'gn', icon: 'egg',           label: 'Protein consistency', value: '—',                               unit: '%',      sub: 'log meals to track' },
      { tone:'bl', icon: 'fitness_center',label: 'Exercises completed', value: `${exDone} / ${exTotal}`,          unit: '',       progress: exTotal ? (exDone/exTotal)*100 : 0 },
      { tone:'cy', icon: 'water_drop',    label: 'Daily checklist',     value: `${compliance}`,                   unit: '%',      progress: compliance },
      { tone:'vi', icon: 'medication',    label: 'Supplement compliance', value: '—',                             unit: '%',      sub: 'track daily to populate' },
      { tone:'am', icon: 'monitor_weight',label: 'Avg weekly gain',     value: gain != null ? `${gain}` : '—',    unit: gain != null ? 'kg' : '', sub: 'target 0.25–0.4' },
      { tone:'gn', icon: 'event_available',label:'Gym attendance',      value: hasWeight ? `${state.weightLog.length}` : '0', unit: 'wk', sub: 'weeks logged' },
      { tone:'rd', icon: 'bedtime',       label: 'Avg sleep',           value: '—',                               unit: 'h',      sub: 'manual log soon' },
    ];
  }

  /* ──────────────────────────────────────── helper data fns */
  function todayChecklist() {
    const day = trainTypeOf(state.todayDay);
    const list = [
      { id: 'water-1', label: 'Drink 1 L water by lunch',     sub: '~ 13:00',                      badge: { txt: 'HYDRATE', cls: '' } },
      { id: 'water-2', label: 'Hit 3 L water total',          sub: 'before bed',                   badge: { txt: 'HYDRATE', cls: '' } },
    ];
    if (day.supps.includes('iron')) list.push({ id: 'iron', label: 'Iron 65 mg + Vit C', sub: '11:00 · with orange juice · no dairy / coffee / tea 2 h either side', badge: { txt: 'IRON', cls: 'iron' } });
    if (day.supps.includes('milga')) list.push({ id: 'milga', label: 'Milga Max 1 tab', sub: '07:30 · with breakfast', badge: { txt: 'MILGA', cls: 'milga' } });
    if (day.supps.includes('d3')) list.push({ id: 'd3', label: 'Vitamin D3 5 000 IU', sub: '20:00 · sublingual after fat', badge: { txt: 'D3', cls: 'd3' } });
    list.push({ id: 'creatine', label: 'Creatine 5 g', sub: 'any time', badge: { txt: 'CREATINE', cls: 'create' } });
    list.push({ id: 'omega', label: 'Omega-3 1–2 g', sub: '20:00 · with dinner', badge: { txt: 'OMEGA-3', cls: 'omega' } });
    list.push({ id: 'cazn', label: 'Ca-Mg-Zn · 2 caplets', sub: '20:00 · with dinner', badge: { txt: '', cls: 'rest' } });
    if (day.type !== 'rest' && day.type !== 'flex') list.push({ id: 'workout', label: `Complete ${day.title}`, sub: 'log all sets in Training', badge: { txt: 'TRAIN', cls: 'train' } });
    return list;
  }

  function todaySupps() {
    const day = trainTypeOf(state.todayDay);
    const supps = [];
    if (day.supps.includes('milga')) supps.push({ time: '07:30 — morning', name: 'Milga Max', dose: '1 tab' });
    if (day.supps.includes('iron')) supps.push({ time: '11:00 — midday', name: 'Iron 65 mg + Vit C 500 mg', dose: '65 mg + 500 mg' });
    supps.push({ time: '16:30 — pre-workout', name: 'Creatine monohydrate', dose: '5 g' });
    supps.push({ time: '20:00 — dinner', name: 'Cal-Mg-Zn + Omega-3', dose: '2 caplets + 1–2 g' });
    if (day.supps.includes('d3')) supps.push({ time: '20:00 — dinner', name: 'Vitamin D3', dose: '5 000 IU' });
    return supps;
  }

  function mealIcon(type) {
    return ({
      breakfast: 'wb_sunny',
      snack: 'nutrition',
      lunch: 'restaurant',
      preworkout: 'bolt',
      postworkout: 'local_drink',
      dinner: 'nightlight',
    })[type] || 'restaurant';
  }
  function timeIcon(when) {
    return ({
      morning: 'wb_sunny',
      midday: 'nutrition',
      lunch: 'restaurant',
      preworkout: 'bolt',
      postworkout: 'local_drink',
      evening: 'nightlight',
    })[when] || 'schedule';
  }
  function tagClass(tag) {
    const t = tag.toLowerCase();
    if (t.includes('iron')) return 'iron';
    if (t.includes('d3')) return 'd3';
    if (t.includes('milga')) return 'milga';
    if (t.includes('creat')) return 'create';
    if (t.includes('omega')) return 'omega';
    if (t.includes('no dairy')) return 'iron';
    if (t.includes('free')) return 'milga';
    if (t.includes('big')) return 'd3';
    return '';
  }

  function seedWeightLog() {
    // No seeded history — Azazy hasn't started the plan yet.
    return [];
  }

  /* compact projection chart for Overview bottom row */
  function projectionMiniSVG() {
    const start = D.client.weight;
    const target = D.client.targetWeight;
    const totalWk = D.status.totalWeeks;
    const w = 360, h = 140, pad = { l: 28, r: 16, t: 18, b: 24 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;

    const yMin = Math.floor(start - 2);
    const yMax = Math.ceil(target + 1);
    const yToPx = v => pad.t + innerH * (1 - (v - yMin) / (yMax - yMin));
    const xToPx = wk => pad.l + innerW * (wk / totalWk);

    const yTicks = [start, Math.round((start + target) / 2), target];
    const xTicks = [0, Math.round(totalWk / 4), Math.round(totalWk / 2), Math.round(totalWk * 3 / 4), totalWk];

    const startX = xToPx(0), startY = yToPx(start);
    const endX = xToPx(totalWk), endY = yToPx(target);

    return html`
      <svg class="wp-chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">
        <!-- subtle grid -->
        ${yTicks.map(v => `<line x1="${pad.l}" y1="${yToPx(v)}" x2="${w - pad.r}" y2="${yToPx(v)}" stroke="#ffffff08" stroke-dasharray="2 4"/>`).join('')}
        <!-- y-axis labels -->
        ${yTicks.map(v => `<text x="${pad.l - 6}" y="${yToPx(v) + 4}" text-anchor="end" fill="#6F6759" font-size="9" font-family="Space Mono">${v}</text>`).join('')}
        <!-- x-axis labels -->
        ${xTicks.map(wk => `<text x="${xToPx(wk)}" y="${h - pad.b + 16}" text-anchor="middle" fill="#6F6759" font-size="9" font-family="Space Mono">WK${wk}</text>`).join('')}
        <!-- projection line -->
        <line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}"
              stroke="#CBFF4D" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 5" opacity="0.7"/>
        <!-- current point -->
        <circle cx="${startX}" cy="${startY}" r="5" fill="#5BA8F5" stroke="#15120E" stroke-width="2.5"/>
        <text x="${startX}" y="${startY - 12}" text-anchor="middle" fill="#F4F1EA" font-size="10" font-family="Archivo" font-weight="700">${start}</text>
        <!-- target point -->
        <circle cx="${endX}" cy="${endY}" r="5" fill="#CBFF4D" stroke="#15120E" stroke-width="2.5"/>
        <text x="${endX}" y="${endY - 12}" text-anchor="middle" fill="#CBFF4D" font-size="10" font-family="Archivo" font-weight="700">${target}</text>
      </svg>
    `;
  }

  function projectionChartSVG() {
    const prog = weightProgress();
    const total = D.status.totalWeeks;
    // dashed projection curve from current → target
    return html`
      <svg viewBox="0 0 600 200" style="width:100%; height:190px; display:block;">
        <defs>
          <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#CBFF4D" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#CBFF4D" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <line x1="40" y1="20" x2="40" y2="172" stroke="#ffffff10"/>
        <line x1="40" y1="172" x2="588" y2="172" stroke="#ffffff10"/>
        <line x1="40" y1="56" x2="588" y2="56" stroke="#ffffff08" stroke-dasharray="3 5"/>
        <line x1="40" y1="114" x2="588" y2="114" stroke="#ffffff08" stroke-dasharray="3 5"/>
        <text x="14" y="60" fill="#4a443b" font-size="10" font-family="Space Mono">${prog.target}</text>
        <text x="14" y="118" fill="#4a443b" font-size="10" font-family="Space Mono">${Math.round((prog.start+prog.target)/2)}</text>
        <text x="14" y="170" fill="#4a443b" font-size="10" font-family="Space Mono">${prog.start}</text>
        <path d="M40 168 C 180 150, 360 96, 588 52 L588 172 L40 172 Z" fill="url(#projGrad)"/>
        <path d="M40 168 C 180 150, 360 96, 588 52" fill="none" stroke="#CBFF4D" stroke-width="2.5" stroke-linecap="round" opacity="0.55" stroke-dasharray="2 6"/>
        <circle cx="40" cy="168" r="5" fill="#5BA8F5" stroke="#15120e" stroke-width="3"/>
        <circle cx="588" cy="52" r="5" fill="#CBFF4D" stroke="#15120e" stroke-width="3"/>
        <text x="40" y="190" fill="#4a443b" font-size="9.5" font-family="Space Mono" text-anchor="middle">WK0</text>
        <text x="314" y="190" fill="#4a443b" font-size="9.5" font-family="Space Mono" text-anchor="middle">WK${Math.round(total/2)}</text>
        <text x="580" y="190" fill="#4a443b" font-size="9.5" font-family="Space Mono" text-anchor="end">WK${total}</text>
      </svg>
    `;
  }

  function progressChartSVG() {
    const log = state.weightLog;
    const startWt = D.client.weight;
    const targetWt = D.client.targetWeight;
    const totalWk = 8;
    const targetRate = (D.targets.weeklyGain.min + D.targets.weeklyGain.max) / 2;

    const w = 600, h = 260, pad = { l: 38, r: 28, t: 22, b: 30 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;

    // y-axis: anchor at startWt - 4 to startWt + 6 (gives enough headroom)
    const yMin = startWt - 4;
    const yMax = startWt + 6;
    const yToPx = v => pad.t + innerH * (1 - (v - yMin) / (yMax - yMin));
    const xToPx = wk => pad.l + innerW * ((wk - 1) / (totalWk - 1));

    // trend (planned) line: start to startWt + rate * (week-1)
    const trendPts = Array.from({length: totalWk}, (_, i) => ({
      x: xToPx(i + 1),
      y: yToPx(startWt + targetRate * i)
    }));
    const trendD = 'M ' + trendPts.map(p => `${p.x},${p.y}`).join(' L ');

    // user logged points
    const pts = log.filter(e => e.weight).sort((a, b) => a.week - b.week).map(e => ({
      x: xToPx(e.week),
      y: yToPx(+e.weight),
      v: +e.weight,
      wk: e.week
    }));
    const lineD = pts.length > 1 ? 'M ' + pts.map(p => `${p.x},${p.y}`).join(' L ') : '';
    const areaD = pts.length > 1
      ? `${lineD} L ${pts[pts.length-1].x},${h - pad.b} L ${pts[0].x},${h - pad.b} Z`
      : '';

    const yTicks = [];
    for (let v = Math.ceil(yMin); v <= yMax; v += 2) yTicks.push(v);
    const xTicks = Array.from({length: totalWk}, (_, i) => i + 1);

    // most recent point label
    const lastPt = pts[pts.length - 1];

    return html`
      <svg class="prog-chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="progAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#CBFF4D" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="#CBFF4D" stop-opacity="0"/>
          </linearGradient>
        </defs>

        <!-- grid -->
        ${yTicks.map(v => `<line x1="${pad.l}" y1="${yToPx(v)}" x2="${w - pad.r}" y2="${yToPx(v)}" stroke="#ffffff0c" stroke-dasharray="3 5"/>`).join('')}

        <!-- y-axis labels -->
        ${yTicks.map(v => `<text x="${pad.l - 8}" y="${yToPx(v) + 4}" text-anchor="end" fill="#6F6759" font-size="10" font-family="Space Mono">${v}</text>`).join('')}

        <!-- x-axis labels -->
        ${xTicks.map(wk => `<text x="${xToPx(wk)}" y="${h - pad.b + 18}" text-anchor="middle" fill="#6F6759" font-size="10" font-family="Space Mono">W${wk}</text>`).join('')}

        <!-- goal dotted horizontal line, if target is within y range, else label at top -->
        ${targetWt <= yMax
          ? `<line x1="${pad.l}" y1="${yToPx(targetWt)}" x2="${w - pad.r}" y2="${yToPx(targetWt)}" stroke="#6F6759" stroke-dasharray="1 4"/>
             <text x="${w - pad.r - 2}" y="${yToPx(targetWt) - 6}" text-anchor="end" fill="#CBFF4D" font-size="10" font-family="Space Mono">${targetWt.toFixed(1)}</text>`
          : `<text x="${w - pad.r - 2}" y="${pad.t + 4}" text-anchor="end" fill="#CBFF4D" font-size="10" font-family="Space Mono">↑ ${targetWt.toFixed(1)} goal</text>`
        }

        <!-- trend (dashed lime) line, always shown -->
        <path d="${trendD}" fill="none" stroke="#CBFF4D" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 6" opacity="0.55"/>

        <!-- actual data area + line -->
        ${areaD ? `<path d="${areaD}" fill="url(#progAreaGrad)"/>` : ''}
        ${lineD ? `<path d="${lineD}" fill="none" stroke="#CBFF4D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" filter="drop-shadow(0 0 6px rgba(203,255,77,0.35))"/>` : ''}

        <!-- data points -->
        ${pts.map(p => `
          <circle cx="${p.x}" cy="${p.y}" r="5" fill="#CBFF4D" stroke="#15120E" stroke-width="2.5"/>
          <text x="${p.x}" y="${p.y - 12}" text-anchor="middle" fill="#F4F1EA" font-size="10.5" font-family="Archivo" font-weight="700">${p.v.toFixed(1)}</text>
        `).join('')}

        <!-- highlight last point with vertical guide -->
        ${lastPt ? `
          <line x1="${lastPt.x}" y1="${pad.t}" x2="${lastPt.x}" y2="${h - pad.b}" stroke="#ffffff1a" stroke-dasharray="2 3"/>
          <rect x="${lastPt.x - 36}" y="${h - pad.b - 36}" width="72" height="28" rx="6" fill="#15120E" stroke="#2F3D17"/>
          <text x="${lastPt.x}" y="${h - pad.b - 22}" text-anchor="middle" fill="#6F6759" font-size="9" font-family="Space Mono" letter-spacing="0.05em">WEEK ${lastPt.wk}</text>
          <text x="${lastPt.x}" y="${h - pad.b - 11}" text-anchor="middle" fill="#F4F1EA" font-size="11" font-family="Archivo" font-weight="700">${lastPt.v.toFixed(1)} kg</text>
        ` : ''}
      </svg>
    `;
  }

  // Back-compat alias (some other callers may still reference it)
  function weightChartSVG() { return progressChartSVG(); }

  /* ──────────────────────────────────────── render */
  function render() {
    const view = document.getElementById('view');
    view.innerHTML = views[state.view]();
    // nav active state
    $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.view === state.view));
    $('#crumbView').textContent = view.dataset?.title || ({
      overview: 'Overview', today: 'Today',
      training: 'Training', nutrition: 'Nutrition',
      supplements: 'Supplements', progress: 'Progress',
      swaps: 'Food Swaps',
    })[state.view] || 'Overview';
    save();
  }

  /* ──────────────────────────────────────── event bindings (delegation) */
  function bindGlobal() {
    $('#nav').addEventListener('click', e => {
      const a = e.target.closest('.nav-item');
      if (!a) return;
      e.preventDefault();
      go(a.dataset.view);
    });
    $('#menuBtn').addEventListener('click', () => {
      $('#sidebar').classList.toggle('open');
    });
    $('#bellBtn').addEventListener('click', () => {
      toast('No new reminders today.', 'notifications');
    });
    $('#logBtn').addEventListener('click', openWeightModal);
    $('#modalClose').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', e => {
      if (e.target.id === 'modal') closeModal();
    });
    $('#profileChip').addEventListener('click', () => {
      toast(`${D.client.name} · ${D.client.goal} · plan No. 01`, 'person');
    });
    window.addEventListener('hashchange', () => { handleRoute(); render(); });
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        $('#searchInput').focus();
      }
      if (e.key === 'Escape') closeModal();
    });

    /* ─── view-level delegated handlers — registered ONCE on #view */
    const root = $('#view');

    root.addEventListener('click', onViewClick);
    root.addEventListener('change', onViewChange);
  }

  function onViewClick(e) {
    const root = $('#view');

    // dedicated buttons / interactive elements — these take priority over row-level clicks
    const ext = e.target.closest('[data-toggle-ex]');
    if (ext) {
      const k = ext.dataset.toggleEx;
      if (state.expandedEx.has(k)) state.expandedEx.delete(k); else state.expandedEx.add(k);
      e.stopPropagation();
      render(); return;
    }
    const tdn = e.target.closest('[data-toggle-done]');
    if (tdn) {
      const k = tdn.dataset.toggleDone;
      state.exDone[k] = !state.exDone[k];
      toast(state.exDone[k] ? 'Exercise complete' : 'Marked incomplete');
      e.stopPropagation();
      render(); return;
    }
    const mt = e.target.closest('[data-meal-toggle]');
    if (mt) {
      const k = mt.dataset.mealToggle;
      if (state.expandedMeals.has(k)) state.expandedMeals.delete(k); else state.expandedMeals.add(k);
      e.stopPropagation();
      render(); return;
    }
    // hydration — clicking a cup fills/unfills to that level
    const cup = e.target.closest('[data-cup]');
    if (cup) {
      const [dStr, iStr] = cup.dataset.cup.split('-');
      const d = +dStr, i = +iStr;
      const current = state.hydration[d] || 0;
      state.hydration[d] = current >= i ? i - 1 : i;
      save();
      render(); return;
    }
    // hydration — + button adds one cup
    const cupAdd = e.target.closest('[data-cup-add]');
    if (cupAdd) {
      const d = +cupAdd.dataset.cupAdd;
      state.hydration[d] = Math.min(6, (state.hydration[d] || 0) + 1);
      save();
      render(); return;
    }
    const dp = e.target.closest('[data-day-pick]');
    if (dp) {
      state.selectedDay = +dp.dataset.dayPick;
      render(); return;
    }
    const wt = e.target.closest('[data-workout]');
    if (wt) { state.activeWorkout = wt.dataset.workout; render(); return; }
    const td = e.target.closest('[data-todo]');
    if (td) { state.todos[td.dataset.todo] = !state.todos[td.dataset.todo]; render(); return; }
    const goDay = e.target.closest('[data-go-day]');
    if (goDay) {
      const day = +goDay.dataset.goDay;
      state.todayDay = day;
      state.selectedDay = day;
      const t = trainTypeOf(day);
      if (['push','pull','legs','upper'].includes(t.type)) state.activeWorkout = t.type;
      go('today');
      return;
    }
    const navTo = e.target.closest('[data-view]');
    if (navTo) {
      const v = navTo.dataset.view;
      if (views[v]) { go(v); return; }
    }
    const act = e.target.closest('[data-action]');
    if (act) {
      const a = act.dataset.action;
      if (a === 'open-today') go('today');
      if (a === 'open-training') go('training');
      if (a === 'open-nutrition') go('nutrition');
      if (a === 'log-weight') openWeightModal();
      if (a === 'how-it-works') toast('Walkthrough coming soon — for now, follow the timeline top to bottom.', 'play_circle');
      if (a === 'supp-safety') toast('See README · references/supplement_safety.md for full citations.', 'shield');
      if (a === 'export-progress') exportProgressCSV();
      if (a === 'export-pdf-training-today') exportPlanPDF('training', 'today');
      if (a === 'export-pdf-training-week') exportPlanPDF('training', 'week');
      if (a === 'export-pdf-nutrition-today') exportPlanPDF('nutrition', 'today');
      if (a === 'export-pdf-nutrition-week') exportPlanPDF('nutrition', 'week');
      return;
    }

    // row-level expand fallbacks — only fire when no dedicated button was hit
    const exClick = e.target.closest('.ex-row');
    if (exClick) {
      const card = exClick.closest('.ex-card');
      const k = card.dataset.ex;
      if (state.expandedEx.has(k)) state.expandedEx.delete(k); else state.expandedEx.add(k);
      render(); return;
    }
    const mr = e.target.closest('.meal-row');
    if (mr) {
      const card = mr.closest('.meal-card');
      const k = card.dataset.meal;
      if (state.expandedMeals.has(k)) state.expandedMeals.delete(k); else state.expandedMeals.add(k);
      render(); return;
    }
  }

  function onViewChange(e) {
    const inp = e.target.closest('[data-log]');
    if (!inp) return;
    const [wkStr, field] = inp.dataset.log.split('-');
    const wk = +wkStr;
    let entry = state.weightLog.find(en => en.week === wk);
    if (!entry) { entry = { week: wk }; state.weightLog.push(entry); }
    entry[field] = field === 'weight' ? (inp.value ? +inp.value : '') : inp.value;
    state.weightLog.sort((a, b) => a.week - b.week);
    save();
    if (field === 'weight') render(); // re-draw chart with new data point
  }

  /* ──────────────────────────────────────── export */
  function exportProgressCSV() {
    const log = state.weightLog.slice().sort((a, b) => a.week - b.week);
    if (!log.length) { toast('Nothing to export — log a weight first.', 'info'); return; }
    const rows = [['week', 'date', 'weight_kg', 'note']];
    log.forEach(e => rows.push([e.week, e.date || '', e.weight || '', (e.note || '').replace(/"/g, '""')]));
    const csv = rows.map(r => r.map(c => /[",\n]/.test(String(c)) ? `"${c}"` : c).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prime-progress-${D.client.id}-${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Progress exported');
  }

  /* ──────────────────────────────────────── PDF export (print to PDF) */
  function exportPlanPDF(kind, scope) {
    const isToday = scope === 'today';
    let body, scopeLabel;
    if (kind === 'training') {
      const keys = isToday ? [state.activeWorkout] : ['push', 'pull', 'legs', 'upper', 'rest', 'flex'];
      body = buildTrainingPrintHTML(keys);
      scopeLabel = isToday
        ? `${state.activeWorkout.charAt(0).toUpperCase() + state.activeWorkout.slice(1)} Day`
        : 'Full Week';
    } else {
      const days = isToday ? [state.selectedDay] : [1, 2, 3, 4, 5, 6, 7];
      body = buildNutritionPrintHTML(days);
      scopeLabel = isToday
        ? `Day ${String(state.selectedDay).padStart(2,'0')} · ${esc(trainTypeOf(state.selectedDay).title)}`
        : 'Full Week';
    }
    const title = kind === 'training'
      ? `PRIME · ${D.client.name} · Training Plan`
      : `PRIME · ${D.client.name} · Nutrition Plan`;

    const doc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800;900&family=Hanken+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap">
<style>${printStylesheet()}</style>
</head>
<body>
<header class="p-cover">
  <div class="p-brand">
    <div class="p-mark">P<span>.</span></div>
    <div>
      <div class="p-name">PRIME</div>
      <div class="p-sub">Fitness OS</div>
    </div>
  </div>
  <div class="p-meta">
    <div class="p-meta-row"><span>Client</span><b>${esc(D.client.name)}</b></div>
    <div class="p-meta-row"><span>Goal</span><b>${esc(D.client.goal)}</b></div>
    <div class="p-meta-row"><span>Plan</span><b>${kind === 'training' ? 'Training' : 'Nutrition'} · ${esc(scopeLabel)}</b></div>
    <div class="p-meta-row"><span>Date</span><b>${esc(new Date().toISOString().slice(0,10))}</b></div>
  </div>
</header>
${body}
<footer class="p-foot">PRIME · Fitness OS · ${esc(D.client.name)} · ${esc(new Date().toISOString().slice(0,10))}</footer>
<script>
  (function () {
    function waitForImages() {
      var imgs = Array.from(document.images);
      if (!imgs.length) return Promise.resolve();
      return Promise.all(imgs.map(function (img) {
        if (img.complete && img.naturalWidth) return Promise.resolve();
        return new Promise(function (r) {
          var done = false;
          function finish() { if (done) return; done = true; r(); }
          img.addEventListener('load', finish);
          img.addEventListener('error', finish);
          setTimeout(finish, 4000);
        });
      }));
    }
    window.addEventListener('load', function () {
      waitForImages().then(function () { setTimeout(function () { window.print(); }, 200); });
    });
    window.addEventListener('afterprint', function () { window.close(); });
  })();
<\/script>
</body>
</html>`;

    const w = window.open('', '_blank', 'width=900,height=1100');
    if (!w) { toast('Allow popups to export the PDF.', 'error'); return; }
    w.document.open();
    w.document.write(doc);
    w.document.close();
    const label = kind === 'training'
      ? (isToday ? 'workout' : 'training plan')
      : (isToday ? 'day' : 'nutrition plan');
    toast(`${label.charAt(0).toUpperCase() + label.slice(1)} ready — choose "Save as PDF" in the print dialog.`, 'picture_as_pdf');
  }

  function buildTrainingPrintHTML(keys) {
    const sections = keys.map(key => {
      const w = D.workouts[key];
      if (!w) return '';
      const cyc = D.cycle.find(c => c.type === key) || {};
      const title = `${key.charAt(0).toUpperCase() + key.slice(1)} Day`;
      const exHTML = w.exercises.length
        ? w.exercises.map(ex => {
            const hasImg = !!ex.image;
            const imgUrl = hasImg ? exImage(ex.image, 0) : '';
            return html`
              <div class="p-ex ${hasImg ? 'has-img' : ''}">
                <div class="p-ex-text">
                  <div class="p-ex-head">
                    <div class="p-ex-nm">${esc(ex.name)}${ex.primary ? ' <span class="p-pri">PRIMARY</span>' : ''}</div>
                    <div class="p-ex-grp">${esc(ex.group || '')}</div>
                  </div>
                  <div class="p-ex-spec">
                    <span><b>${ex.sets}</b> sets</span>
                    <span><b>${esc(ex.reps)}</b> reps</span>
                    <span>Rest <b>${esc(ex.rest)}</b></span>
                    <span>Tempo <b>${esc(ex.tempo)}</b></span>
                    <span>RIR <b>${esc(ex.rir)}</b></span>
                  </div>
                  ${ex.cue ? `<div class="p-ex-line"><b>Cue · </b>${esc(ex.cue)}</div>` : ''}
                  ${ex.form ? `<div class="p-ex-line"><b>Form · </b>${esc(ex.form)}</div>` : ''}
                </div>
                ${hasImg ? `<div class="p-ex-img"><img src="${imgUrl}" alt="${esc(ex.name)} demonstration" crossorigin="anonymous"></div>` : ''}
              </div>`;
          }).join('')
        : `<div class="p-empty">Free choice · listen to the body. Light cardio, mobility, or fun activity.</div>`;
      return html`
        <section class="p-section">
          <div class="p-sec-head">
            <div>
              <div class="p-sec-kicker">SESSION</div>
              <h2>${esc(title)}</h2>
              <div class="p-sec-sub">${esc((cyc.muscles || w.muscles || []).join(' · '))}</div>
            </div>
            <div class="p-sec-stats">
              <div><span>Duration</span><b>${w.duration} min</b></div>
              <div><span>Exercises</span><b>${w.exercises.length}</b></div>
            </div>
          </div>
          <div class="p-ex-list">${exHTML}</div>
        </section>`;
    }).join('');
    return `<main class="p-main">${sections}</main>`;
  }

  function buildNutritionPrintHTML(days) {
    const cycleDays = D.cycle.filter(c => days.includes(c.day));
    const isToday = days.length === 1;
    const sections = cycleDays.map(c => {
      const meals = D.meals[c.day] || [];
      const mealHTML = meals.length
        ? meals.map(m => html`
            <div class="p-meal">
              <div class="p-meal-head">
                <div class="p-meal-time">${esc(m.time)}</div>
                <div class="p-meal-nm">
                  ${esc(m.name)}
                  ${m.tag ? `<span class="p-meal-tag">${esc(m.tag)}</span>` : ''}
                </div>
                <div class="p-meal-stats">
                  <b>${m.calories}</b> kcal · <b>${m.protein}g</b> P
                </div>
              </div>
              <ul class="p-meal-foods">
                ${m.foods.map(f => `<li>${f.em} ${esc(f.nm)} <span>${esc(f.qty)}</span></li>`).join('')}
              </ul>
              ${m.notes ? `<div class="p-meal-notes"><b>Note · </b>${esc(m.notes)}</div>` : ''}
            </div>`).join('')
        : `<div class="p-empty">No meals defined for this day.</div>`;
      return html`
        <section class="p-section">
          <div class="p-sec-head">
            <div>
              <div class="p-sec-kicker">DAY ${String(c.day).padStart(2,'0')}</div>
              <h2>${esc(c.title)}</h2>
              <div class="p-sec-sub">${esc((c.muscles || []).join(' · '))}</div>
            </div>
            <div class="p-sec-stats">
              <div><span>Calories</span><b>${c.calories}</b></div>
              <div><span>Protein</span><b>${c.protein}g</b></div>
            </div>
          </div>
          <div class="p-meal-list">${mealHTML}</div>
        </section>`;
    }).join('');
    const targetsRow = isToday ? '' : `
      <section class="p-section p-targets">
        <div class="p-sec-head">
          <div>
            <div class="p-sec-kicker">DAILY TARGETS</div>
            <h2>Weekly Macro Frame</h2>
          </div>
        </div>
        <div class="p-targets-grid">
          <div><span>Calories</span><b>${D.targets.calories.toLocaleString()}</b><small>kcal</small></div>
          <div><span>Protein</span><b>${D.targets.protein}</b><small>g</small></div>
          <div><span>Carbs</span><b>${D.targets.carbs}</b><small>g</small></div>
          <div><span>Fats</span><b>${D.targets.fats}</b><small>g</small></div>
          <div><span>Fibre</span><b>${D.targets.fibre}</b><small>g</small></div>
          <div><span>Water</span><b>${D.targets.water}</b><small>L</small></div>
        </div>
      </section>`;
    return `<main class="p-main">${targetsRow}${sections}</main>`;
  }

  function printStylesheet() {
    return `
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; background: #fff; color: #16170f; font-family: 'Hanken Grotesk', system-ui, sans-serif; font-size: 12px; line-height: 1.45; }
      h1, h2, h3 { font-family: 'Archivo', sans-serif; margin: 0; letter-spacing: -0.015em; color: #0e0f08; }
      h2 { font-size: 22px; font-weight: 800; }
      b { font-weight: 700; color: #0e0f08; }

      .p-cover {
        display: flex; justify-content: space-between; align-items: flex-end;
        padding: 28px 32px 22px; border-bottom: 2px solid #16170f;
      }
      .p-brand { display: flex; align-items: center; gap: 14px; }
      .p-mark {
        width: 56px; height: 56px; background: #16170f; color: #d9ff5b;
        font-family: 'Archivo', sans-serif; font-weight: 900; font-size: 28px;
        display: flex; align-items: center; justify-content: center; border-radius: 14px;
      }
      .p-mark span { color: #d9ff5b; }
      .p-name { font-family: 'Archivo', sans-serif; font-weight: 900; font-size: 24px; letter-spacing: -0.02em; }
      .p-sub { font-family: 'Space Mono', monospace; font-size: 10px; color: #6b6c5e; letter-spacing: 0.18em; text-transform: uppercase; }
      .p-meta { display: grid; grid-template-columns: auto auto; gap: 4px 16px; font-family: 'Space Mono', monospace; font-size: 10.5px; }
      .p-meta-row { display: contents; }
      .p-meta-row span { color: #8a8b7c; text-transform: uppercase; letter-spacing: 0.14em; }
      .p-meta-row b { color: #0e0f08; }

      .p-main { padding: 22px 32px 40px; }

      .p-section { margin: 0 0 26px; padding: 0 0 18px; border-bottom: 1px dashed #d8d9c8; break-inside: avoid; page-break-inside: avoid; }
      .p-section:last-child { border-bottom: none; }
      .p-sec-head {
        display: flex; justify-content: space-between; align-items: flex-end;
        margin-bottom: 14px; gap: 18px;
      }
      .p-sec-kicker { font-family: 'Space Mono', monospace; font-size: 9.5px; color: #8a8b7c; letter-spacing: 0.18em; text-transform: uppercase; margin-bottom: 4px; }
      .p-sec-sub { font-family: 'Hanken Grotesk', sans-serif; font-size: 11px; color: #5a5b4f; margin-top: 3px; }
      .p-sec-stats { display: flex; gap: 18px; font-size: 11px; }
      .p-sec-stats > div { display: flex; flex-direction: column; align-items: flex-end; }
      .p-sec-stats span { font-family: 'Space Mono', monospace; font-size: 9px; color: #8a8b7c; letter-spacing: 0.14em; text-transform: uppercase; }
      .p-sec-stats b { font-family: 'Archivo', sans-serif; font-size: 18px; font-weight: 800; }

      /* training */
      .p-ex-list { display: flex; flex-direction: column; gap: 10px; }
      .p-ex {
        padding: 11px 14px; border: 1px solid #e6e7d3; border-radius: 9px;
        break-inside: avoid; page-break-inside: avoid;
      }
      .p-ex.has-img {
        display: grid; grid-template-columns: 1.55fr 1fr; gap: 14px; align-items: stretch;
      }
      .p-ex.has-img .p-ex-text { min-width: 0; }
      .p-ex-img {
        background: #f7f7ec; border: 1px solid #e6e7d3; border-radius: 7px;
        overflow: hidden; display: flex; align-items: center; justify-content: center;
        min-height: 130px;
      }
      .p-ex-img img {
        max-width: 100%; max-height: 160px; width: 100%; height: auto;
        object-fit: contain; display: block;
      }
      .p-ex-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 4px; }
      .p-ex-nm { font-family: 'Archivo', sans-serif; font-weight: 700; font-size: 13.5px; color: #0e0f08; }
      .p-pri {
        display: inline-block; background: #d9ff5b; color: #0e0f08; padding: 2px 6px;
        border-radius: 4px; font-family: 'Space Mono', monospace; font-size: 8.5px;
        letter-spacing: 0.14em; margin-left: 6px; vertical-align: middle;
      }
      .p-ex-grp { font-family: 'Space Mono', monospace; font-size: 9.5px; color: #8a8b7c; letter-spacing: 0.14em; text-transform: uppercase; }
      .p-ex-spec {
        display: flex; flex-wrap: wrap; gap: 14px;
        font-size: 11px; color: #5a5b4f; padding: 5px 0 2px;
        border-bottom: 1px dashed #ececdf; margin-bottom: 5px;
      }
      .p-ex-spec b { color: #16170f; }
      .p-ex-line { font-size: 11px; color: #45463c; margin-top: 3px; }
      .p-ex-line b { color: #0e0f08; }
      .p-empty { font-size: 11px; color: #6b6c5e; font-style: italic; padding: 8px 0; }

      /* nutrition */
      .p-meal-list { display: flex; flex-direction: column; gap: 9px; }
      .p-meal {
        padding: 10px 14px; border: 1px solid #e6e7d3; border-radius: 9px;
        break-inside: avoid; page-break-inside: avoid;
      }
      .p-meal-head { display: flex; align-items: center; gap: 14px; margin-bottom: 5px; }
      .p-meal-time { font-family: 'Space Mono', monospace; font-size: 11px; color: #0e0f08; font-weight: 700; min-width: 48px; }
      .p-meal-nm { font-family: 'Archivo', sans-serif; font-weight: 700; font-size: 13px; color: #0e0f08; flex: 1; }
      .p-meal-tag {
        display: inline-block; background: #16170f; color: #d9ff5b; padding: 2px 7px;
        border-radius: 4px; font-family: 'Space Mono', monospace; font-size: 8.5px;
        letter-spacing: 0.14em; margin-left: 6px;
      }
      .p-meal-stats { font-family: 'Space Mono', monospace; font-size: 11px; color: #16170f; }
      .p-meal-foods { list-style: none; padding: 0; margin: 4px 0 0; columns: 2; column-gap: 18px; }
      .p-meal-foods li { font-size: 11px; color: #45463c; padding: 1.5px 0; break-inside: avoid; }
      .p-meal-foods li span { color: #8a8b7c; margin-left: 5px; font-family: 'Space Mono', monospace; font-size: 10px; }
      .p-meal-notes { font-size: 10.5px; color: #5a5b4f; margin-top: 6px; padding-top: 5px; border-top: 1px dashed #ececdf; }
      .p-meal-notes b { color: #0e0f08; }

      .p-targets { background: #f7f7ec; padding: 16px 18px; border: 1px solid #e6e7d3; border-radius: 11px; }
      .p-targets-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-top: 6px; }
      .p-targets-grid > div { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; }
      .p-targets-grid span { font-family: 'Space Mono', monospace; font-size: 9px; color: #8a8b7c; letter-spacing: 0.14em; text-transform: uppercase; }
      .p-targets-grid b { font-family: 'Archivo', sans-serif; font-size: 22px; font-weight: 800; line-height: 1; }
      .p-targets-grid small { font-family: 'Space Mono', monospace; font-size: 10px; color: #5a5b4f; }

      .p-foot {
        padding: 14px 32px; border-top: 1px solid #d8d9c8;
        font-family: 'Space Mono', monospace; font-size: 9.5px; color: #8a8b7c;
        letter-spacing: 0.16em; text-transform: uppercase; text-align: center;
      }

      @page { size: A4; margin: 14mm 12mm; }
      @media print {
        .p-cover { padding: 12px 6px 14px; }
        .p-main { padding: 18px 6px 8px; }
        .p-foot { padding: 8px 6px; }
        .p-section { page-break-inside: auto; }
      }
    `;
  }

  /* ──────────────────────────────────────── modal */
  function openWeightModal() {
    const lastWk = Math.max(0, ...state.weightLog.map(e => e.week));
    const wk = (lastWk || 0) + 1;
    $('#modalTitle').textContent = `Log week ${wk} weight`;
    $('#modalBody').innerHTML = html`
      <label>Week</label>
      <input type="number" id="logWk" value="${wk}" min="1" max="40">
      <label>Date</label>
      <input type="number" id="logWkOnly" value="${wk}" hidden>
      <input type="text" id="logDate" placeholder="YYYY-MM-DD" style="width:100%; padding:12px 14px; background:var(--bg-3); border:1px solid var(--border); border-radius:12px; color:var(--text-0); font-family:var(--f-mono); font-size:14px; outline:none; margin:8px 0 14px;">
      <label>Weight (kg)</label>
      <input type="number" step="0.1" id="logWeight" placeholder="0.0">
      <label>Note (optional)</label>
      <input type="text" id="logNote" placeholder="—" style="width:100%; padding:10px 14px; background:var(--bg-3); border:1px solid var(--border); border-radius:12px; color:var(--text-0); font-family:var(--f-body); font-size:13px; outline:none; margin:8px 0 14px;">
      <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:8px;">
        <button class="btn ghost" id="logCancel">Cancel</button>
        <button class="btn" id="logSave"><span class="mat sm">save</span> Save</button>
      </div>
    `;
    $('#modal').hidden = false;
    setTimeout(() => $('#logWeight').focus(), 60);
    $('#logCancel').addEventListener('click', closeModal);
    $('#logSave').addEventListener('click', () => {
      const wk = +$('#logWk').value;
      const weight = parseFloat($('#logWeight').value);
      if (!wk || !weight) { toast('Enter a weight', 'error'); return; }
      const date = $('#logDate').value || new Date().toISOString().slice(0,10);
      const note = $('#logNote').value || '';
      let entry = state.weightLog.find(e => e.week === wk);
      if (entry) Object.assign(entry, { weight, date, note });
      else state.weightLog.push({ week: wk, weight, date, note });
      state.weightLog.sort((a, b) => a.week - b.week);
      save();
      closeModal();
      toast(`Week ${wk} · ${weight} kg logged`);
      if (state.view === 'progress' || state.view === 'overview') render();
    });
  }
  function closeModal() { $('#modal').hidden = true; }

  /* ──────────────────────────────────────── init */
  function init() {
    load();
    handleRoute();
    bindGlobal();
    render();
    setTimeout(() => {
      $('#pWeek').textContent = state.weightLog.length;
    }, 50);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
