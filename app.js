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
      if (raw) {
        const parsed = JSON.parse(raw);
        Object.assign(state, parsed);
        state.expandedMeals = new Set(parsed.expandedMeals || []);
        state.expandedEx = new Set(parsed.expandedEx || []);
      }
    } catch {}
    if (!Array.isArray(state.weightLog)) state.weightLog = [];
    // No real weigh-ins yet: show labelled sample history (kept in memory only).
    state.weightLog = state.weightLog.filter(e => e && typeof e === 'object');
    if (!state.weightLog.some(e => typeof e.weight === 'number')) {
      state.keptLog = state.weightLog;   // notes-only entries from older saves
      state.weightLog = seedWeightLog(new Date());
      state.isSample = true;
    }
  }

  /** Drop the sample history. Called before the first real weigh-in is stored. */
  function clearSample({ rerender = true } = {}) {
    if (!state.isSample) return;
    state.weightLog = state.keptLog || [];
    state.isSample = false;
    save();
    if (rerender) render();
  }

  function save() {
    const snap = {
      todayDay: state.todayDay,
      selectedDay: state.selectedDay,
      activeWorkout: state.activeWorkout,
      weightLog: state.isSample ? (state.keptLog || []) : state.weightLog,
      exDone: state.exDone,
      todos: state.todos,
      hydration: state.hydration,
      expandedMeals: [...state.expandedMeals],
      expandedEx: [...state.expandedEx],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
  }

  /* ──────────────────────────────────────── macro ring helper */
  /** One macro as a labelled horizontal meter: "146 / 130 g". */
  function macroBar(label, value, target, unit) {
    const pct = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
    return `<div class="macro">
        <div class="macro__head"><span class="macro__label">${esc(label)}</span>
          <span class="macro__value"><strong>${value.toLocaleString('en-US')}</strong> / ${target.toLocaleString('en-US')} ${esc(unit)}</span></div>
        <div class="bar" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${value}" aria-valuetext="${value} of ${target} ${unit}">
          <div class="bar__fill" style="width:${pct}%"></div></div>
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
    const bodyId = `ex-${key}-body`;
    return html`
      <article class="card ex${done ? ' ex--done' : ''}" data-ex="${key}">
        <div class="ex__head">
          <label class="ex__done" title="${done ? 'Mark as not done' : 'Mark as done'}">
            <input type="checkbox" data-toggle-done="${key}" ${done ? 'checked' : ''}>
            <span class="sr-only">${esc(ex.name)} done</span>
          </label>
          <button type="button" class="disclosure ex__toggle" data-toggle-ex="${key}" aria-expanded="${String(open)}" aria-controls="${bodyId}">
            <span class="row__main">
              <span class="row__title">${esc(ex.name)}${ex.primary ? ' <span class="tag tag--ink">Main lift</span>' : ''}</span>
              <span class="row__sub">${esc(ex.group)} · rest ${esc(ex.rest)} · RIR ${esc(ex.rir)}</span>
            </span>
            <span class="row__trail">${ex.sets} × ${esc(ex.reps)}</span>
            ${icon('chevron-down', 'icon-chevron')}
          </button>
        </div>
        <div class="ex__body" id="${bodyId}"${open ? '' : ' hidden'}>
          <dl class="tiles tiles--4 ex__specs">
            <div class="tile"><dt class="tile__label">Sets × reps</dt><dd class="tile__value">${ex.sets} × ${esc(ex.reps)}</dd></div>
            <div class="tile"><dt class="tile__label">Rest</dt><dd class="tile__value">${esc(ex.rest)}</dd></div>
            <div class="tile"><dt class="tile__label">Tempo <abbr title="Seconds to lower, pause, lift, pause">?</abbr></dt><dd class="tile__value">${esc(ex.tempo)}</dd></div>
            <div class="tile"><dt class="tile__label">RIR <abbr title="Reps in reserve: how many more reps you could still do. Lower is harder.">?</abbr></dt><dd class="tile__value">${esc(ex.rir)}</dd></div>
          </dl>
          ${ex.image ? html`
            <div class="ex__demo">
              ${[0, 1].map(n => `<figure class="ex__frame"><img src="${exImage(ex.image, n)}" alt="${esc(ex.name)}, ${n ? 'end' : 'start'} position" loading="lazy" onerror="this.parentElement.classList.add('is-failed')"><figcaption>${n ? 'End' : 'Start'}</figcaption></figure>`)}
            </div>` : ''}
          <div class="ex__notes">
            <div><h3 class="ex__label">Cue</h3><p>${esc(ex.cue)}</p></div>
            <div><h3 class="ex__label">Form</h3><p>${esc(ex.form)}</p></div>
          </div>
        </div>
      </article>`;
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

  function icon(name, cls = '') {
    return `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  function sampleNote(compact = false) {
    if (compact) return '<span class="tag note--sample" title="Sample history: log your first weigh-in to replace it">Sample</span>';
    return `<p class="note note--sample"><span>${icon('info', 'icon--sm')}</span>`
      + '<span style="flex:1">Sample history: log your first weigh-in to replace it.</span>'
      + '<button type="button" class="btn btn--ghost btn--small" data-action="clear-sample">Clear sample</button></p>';
  }

  // `ico` is kept for call-site compatibility; the redesigned toast is text only.
  function toast(msg, ico) {
    const t = $('#toast');
    t.textContent = msg;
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

  /* ──────────────────────────────────────── shared view helpers */
  const TRAINING_TYPES = ['push', 'pull', 'legs', 'upper'];
  const HYDRATION_CUPS = 6;            // 6 × 500 ml = the 3 L daily target

  /** Current programme week: the number of weeks with a logged weight, at least 1. */
  function planWeek() {
    const logged = state.weightLog.filter(e => typeof e.weight === 'number').length;
    return Math.min(D.status.totalWeeks, Math.max(1, logged));
  }

  function restSeconds(rest) {
    const n = parseFloat(String(rest).replace(',', '.'));
    if (!n) return 0;
    return /min/.test(rest) ? n * 60 : n;
  }
  /** Rough session length: every set takes ~40 s of work plus its rest, plus 10 min warm-up. */
  function sessionMinutes(exercises) {
    const secs = exercises.reduce((t, e) => t + (+e.sets || 1) * (40 + restSeconds(e.rest)), 0);
    return Math.max(15, Math.round((secs / 60 + 10) / 5) * 5);
  }

  function greeting(date = new Date()) {
    const h = date.getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }

  function sentenceCase(s) { return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); }

  /** 'NO DAIRY' → 'No dairy'; '+ CaMgZn · Omega-3' stays as written (only all-caps words are lowered). */
  function tagLabel(tag) {
    const t = tag.split(' ').map(w => (/^[A-Z]{3,}$/.test(w) ? w.toLowerCase() : w)).join(' ');
    return t.replace(/^([^A-Za-z]*)([a-z])/, (m, pre, c) => pre + c.toUpperCase());
  }

  /** ['Chest', 'Shoulders', 'Triceps'] → 'Chest, shoulders and triceps' */
  function sentenceList(items) {
    const words = items.map((w, i) => (i === 0 ? w : w.charAt(0).toLowerCase() + w.slice(1)));
    return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
  }

  function suppSummary(day) {
    const parts = [];
    if (day.supps.includes('milga')) parts.push('Milga with breakfast');
    if (day.supps.includes('iron')) parts.push('iron with vitamin C at 11:00, two hours away from dairy, coffee and tea');
    if (day.supps.includes('d3')) parts.push('vitamin D3 after dinner');
    parts.push('creatine 5 g any time');
    const s = parts.join('; ');
    return s.charAt(0).toUpperCase() + s.slice(1) + '.';
  }

  function weekTiles(activeDay) {
    return `<div class="tiles tiles--7">${D.cycle.map(c => {
      const cls = c.day === activeDay ? 'tile--inverse' : (c.type === 'rest' ? 'tile--rest' : '');
      return `<button type="button" class="tile ${cls}" data-go-day="${c.day}"${c.day === activeDay ? ' aria-current="date"' : ''}>
        <span class="tile__label">Day ${c.day}</span><span class="tile__value">${esc(c.name)}</span></button>`;
    }).join('')}</div>`;
  }

  /** Small ink sparkline of logged weights (falls back to a flat line at the start weight). */
  function weightSparkSVG(w = 220, h = 36) {
    const pts = state.weightLog.filter(e => typeof e.weight === 'number').map(e => e.weight);
    const vals = pts.length > 1 ? pts : [D.client.weight, D.client.weight];
    const min = Math.min(...vals) - 0.2, max = Math.max(...vals) + 0.2;
    const xy = vals.map((v, i) => [
      (i / (vals.length - 1)) * (w - 8) + 4,
      h - 4 - ((v - min) / (max - min)) * (h - 8),
    ]);
    const d = xy.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const last = xy[xy.length - 1];
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Weight trend, ${vals[0].toFixed(1)} to ${vals[vals.length - 1].toFixed(1)} kg">
      <path class="chart__line" d="${d}" vector-effect="non-scaling-stroke"/>
      <circle class="chart__dot" cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3" vector-effect="non-scaling-stroke"/></svg>`;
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
    window.scrollTo({ top: 0 });
    // Screen readers and keyboard users start at the new content, not the old nav link.
    $('#view').focus({ preventScroll: true });
  }

  function handleRoute() {
    const hash = window.location.hash.slice(1) || 'overview';
    if (views[hash]) state.view = hash;
  }



  /* ════════════════════════════════════════ VIEWS ════════════════════════ */
  const views = {

    /* ──────────────────────────────────────── OVERVIEW v4 · compact dense */
    overview() {
      const today = trainTypeOf(state.todayDay);
      const prog = weightProgress();
      const workout = D.workouts[today.type] || { exercises: [] };
      const exercises = workout.exercises;
      const meals = D.meals[today.day] || [];
      const wk = planWeek();
      const remaining = Math.max(0, prog.target - prog.current);
      const isTraining = TRAINING_TYPES.includes(today.type);
      const main = exercises.find(e => e.primary);

      const meta = isTraining
        ? `${exercises.length} exercises · about ${workout.duration || sessionMinutes(exercises)} min${main ? ` · main lift: ${main.name.toLowerCase()} ${main.sets} × ${main.reps}` : ''}`
        : today.type === 'rest' ? 'Recovery day · a 30–45 min walk and mobility' : 'Flexible day · your choice of training and one free meal';

      const stats = [
        { label: 'Calories', value: today.calories.toLocaleString('en-US'), unit: 'kcal', note: `${today.name}-day target` },
        { label: 'Protein', value: today.protein, unit: 'g', note: `Across ${meals.length} meals` },
        { label: 'Body weight', value: prog.current.toFixed(1), unit: 'kg',
          note: remaining > 0 ? `${remaining.toFixed(1)} kg to the ${prog.target} kg goal` : 'Goal reached',
          badge: state.isSample ? sampleNote(true) : '',
          extra: `<div class="spark">${weightSparkSVG()}</div>` },
        { label: 'Programme', value: `Week ${wk}`, unit: `of ${D.status.totalWeeks}`, note: sentenceCase(D.client.goal),
          extra: `<div class="bar" role="presentation"><div class="bar__fill" style="width:${(wk / D.status.totalWeeks) * 100}%"></div></div>` },
      ];

      return html`
        <header class="page-head">
          <div>
            <p class="page-head__context">Week ${wk} · Day ${today.day} of 7</p>
            <h1 class="page-head__title">${greeting()}, ${esc(D.client.name)}</h1>
          </div>
        </header>

        <section class="panel--inverse" aria-label="Today's session">
          <div class="panel__main">
            <p class="panel__kicker">${esc(today.name)}</p>
            <h2 class="panel__title">${esc(sentenceList(today.muscles))}</h2>
            <p class="panel__meta">${esc(meta)}</p>
          </div>
          <button type="button" class="btn btn--light" data-action="open-today">${isTraining ? 'Start workout' : 'Open today'}</button>
        </section>

        <section class="grid" aria-label="Today's targets">
          ${stats.map(s => html`
            <div class="card stat span-3">
              <p class="stat__label">${s.label}${s.badge || ''}</p>
              <p class="stat__value">${s.value}<span class="stat__unit">${s.unit}</span></p>
              ${s.extra || ''}
              <p class="stat__note">${esc(s.note)}</p>
            </div>`)}
        </section>

        <div class="grid">
          <section class="card span-6" aria-labelledby="ov-workout">
            <div class="card__head">
              <h2 class="card__title" id="ov-workout">Workout</h2>
              ${exercises.length ? `<button type="button" class="card__link" data-action="open-training">See all ${exercises.length}${icon('chevron-right', 'icon--sm')}</button>` : ''}
            </div>
            <ul class="rows">
              ${exercises.slice(0, 5).map(e => html`
                <li class="row row--no-lead">
                  <div class="row__main">
                    <span class="row__title">${esc(e.name)}</span>
                    <span class="row__sub">${esc(e.cue)}</span>
                  </div>
                  <span class="row__trail">${e.sets} × ${esc(e.reps)}</span>
                </li>`)}
            </ul>
          </section>

          <section class="card span-6" aria-labelledby="ov-meals">
            <div class="card__head">
              <h2 class="card__title" id="ov-meals">Meals</h2>
              <span class="card__meta">${today.calories.toLocaleString('en-US')} kcal</span>
            </div>
            <ul class="rows">
              ${meals.map(m => html`
                <li class="row">
                  <span class="row__lead">${esc(m.time)}</span>
                  <div class="row__main">
                    <span class="row__title">${esc(m.name)}</span>
                    <span class="row__sub">${m.protein} g protein</span>
                  </div>
                  <span class="row__trail">${m.calories} kcal</span>
                </li>`)}
            </ul>
            <p class="note">${icon('pill', 'icon--sm')}<span>${esc(suppSummary(today))}</span></p>
          </section>
        </div>

        <section class="card" aria-labelledby="ov-week">
          <h2 class="card__title" id="ov-week">This week</h2>
          ${weekTiles(today.day)}
        </section>
      `;
    },

    /* ──────────────────────────────────────── TODAY */
    today() {
      const today = trainTypeOf(state.todayDay);
      const meals = D.meals[today.day] || [];
      const workout = D.workouts[today.type] || { exercises: [] };
      const exercises = workout.exercises;
      const isTraining = TRAINING_TYPES.includes(today.type);
      const done = exercises.filter((_, i) => state.exDone[`${today.type}-${i}`]).length;
      const checklist = todayChecklist();
      const checked = checklist.filter(t => state.todos[`d${today.day}-${t.id}`]).length;

      return html`
        <header class="page-head">
          <div>
            <p class="page-head__context">Day ${today.day} of 7 · ${today.calories.toLocaleString('en-US')} kcal · ${today.protein} g protein</p>
            <h1 class="page-head__title">Today</h1>
          </div>
        </header>

        <section class="panel--inverse" aria-label="Session progress">
          <div class="panel__main">
            <p class="panel__kicker">${esc(today.name)}</p>
            <h2 class="panel__title">${esc(sentenceList(today.muscles))}</h2>
            <p class="panel__meta">${isTraining ? `${exercises.length} exercises · about ${workout.duration || sessionMinutes(exercises)} min` : 'No lifting today. Walk, stretch and eat to plan.'}</p>
          </div>
          ${exercises.length ? html`
            <div class="panel__side" style="min-width:220px">
              <p class="panel__figure" aria-live="polite">${done} of ${exercises.length}<small>done</small></p>
              <div class="bar bar--inverse" style="width:100%"><div class="bar__fill" style="width:${(done / exercises.length) * 100}%"></div></div>
            </div>` : ''}
        </section>

        <div class="grid">
          <section class="card span-7" aria-labelledby="td-workout">
            <div class="card__head">
              <h2 class="card__title" id="td-workout">${isTraining ? 'Workout' : 'Recovery'}</h2>
              ${isTraining ? `<button type="button" class="card__link" data-action="open-training">Form and cues${icon('chevron-right', 'icon--sm')}</button>` : ''}
            </div>
            <div class="rows">
              ${exercises.map((ex, i) => {
                const key = `${today.type}-${i}`;
                return html`
                  <label class="check">
                    <input type="checkbox" data-toggle-done="${key}" ${state.exDone[key] ? 'checked' : ''}>
                    <span class="row__main">
                      <span class="row__title">${esc(ex.name)}</span>
                      <span class="row__sub">${esc(ex.group)} · rest ${esc(ex.rest)}</span>
                    </span>
                    <span class="row__trail">${ex.sets} × ${esc(ex.reps)}</span>
                  </label>`;
              })}
            </div>
          </section>

          <section class="card span-5" aria-labelledby="td-check">
            <div class="card__head">
              <h2 class="card__title" id="td-check">Checklist</h2>
              <span class="card__meta">${checked} of ${checklist.length}</span>
            </div>
            <div class="rows">
              ${checklist.map(t => {
                const key = `d${today.day}-${t.id}`;
                return html`
                  <label class="check">
                    <input type="checkbox" data-todo="${key}" ${state.todos[key] ? 'checked' : ''}>
                    <span class="row__main">
                      <span class="row__title">${esc(t.label)}</span>
                      <span class="row__sub">${esc(t.sub)}</span>
                    </span>
                    <span></span>
                  </label>`;
              })}
            </div>
          </section>
        </div>

        <div class="grid">
          <section class="card span-7" aria-labelledby="td-meals">
            <div class="card__head">
              <h2 class="card__title" id="td-meals">Meals</h2>
              <button type="button" class="card__link" data-action="open-nutrition">Full menu${icon('chevron-right', 'icon--sm')}</button>
            </div>
            <ul class="rows">
              ${meals.map(m => html`
                <li class="row">
                  <span class="row__lead">${esc(m.time)}</span>
                  <div class="row__main">
                    <span class="row__title">${esc(m.name)}</span>
                    <span class="row__sub">${esc(m.foods.map(f => f.nm).slice(0, 3).join(', '))}${m.foods.length > 3 ? ` and ${m.foods.length - 3} more` : ''}</span>
                  </div>
                  <span class="row__trail">${m.calories} kcal</span>
                </li>`)}
            </ul>
          </section>

          <section class="card span-5" aria-labelledby="td-supps">
            <h2 class="card__title" id="td-supps">Supplements</h2>
            <ul class="rows">
              ${todaySupps().map(s => html`
                <li class="row">
                  <span class="row__lead">${esc(s.time.split(' ')[0])}</span>
                  <div class="row__main">
                    <span class="row__title">${esc(s.name)}</span>
                    <span class="row__sub">${esc(s.dose)}</span>
                  </div>
                  <span></span>
                </li>`)}
            </ul>
            ${today.supps.includes('iron') ? `<p class="note note--warn">${icon('alert', 'icon--sm')}<span>Iron day. Keep dairy, coffee and tea two hours away from the 11:00 dose.</span></p>` : ''}
          </section>
        </div>
      `;
    },

    /* ──────────────────────────────────────── TRAINING */
    training() {
      const types = ['push', 'pull', 'legs', 'upper', 'rest'];
      const wk = types.includes(state.activeWorkout) ? state.activeWorkout : 'push';
      const workout = D.workouts[wk];
      const exercises = workout.exercises;
      const done = exercises.filter((_, i) => state.exDone[`${wk}-${i}`]).length;
      const minutes = workout.duration || sessionMinutes(exercises);

      return html`
        <header class="page-head">
          <div>
            <p class="page-head__context">Four-day split · ${esc(sentenceCase(D.client.goal))}</p>
            <h1 class="page-head__title">Training</h1>
          </div>
          <div class="page-head__actions">
            <button type="button" class="btn btn--ghost btn--small" data-action="export-pdf-training-today">${icon('download', 'icon--sm')}This workout</button>
            <button type="button" class="btn btn--ghost btn--small" data-action="export-pdf-training-week">${icon('download', 'icon--sm')}Full plan</button>
          </div>
        </header>

        <div class="seg" role="group" aria-label="Workout">
          ${types.map(t => `<button type="button" class="seg__btn" data-workout="${t}" aria-pressed="${String(t === wk)}">${sentenceCase(t)}</button>`)}
        </div>

        <section class="card" aria-labelledby="tr-title">
          <div class="card__head">
            <div>
              <h2 class="card__title" id="tr-title">${esc(sentenceCase(wk))} · ${esc(sentenceList(workout.muscles))}</h2>
              <p class="card__meta">${exercises.length} exercises · about ${minutes} min</p>
            </div>
            <span class="card__meta" aria-live="polite">${done} of ${exercises.length} done</span>
          </div>
          <div class="bar"><div class="bar__fill" style="width:${exercises.length ? (done / exercises.length) * 100 : 0}%"></div></div>
        </section>

        <div class="stack">
          ${exercises.map((ex, i) => exerciseCard(ex, wk, i))}
        </div>
      `;
    },

    /* ──────────────────────────────────────── NUTRITION v2 */
    nutrition() {
      const day = state.selectedDay;
      const dayMeta = trainTypeOf(day);
      const meals = D.meals[day] || [];
      const kcal = dayMeta.calories;
      const protein = dayMeta.protein;
      const fats = D.targets.fats;
      const carbs = Math.round((kcal - protein * 4 - fats * 9) / 4);
      const cups = Math.min(HYDRATION_CUPS, state.hydration[day] || 0);
      const litres = (cups * 0.5).toFixed(1);

      return html`
        <header class="page-head">
          <div>
            <p class="page-head__context">Seven-day rotation · ${meals.length} meals a day</p>
            <h1 class="page-head__title">Nutrition</h1>
          </div>
          <div class="page-head__actions">
            <button type="button" class="btn btn--ghost btn--small" data-action="export-pdf-nutrition-today">${icon('download', 'icon--sm')}This day</button>
            <button type="button" class="btn btn--ghost btn--small" data-action="export-pdf-nutrition-week">${icon('download', 'icon--sm')}Full week</button>
          </div>
        </header>

        <div class="seg" role="group" aria-label="Day">
          ${D.cycle.map(c => `<button type="button" class="seg__btn" data-day-pick="${c.day}" aria-pressed="${String(c.day === day)}">Day ${c.day}<span class="seg__sub"> · ${esc(c.name)}</span></button>`)}
        </div>

        <section class="panel--inverse" aria-label="Day ${day} totals">
          <div class="panel__main">
            <p class="panel__kicker">Day ${day} · ${esc(dayMeta.name)}</p>
            <p class="panel__figure">${kcal.toLocaleString('en-US')}<small>kcal</small></p>
            <p class="panel__meta">${protein} g protein · ${carbs} g carbs · ${fats} g fat</p>
          </div>
        </section>

        <div class="grid">
          <section class="card span-7" aria-labelledby="nu-meals">
            <h2 class="card__title" id="nu-meals">Meals</h2>
            <div class="rows">
              ${meals.map((m, i) => {
                const key = `d${day}-m${i}`;
                const open = state.expandedMeals.has(key);
                return html`
                  <div class="meal" data-meal="${key}">
                    <button type="button" class="disclosure meal__toggle" data-meal-toggle="${key}" aria-expanded="${String(open)}" aria-controls="meal-${key}">
                      <span class="row__lead">${esc(m.time)}</span>
                      <span class="row__main">
                        <span class="row__title">${esc(m.name)}${m.tag ? ` <span class="tag">${esc(tagLabel(m.tag))}</span>` : ''}</span>
                        <span class="row__sub">${m.protein} g protein · ${esc(m.foods.map(f => f.nm).slice(0, 3).join(', '))}${m.foods.length > 3 ? '…' : ''}</span>
                      </span>
                      <span class="row__trail">${m.calories} kcal</span>
                      ${icon('chevron-down', 'icon-chevron')}
                    </button>
                    <div class="meal__body" id="meal-${key}"${open ? '' : ' hidden'}>
                      <ul class="meal__foods">
                        ${m.foods.map(f => `<li><span>${esc(f.nm)}</span><span class="muted">${esc(f.qty)}</span></li>`)}
                      </ul>
                      ${m.notes ? `<p class="note">${icon('info', 'icon--sm')}<span>${esc(m.notes)}</span></p>` : ''}
                    </div>
                  </div>`;
              })}
            </div>
          </section>

          <div class="stack span-5">
            <section class="card" aria-labelledby="nu-macros">
              <h2 class="card__title" id="nu-macros">Against daily targets</h2>
              ${macroBar('Calories', kcal, D.targets.calories, 'kcal')}
              ${macroBar('Protein', protein, D.targets.protein, 'g')}
              ${macroBar('Carbs', carbs, D.targets.carbs, 'g')}
              ${macroBar('Fat', fats, D.targets.fats, 'g')}
            </section>

            <section class="card" aria-labelledby="nu-water">
              <div class="card__head">
                <h2 class="card__title" id="nu-water">Water</h2>
                <span class="card__meta" aria-live="polite">${litres} of ${D.targets.water} L</span>
              </div>
              <div class="cups" role="group" aria-label="Glasses of water, 500 ml each">
                ${Array.from({ length: HYDRATION_CUPS }, (_, i) => `<button type="button" class="cup" data-cup="${day}-${i + 1}" aria-pressed="${String(i < cups)}" aria-label="Glass ${i + 1}, 500 ml">${icon('droplet')}</button>`)}
              </div>
              <p class="stat__note">Tap a glass to log it. Add 0.5 L on training days.</p>
            </section>
          </div>
        </div>
      `;
    },

    /* ──────────────────────────────────────── SUPPLEMENTS v2 */
    supplements() {
      const day = state.selectedDay;
      const dayMeta = trainTypeOf(day);
      const has = s => dayMeta.supps.includes(s);
      // Windows and items that apply to the selected day.
      const windows = D.supplementsTimeline
        .filter(w => w.when !== 'midday' || has('iron'))
        .map(w => ({
          ...w,
          items: w.items.filter(it => (it.tag !== 'milga' || has('milga')) && (it.tag !== 'd3' || has('d3'))),
        }))
        .filter(w => w.items.length);

      return html`
        <header class="page-head">
          <div>
            <p class="page-head__context">Timed so nothing blocks anything else</p>
            <h1 class="page-head__title">Supplements</h1>
          </div>
        </header>

        <div class="seg" role="group" aria-label="Day">
          ${D.cycle.map(c => `<button type="button" class="seg__btn" data-day-pick="${c.day}" aria-pressed="${String(c.day === day)}">Day ${c.day}<span class="seg__sub"> · ${esc(c.name)}</span></button>`)}
        </div>

        <p class="note${has('iron') ? ' note--warn' : ''}">${icon(has('iron') ? 'alert' : 'clock', 'icon--sm')}<span>${has('iron')
          ? 'Iron day: skip the morning coffee. Have coffee or tea after 14:00, at least 3 hours after the 11:00 iron dose.'
          : 'Coffee or tea around 09:30, two hours after breakfast. Keep it away from meals and the calcium dose.'}</span></p>

        <div class="grid">
          <section class="card span-7" aria-labelledby="su-day">
            <div class="card__head">
              <h2 class="card__title" id="su-day">Day ${day} schedule</h2>
              <span class="card__meta">${windows.reduce((n, w) => n + w.items.length, 0)} doses</span>
            </div>
            <ol class="timeline">
              ${windows.map(w => html`
                <li class="timeline__window">
                  <p class="timeline__time">${esc(w.time)}</p>
                  <div class="timeline__body">
                    <h3 class="row__title">${esc(w.name)}</h3>
                    <ul class="rows">
                      ${w.items.map(it => html`
                        <li class="row row--no-lead">
                          <div class="row__main">
                            <span class="row__title">${esc(it.nm)}</span>
                            <span class="row__sub">${esc(it.every)}</span>
                          </div>
                          <span class="row__trail">${esc(it.dose)}</span>
                        </li>`)}
                    </ul>
                    ${w.note ? `<p class="row__sub">${esc(w.note)}</p>` : ''}
                  </div>
                </li>`)}
            </ol>
          </section>

          <div class="stack span-5">
            <section class="card" aria-labelledby="su-limits">
              <h2 class="card__title" id="su-limits">Safety limits</h2>
              ${D.safetyFlags.map(f => html`
                <div class="note note--warn">${icon('alert', 'icon--sm')}
                  <span><strong>${esc(f.title)}.</strong> ${esc(f.body)}</span></div>`)}
            </section>

            <section class="card" aria-labelledby="su-iron">
              <h2 class="card__title" id="su-iron">Keep away from iron</h2>
              <p class="row__sub">Two hours either side of the dose. Take it with vitamin C instead.</p>
              <ul class="cluster">
                ${D.avoidWithIron.map(a => `<li class="tag">${esc(a.nm)}</li>`)}
              </ul>
            </section>
          </div>
        </div>
      `;
    },

    /* ──────────────────────────────────────── PROGRESS v2 */
    progress() {
      const logged = state.weightLog.filter(e => typeof e.weight === 'number').sort((a, b) => a.week - b.week);
      const prog = weightProgress();
      const rate = gainRate(logged);
      const band = rate == null ? null : rate < D.targets.weeklyGain.min ? 'slow' : rate > D.targets.weeklyGain.max ? 'fast' : 'ok';
      const gained = prog.current - prog.start;
      const remaining = Math.max(0, prog.target - prog.current);
      const planRate = (D.targets.weeklyGain.min + D.targets.weeklyGain.max) / 2;
      const weeksLeft = Math.ceil(remaining / (rate > 0 ? rate : planRate));
      const eta = new Date();
      eta.setDate(eta.getDate() + weeksLeft * 7);
      const etaStr = eta.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      const guide = [
        { key: 'slow', title: 'Too slow', range: `Under ${D.targets.weeklyGain.min} kg a week`, action: 'Add 200 kcal a day: a banana and a tablespoon of olive oil.' },
        { key: 'ok', title: 'On track', range: `${D.targets.weeklyGain.min}–${D.targets.weeklyGain.max} kg a week`, action: 'Change nothing. Keep training and eating to plan.' },
        { key: 'fast', title: 'Too fast', range: `Over ${D.targets.weeklyGain.max} kg a week`, action: 'Remove 200 kcal a day: one portion of rice or peanut butter.' },
      ];

      return html`
        <header class="page-head">
          <div>
            <p class="page-head__context">Weekly weigh-ins · goal ${prog.target} kg</p>
            <h1 class="page-head__title">Progress</h1>
          </div>
          <div class="page-head__actions">
            <button type="button" class="btn btn--ghost btn--small" data-action="export-progress">${icon('download', 'icon--sm')}Export CSV</button>
            <button type="button" class="btn btn--primary btn--small" data-action="log-weight">${icon('plus', 'icon--sm')}Log weight</button>
          </div>
        </header>

        ${state.isSample ? sampleNote() : ''}

        <section class="panel--inverse" aria-label="Weight summary">
          <div class="panel__main">
            <p class="panel__kicker">Current weight</p>
            <p class="panel__figure">${prog.current.toFixed(1)}<small>kg</small></p>
            <p class="panel__meta">${gained >= 0 ? '+' : '−'}${Math.abs(gained).toFixed(1)} kg since the start · ${remaining.toFixed(1)} kg to go${remaining > 0 ? ` · at this rate, ${etaStr}` : ''}</p>
          </div>
          <div class="panel__side" style="min-width:240px">
            <p class="panel__meta">${prog.start} kg → ${prog.target} kg</p>
            <div class="bar bar--inverse" style="width:100%"><div class="bar__fill" style="width:${prog.pct}%"></div></div>
          </div>
        </section>

        <div class="grid">
          <section class="card span-8" aria-labelledby="pr-chart">
            <div class="card__head">
              <h2 class="card__title" id="pr-chart">Weight</h2>
              <span class="card__meta">${rate == null ? 'Log two weeks to see your rate' : `${rate.toFixed(2)} kg a week`}</span>
            </div>
            ${weightChartSVG(logged)}
            <p class="chart-key"><span class="chart-key__line"></span>Logged <span class="chart-key__line chart-key__line--plan"></span>Plan, ${planRate.toFixed(2)} kg a week</p>
          </section>

          <section class="card span-4" aria-labelledby="pr-log">
            <h2 class="card__title" id="pr-log">Weigh-ins</h2>
            ${logged.length ? html`
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th scope="col">Week</th><th scope="col">Date</th><th scope="col">kg</th><th scope="col">Change</th></tr></thead>
                  <tbody>
                    ${logged.map((e, i) => {
                      const d = i ? e.weight - logged[i - 1].weight : null;
                      return `<tr data-testid="weight-row"><td>${e.week}</td><td>${esc(shortDate(e.date))}</td><td>${e.weight.toFixed(1)}</td><td class="muted">${d == null ? '—' : `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`}</td></tr>`;
                    })}
                  </tbody>
                </table>
              </div>` : '<p class="row__sub">No weigh-ins yet. Weigh yourself once a week, same day, same time, before breakfast.</p>'}
          </section>
        </div>

        <section aria-labelledby="pr-guide" class="stack">
          <h2 class="card__title" id="pr-guide">What to change</h2>
          <div class="grid">
            ${guide.map(g => html`
              <div class="card span-4${g.key === band ? ' card--current' : ''}">
                <div class="card__head">
                  <h3 class="card__title">${g.title}</h3>
                  ${g.key === band ? '<span class="tag tag--ink">You are here</span>' : ''}
                </div>
                <p class="stat__note">${esc(g.range)}</p>
                <p>${esc(g.action)}</p>
              </div>`)}
          </div>
        </section>
      `;
    },

    /* ──────────────────────────────────────── SWAPS */
    swaps() {
      const pairs = [
        ['Iron + vitamin C', 'Orange, lemon or guava with foul: 2–4× more iron absorbed.'],
        ['Vitamin D3 + fat', 'Eggs or olive oil at dinner. D3 is fat-soluble.'],
        ['Olive oil + raw vegetables', 'Helps absorb vitamins A and K from greens.'],
        ['Creatine + carbs', 'Banana, oats or dates. The insulin response helps uptake.'],
      ];
      return html`
        <header class="page-head">
          <div>
            <p class="page-head__context">Same macros, different food</p>
            <h1 class="page-head__title">Food swaps</h1>
          </div>
        </header>

        <div class="grid">
          ${D.swaps.map(s => html`
            <section class="card span-6" aria-labelledby="sw-${s.group}">
              <div class="card__head">
                <h2 class="card__title" id="sw-${s.group}">${esc(s.label)}</h2>
                <span class="card__meta">${esc(s.qty)}</span>
              </div>
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th scope="col" class="sticky">Food</th><th scope="col">Equal amount</th></tr></thead>
                  <tbody>
                    ${s.items.map(it => `<tr><th scope="row" class="sticky">${esc(it.nm)}</th><td>${esc(it.meta)}</td></tr>`)}
                  </tbody>
                </table>
              </div>
            </section>`)}
        </div>

        <section class="card" aria-labelledby="sw-pairs">
          <h2 class="card__title" id="sw-pairs">Pairings that help absorption</h2>
          <div class="tiles tiles--4">
            ${pairs.map(([t, d]) => `<div class="tile"><span class="tile__value">${esc(t)}</span><span class="row__sub">${esc(d)}</span></div>`)}
          </div>
        </section>
      `;
    },

  };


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


  /** Four weeks of sample weigh-ins, inside the plan's 0.25–0.40 kg/week range.
   *  Dated 28, 21, 14 and 7 days before `today`. Never written to storage. */
  function seedWeightLog(today) {
    const weights = [61.0, 61.3, 61.7, 62.0];
    return weights.map((weight, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - 7 * (weights.length - i));
      return { week: i + 1, date: d.toISOString().slice(0, 10), weight, note: '', sample: true };
    });
  }




  // Back-compat alias (some other callers may still reference it)

  /* ──────────────────────────────────────── render */
  /** Average weekly change between the first and last logged weigh-in, or null with fewer than two. */
  function gainRate(logged) {
    if (logged.length < 2) return null;
    const a = logged[0], b = logged[logged.length - 1];
    return b.week > a.week ? (b.weight - a.weight) / (b.week - a.week) : null;
  }

  function shortDate(iso) {
    const d = new Date(iso + 'T00:00:00');
    return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  /** Line chart of logged weights (ink) against the plan's midpoint rate (dashed). */
  function weightChartSVG(logged) {
    const W = 640, H = 240, L = 36, R = 12, T = 12, B = 28;
    const start = D.client.weight, target = D.client.targetWeight;
    const planRate = (D.targets.weeklyGain.min + D.targets.weeklyGain.max) / 2;
    const lastWk = logged.length ? logged[logged.length - 1].week : 0;
    const weeks = Math.max(12, lastWk + 4);
    const plan = w => start + planRate * w;
    const vals = [start, plan(weeks), ...logged.map(e => e.weight)];
    const lo = Math.floor(Math.min(...vals) - 0.5), hi = Math.ceil(Math.max(...vals) + 0.5);
    const x = w => L + (w / weeks) * (W - L - R);
    const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const step = Math.max(1, Math.ceil((hi - lo) / 4));
    let grid = '';
    for (let v = lo; v <= hi; v += step) {
      grid += `<line class="chart__grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    }
    for (let w = 0; w <= weeks; w += 4) grid += `<text x="${x(w)}" y="${H - 8}" text-anchor="middle">${w ? `Wk ${w}` : 'Start'}</text>`;
    const pts = logged.map(e => [e.week, e.weight]);
    const line = pts.map(([w, v], i) => `${i ? 'L' : 'M'}${x(w).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    const label = logged.length
      ? `Weight from ${start.toFixed(1)} kg to ${logged[logged.length - 1].weight.toFixed(1)} kg over ${lastWk} weeks; target ${target} kg`
      : `No weigh-ins yet; start ${start.toFixed(1)} kg, target ${target} kg`;
    return `<svg class="chart chart--weight" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
      ${grid}
      <line class="chart__target" x1="${x(0)}" y1="${y(start)}" x2="${x(weeks)}" y2="${y(plan(weeks))}"/>
      ${logged.length ? `<path class="chart__line" d="${line}"/>` : ''}
      ${pts.map(([w, v]) => `<circle class="chart__dot" cx="${x(w).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5"/>`).join('')}
    </svg>`;
  }

  function render() {
    const view = document.getElementById('view');
    const changed = view.dataset.current !== state.view;
    view.innerHTML = views[state.view]();
    view.dataset.current = state.view;
    $$('.nav__item, .tabbar__item, .sheet__item').forEach(a => {
      if (a.dataset.view === state.view) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const inSheet = ['supplements', 'swaps'].includes(state.view);
    $('#moreBtn').toggleAttribute('aria-current', inSheet);
    if (changed) {
      view.classList.remove('is-entering');
      void view.offsetWidth;
      view.classList.add('is-entering');
    }
    save();
  }

  /* ──────────────────────────────────────── event bindings (delegation) */
  function bindGlobal() {
    document.querySelector('.app').addEventListener('click', e => {
      const a = e.target.closest('.nav__item, .tabbar__item[data-view], .sheet__item, .brand');
      if (!a) return;
      e.preventDefault();
      setMoreSheet(false);
      go(a.dataset.view);
    });
    $('#moreBtn').addEventListener('click', () => setMoreSheet($('#moreSheet').hidden));
    $('#modalClose').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', e => {
      if (e.target.id === 'modal') closeModal();
    });
    window.addEventListener('hashchange', () => { handleRoute(); render(); });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!$('#modal').hidden) closeModal();
      else if (!$('#moreSheet').hidden) { setMoreSheet(false); $('#moreBtn').focus(); }
    });

    /* ─── view-level delegated handlers — registered ONCE on #view */
    const root = $('#view');

    root.addEventListener('click', onViewClick);
    root.addEventListener('change', onViewChange);
  }

  /** Re-render the view and put keyboard focus back on the control that was used. */
  function renderKeep(selector) {
    render();
    const el = selector && $(`#view ${selector}`);
    if (el) el.focus({ preventScroll: true });
  }

  function onViewClick(e) {
    // Checkbox ticks are handled in onViewChange.
    if (e.target.closest('input[type="checkbox"]')) return;

    const ext = e.target.closest('[data-toggle-ex]');
    if (ext) {
      const k = ext.dataset.toggleEx;
      if (state.expandedEx.has(k)) state.expandedEx.delete(k); else state.expandedEx.add(k);
      return renderKeep(`[data-toggle-ex="${k}"]`);
    }
    const mt = e.target.closest('[data-meal-toggle]');
    if (mt) {
      const k = mt.dataset.mealToggle;
      if (state.expandedMeals.has(k)) state.expandedMeals.delete(k); else state.expandedMeals.add(k);
      return renderKeep(`[data-meal-toggle="${k}"]`);
    }
    // Hydration: tapping a cup fills to that level; tapping the top filled cup empties it.
    const cup = e.target.closest('[data-cup]');
    if (cup) {
      const [d, i] = cup.dataset.cup.split('-').map(Number);
      state.hydration[d] = (state.hydration[d] || 0) >= i ? i - 1 : i;
      return renderKeep(`[data-cup="${cup.dataset.cup}"]`);
    }
    const cupAdd = e.target.closest('[data-cup-add]');
    if (cupAdd) {
      const d = +cupAdd.dataset.cupAdd;
      state.hydration[d] = Math.min(HYDRATION_CUPS, (state.hydration[d] || 0) + 1);
      return renderKeep(`[data-cup-add="${d}"]`);
    }
    const dp = e.target.closest('[data-day-pick]');
    if (dp) {
      state.selectedDay = +dp.dataset.dayPick;
      return renderKeep(`[data-day-pick="${dp.dataset.dayPick}"]`);
    }
    const wt = e.target.closest('[data-workout]');
    if (wt) {
      state.activeWorkout = wt.dataset.workout;
      return renderKeep(`[data-workout="${wt.dataset.workout}"]`);
    }
    const goDay = e.target.closest('[data-go-day]');
    if (goDay) {
      const day = +goDay.dataset.goDay;
      state.todayDay = day;
      state.selectedDay = day;
      const t = trainTypeOf(day);
      if (TRAINING_TYPES.includes(t.type)) state.activeWorkout = t.type;
      go('today');
      return;
    }
    const navTo = e.target.closest('[data-view]');
    if (navTo && views[navTo.dataset.view]) { go(navTo.dataset.view); return; }

    const act = e.target.closest('[data-action]');
    if (!act) return;
    const actions = {
      'open-today': () => go('today'),
      'open-training': () => go('training'),
      'open-nutrition': () => go('nutrition'),
      'log-weight': () => openWeightModal(e),
      'clear-sample': () => clearSample(),
      'export-progress': () => exportProgressCSV(),
      'export-pdf-training-today': () => exportPlanPDF('training', 'today'),
      'export-pdf-training-week': () => exportPlanPDF('training', 'week'),
      'export-pdf-nutrition-today': () => exportPlanPDF('nutrition', 'today'),
      'export-pdf-nutrition-week': () => exportPlanPDF('nutrition', 'week'),
    };
    if (actions[act.dataset.action]) actions[act.dataset.action]();
  }

  function onViewChange(e) {
    const box = e.target.closest('input[type="checkbox"][data-todo], input[type="checkbox"][data-toggle-done]');
    if (box) {
      const isTodo = 'todo' in box.dataset;
      const key = isTodo ? box.dataset.todo : box.dataset.toggleDone;
      (isTodo ? state.todos : state.exDone)[key] = box.checked;
      render();
      const again = $(`#view [data-${isTodo ? 'todo' : 'toggle-done'}="${key}"]`);
      if (again) again.focus({ preventScroll: true });
      return;
    }
    const inp = e.target.closest('[data-log]');
    if (!inp) return;
    const [wkStr, field] = inp.dataset.log.split('-');
    const wk = +wkStr;
    clearSample({ rerender: false });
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
  /** The complete printable HTML document for a plan. Pure: no side effects. */
  function buildPrintDocument(kind, scope) {
    const isToday = scope === 'today';
    const today = new Date().toISOString().slice(0, 10);
    let body, scopeLabel;
    if (kind === 'training') {
      const keys = isToday ? [state.activeWorkout] : ['push', 'pull', 'legs', 'upper', 'rest', 'flex'];
      body = buildTrainingPrintHTML(keys);
      scopeLabel = isToday ? `${sentenceCase(state.activeWorkout)} day` : 'Full week';
    } else {
      const days = isToday ? [state.selectedDay] : [1, 2, 3, 4, 5, 6, 7];
      body = buildNutritionPrintHTML(days);
      scopeLabel = isToday ? `Day ${state.selectedDay} · ${trainTypeOf(state.selectedDay).name}` : 'Full week';
    }
    const plan = kind === 'training' ? 'Training plan' : 'Nutrition plan';
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(`Prime · ${D.client.name} · ${plan}`)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap">
<style>${printStylesheet()}</style>
</head>
<body>
<header class="p-cover">
  <div class="p-brand"><span class="p-mark">P</span><span class="p-name">Prime</span></div>
  <dl class="p-meta">
    <div><dt>Plan</dt><dd>${esc(plan)} · ${esc(scopeLabel)}</dd></div>
    <div><dt>For</dt><dd>${esc(D.client.name)} · ${esc(sentenceCase(D.client.goal))}</dd></div>
    <div><dt>Printed</dt><dd>${esc(today)}</dd></div>
  </dl>
</header>
${body}
<footer class="p-foot">Prime · ${esc(D.client.name)} · ${esc(today)}</footer>
<script>
  (function () {
    function waitForImages() {
      return Promise.all(Array.from(document.images).map(function (img) {
        if (img.complete && img.naturalWidth) return Promise.resolve();
        return new Promise(function (r) {
          var done = false;
          function finish() { if (!done) { done = true; r(); } }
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
  }

  function exportPlanPDF(kind, scope) {
    const w = window.open('', '_blank', 'width=900,height=1100');
    if (!w) { toast('Allow pop-ups for this page to export a PDF.'); return; }
    w.document.open();
    w.document.write(buildPrintDocument(kind, scope));
    w.document.close();
    toast('Choose "Save as PDF" in the print dialog.');
  }

  function buildTrainingPrintHTML(keys) {
    const sections = keys.map(key => {
      const w = D.workouts[key];
      if (!w) return '';
      const exHTML = w.exercises.length
        ? w.exercises.map(ex => html`
            <article class="p-item${ex.image ? ' p-item--img' : ''}">
              <div>
                <h3>${esc(ex.name)}${ex.primary ? ' <span class="p-tag">Main lift</span>' : ''}</h3>
                <p class="p-spec">${ex.sets} × ${esc(ex.reps)} · rest ${esc(ex.rest)} · tempo ${esc(ex.tempo)} · RIR ${esc(ex.rir)} · ${esc(ex.group || '')}</p>
                ${ex.cue ? `<p><b>Cue.</b> ${esc(ex.cue)}</p>` : ''}
                ${ex.form ? `<p><b>Form.</b> ${esc(ex.form)}</p>` : ''}
              </div>
              ${ex.image ? `<img src="${exImage(ex.image, 0)}" alt="${esc(ex.name)}, start position">` : ''}
            </article>`)
        : '<p class="p-empty">Free choice: light cardio, mobility or a sport you enjoy.</p>';
      return html`
        <section class="p-section">
          <div class="p-sec-head">
            <h2>${esc(sentenceCase(key))} · ${esc(sentenceList(w.muscles || []))}</h2>
            <p>${w.exercises.length} exercises · ${w.duration} min</p>
          </div>
          ${exHTML}
        </section>`;
    }).join('');
    return `<main class="p-main">${sections}</main>`;
  }

  function buildNutritionPrintHTML(days) {
    const sections = D.cycle.filter(c => days.includes(c.day)).map(c => {
      const meals = D.meals[c.day] || [];
      return html`
        <section class="p-section">
          <div class="p-sec-head">
            <h2>Day ${c.day} · ${esc(c.name)}</h2>
            <p>${c.calories.toLocaleString('en-US')} kcal · ${c.protein} g protein</p>
          </div>
          ${meals.map(m => html`
            <article class="p-item">
              <div>
                <h3><span class="p-time">${esc(m.time)}</span><span>${esc(m.name)}</span>${m.tag ? ` <span class="p-tag">${esc(tagLabel(m.tag))}</span>` : ''}<span class="p-right">${m.calories} kcal · ${m.protein} g</span></h3>
                <ul class="p-foods">${m.foods.map(f => `<li>${esc(f.nm)} <span>${esc(f.qty)}</span></li>`)}</ul>
                ${m.notes ? `<p class="p-note">${esc(m.notes)}</p>` : ''}
              </div>
            </article>`)}
        </section>`;
    }).join('');
    const targets = days.length === 1 ? '' : `
      <section class="p-section p-targets">
        <h2>Daily targets</h2>
        <dl>
          <div><dt>Calories</dt><dd>${D.targets.calories.toLocaleString('en-US')} kcal</dd></div>
          <div><dt>Protein</dt><dd>${D.targets.protein} g</dd></div>
          <div><dt>Carbs</dt><dd>${D.targets.carbs} g</dd></div>
          <div><dt>Fat</dt><dd>${D.targets.fats} g</dd></div>
          <div><dt>Fibre</dt><dd>${D.targets.fibre} g</dd></div>
          <div><dt>Water</dt><dd>${D.targets.water} L</dd></div>
        </dl>
      </section>`;
    return `<main class="p-main">${targets}${sections}</main>`;
  }

  function printStylesheet() {
    return `
      * { box-sizing: border-box; }
      html, body { margin: 0; background: #fff; color: #1D1D1F; font: 400 11px/1.5 'Inter', system-ui, sans-serif; }
      h2, h3, p, dl, dd, ul { margin: 0; }
      h2 { font-size: 16px; font-weight: 700; letter-spacing: -0.01em; }
      h3 { font-size: 12px; font-weight: 600; display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
      b { font-weight: 600; }
      .p-cover { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 12px; border-bottom: 1.5px solid #1D1D1F; }
      .p-brand { display: flex; align-items: center; gap: 8px; }
      .p-mark { width: 24px; height: 24px; border-radius: 7px; background: #1D1D1F; color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 12px; }
      .p-name { font-size: 16px; font-weight: 600; }
      .p-meta { display: flex; gap: 20px; font-size: 10px; }
      .p-meta dt { color: #6B6B70; }
      .p-meta dd { font-weight: 600; }
      .p-main { padding-top: 14px; }
      .p-section { padding: 12px 0; border-bottom: 1px solid #ECECEA; }
      .p-section:last-child { border-bottom: 0; }
      .p-sec-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 8px; }
      .p-sec-head p { color: #6B6B70; }
      .p-item { padding: 8px 0; border-top: 1px solid #ECECEA; break-inside: avoid; page-break-inside: avoid; }
      .p-item--img { display: grid; grid-template-columns: 1fr 120px; gap: 12px; align-items: start; }
      .p-item img { width: 120px; height: 90px; object-fit: cover; border-radius: 6px; background: #F6F6F4; }
      .p-item p { margin-top: 3px; color: #3A3A3C; }
      .p-spec { color: #6B6B70 !important; }
      .p-tag { font-size: 9px; font-weight: 500; padding: 1px 6px; border-radius: 99px; background: #F0F0EE; color: #3A3A3C; }
      .p-time { width: 40px; color: #6B6B70; font-weight: 500; font-variant-numeric: tabular-nums; }
      .p-right { margin-left: auto; font-weight: 500; color: #3A3A3C; font-variant-numeric: tabular-nums; }
      .p-foods { list-style: none; padding: 2px 0 0 46px; columns: 2; column-gap: 18px; }
      .p-foods li { padding: 1px 0; break-inside: avoid; }
      .p-foods span { color: #6B6B70; }
      .p-note { padding-left: 46px; color: #B4540A !important; }
      .p-empty { color: #6B6B70; }
      .p-targets dl { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-top: 8px; }
      .p-targets dt { color: #6B6B70; font-size: 10px; }
      .p-targets dd { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .p-foot { padding-top: 10px; border-top: 1px solid #ECECEA; color: #6B6B70; font-size: 9px; text-align: center; }
      @page { size: A4; margin: 16mm; }
    `;
  }

  /* ──────────────────────────────────────── modal */
  function setMoreSheet(open) {
    $('#moreSheet').hidden = !open;
    $('#moreBtn').setAttribute('aria-expanded', String(open));
  }

  let modalTrigger = null;
  function trapTab(e) {
    if (e.key !== 'Tab') return;
    const f = [...$('.modal-card').querySelectorAll('button, input, select, textarea, a[href]')]
      .filter(el => !el.disabled && !el.hidden && el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!e.target.closest('.modal-card')) { e.preventDefault(); first.focus(); }
  }
  function openModal(title, bodyHTML, triggerEl, focusSel) {
    modalTrigger = triggerEl || document.activeElement;
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHTML;
    $('#modal').hidden = false;
    document.addEventListener('keydown', trapTab);
    const target = (focusSel && $(focusSel)) || $('.modal-card input, .modal-card button');
    if (target) target.focus();
  }

  function openWeightModal(e) {
    const trigger = (e && e.target && e.target.closest('button, a')) || document.activeElement;
    const lastWk = Math.max(0, ...state.weightLog.filter(x => !x.sample).map(x => x.week));
    const wk = (lastWk || 0) + 1;
    const today = new Date().toISOString().slice(0, 10);
    openModal(`Log week ${wk} weight`, html`
      <div class="field"><label class="field__label" for="logWeight">Weight (kg)</label>
        <input class="input" type="number" step="0.1" min="30" max="250" id="logWeight" inputmode="decimal" placeholder="${D.client.weight.toFixed(1)}"></div>
      <div class="grid" style="gap:12px">
        <div class="field span-6"><label class="field__label" for="logWk">Week</label>
          <input class="input" type="number" id="logWk" value="${wk}" min="1" max="40"></div>
        <div class="field span-6"><label class="field__label" for="logDate">Date</label>
          <input class="input" type="date" id="logDate" value="${today}"></div>
      </div>
      <div class="field"><label class="field__label" for="logNote">Note (optional)</label>
        <input class="input" type="text" id="logNote" placeholder="Morning, after the bathroom"></div>
      <div class="modal-card__actions">
        <button type="button" class="btn btn--ghost" id="logCancel">Cancel</button>
        <button type="button" class="btn btn--primary" id="logSave">Save</button>
      </div>
    `, trigger, '#logWeight');
    $('#logCancel').addEventListener('click', closeModal);
    $('#logSave').addEventListener('click', () => {
      const wk = +$('#logWk').value;
      const weight = parseFloat($('#logWeight').value);
      if (!wk || !weight) { toast('Enter a weight', 'error'); return; }
      const date = $('#logDate').value || new Date().toISOString().slice(0,10);
      const note = $('#logNote').value || '';
      clearSample({ rerender: false });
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
  function closeModal() {
    if ($('#modal').hidden) return;
    $('#modal').hidden = true;
    document.removeEventListener('keydown', trapTab);
    const t = modalTrigger;
    modalTrigger = null;
    if (t && document.contains(t)) t.focus();
    else if (t && t.dataset && t.dataset.action) {
      const again = $(`[data-action="${t.dataset.action}"]`);
      if (again) again.focus();
    }
  }

  /* ──────────────────────────────────────── init */
  function init() {
    load();
    handleRoute();
    bindGlobal();
    render();
    $('#pWeek').textContent = planWeek();
    // Browser tests load the page with ?test to reach pure builders. Not present otherwise.
    if (/[?&]test\b/.test(location.search)) {
      window.__primeTest = { buildPrintDocument, buildTrainingPrintHTML, buildNutritionPrintHTML };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
