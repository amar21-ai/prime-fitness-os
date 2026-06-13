/* ════════════════════════════════════════════════════════════════════════
   PRIME — Fitness OS · client data layer
   Single source of truth for Azazy's plan.
   ════════════════════════════════════════════════════════════════════════ */

window.PRIME = (function () {

  const client = {
    id: 'azazy',
    name: 'Azazy',
    age: 19,
    sex: 'Male',
    height: 173,           // cm
    weight: 61,            // kg (starting)
    targetWeight: 70,      // kg
    goal: 'Lean Bulk',
    coach: 'Big Jantee',
    coachUrl: 'https://youtube.com/@bigjantee',
    startDate: '2026-06-13',
    estimatedWeeks: 30,    // 24–36 range
    initials: 'A',
    location: 'Egypt',
  };

  const targets = {
    calories: 2800,
    protein: 130,
    fats: 80,
    carbs: 390,
    fibre: 30,
    water: 3,              // L
    sodium: 3,             // g
    caffeine: 400,         // mg ceiling
    weeklyGain: { min: 0.25, max: 0.40 },
    bmr: 1601,
    tdee: 2480,
    surplus: 320,
  };

  const status = {
    weekOfPlan: 0,         // 0 = not started yet
    totalWeeks: 24,
    statusLabel: 'Not started',
    streakDays: 0,
    avgGain: null,         // null = no data yet
  };

  const cycle = [
    { day: 1, type: 'push',  name: 'Push',    title: 'Push Day',    calories: 2920, protein: 188, supps: ['iron', 'milga'], muscles: ['Chest', 'Shoulders', 'Triceps'], icon: 'fitness_center'   },
    { day: 2, type: 'pull',  name: 'Pull',    title: 'Pull Day',    calories: 2930, protein: 185, supps: ['d3'],            muscles: ['Back', 'Biceps', 'Rear delts'],   icon: 'sports_gymnastics'   },
    { day: 3, type: 'rest',  name: 'Rest',    title: 'Rest Day',    calories: 2740, protein: 155, supps: ['iron', 'milga'], muscles: ['Recovery + walk'],                icon: 'self_improvement'   },
    { day: 4, type: 'legs',  name: 'Legs',    title: 'Leg Day',     calories: 3060, protein: 196, supps: [],                muscles: ['Quads', 'Hamstrings', 'Calves'],  icon: 'directions_walk'   },
    { day: 5, type: 'upper', name: 'Upper',   title: 'Upper Day',   calories: 3060, protein: 177, supps: ['iron', 'milga', 'd3'], muscles: ['Arms', 'Chest', 'Shoulders'], icon: 'accessibility_new'   },
    { day: 6, type: 'rest',  name: 'Rest',    title: 'Rest Day',    calories: 2400, protein: 159, supps: [],                muscles: ['Recovery'],                       icon: 'self_improvement'   },
    { day: 7, type: 'flex',  name: 'Flex',    title: 'Flex Day',    calories: 2800, protein: 170, supps: [],                muscles: ['Free meal · own choice'],         icon: 'auto_awesome'   },
  ];

  /* ───── Workouts (exercises per training type) */
  const workouts = {
    push: {
      duration: 60,
      muscles: ['Chest', 'Shoulders', 'Triceps'],
      exercises: [
        { name: 'Barbell flat bench press',        sets: 4, reps: '6–8',   rest: '2 min', tempo: '3-0-1-0', rir: '1–2', primary: true,  group: 'Chest',     cue: 'Main strength lift. Add 2.5 kg when 4 × 8 clean.', form: 'Feet planted, scapula retracted, bar to mid-chest, drive through palms.', image: 'Barbell_Bench_Press_-_Medium_Grip'   },
        { name: 'Incline dumbbell press',          sets: 3, reps: '8–10',  rest: '90 s', tempo: '3-1-1-0', rir: '1–2', primary: false, group: 'Chest',     cue: 'Pause briefly at chest. Drive through palms.',     form: '30–45° incline. Don\'t flare elbows; tuck slightly.', image: 'Incline_Dumbbell_Press'    },
        { name: 'Seated dumbbell shoulder press',  sets: 3, reps: '8–10',  rest: '90 s', tempo: '2-0-1-0', rir: '1–2', primary: false, group: 'Shoulders', cue: 'Don\'t lock out — keep tension on the delts.',     form: 'Bench upright, neutral wrists, dumbbells aligned with ears at bottom.', image: 'Dumbbell_Shoulder_Press'   },
        { name: 'Cable chest fly · low-to-high',   sets: 3, reps: '12–15', rest: '60 s', tempo: '2-1-2-0', rir: '1',   primary: false, group: 'Chest',     cue: 'Squeeze + 1 s hold at the top. Big Jantee staple.', form: 'Slight bend in elbows. Arc up and in, hug a barrel.', image: 'Low_Cable_Crossover'   },
        { name: 'Dumbbell lateral raise',          sets: 4, reps: '12–15', rest: '45 s', tempo: '2-0-1-1', rir: '0–1', primary: false, group: 'Shoulders', cue: 'Last set: drop-set (1 × 12 → drop 30 % → AMRAP).',  form: 'Lead with elbows, slight forward tilt. No swinging.', image: 'Side_Lateral_Raise'   },
        { name: 'Cable triceps push-down · rope',  sets: 3, reps: '10–12', rest: '60 s', tempo: '2-0-1-1', rir: '1',   primary: false, group: 'Triceps',   cue: 'Spread the rope at the bottom for full contraction.', form: 'Elbows pinned to sides. Don\'t flare on the way down.', image: 'Triceps_Pushdown_-_Rope_Attachment'    },
        { name: 'Overhead triceps extension',      sets: 3, reps: '10–12', rest: '60 s', tempo: '3-0-1-0', rir: '1–2', primary: false, group: 'Triceps',   cue: 'Stretch hard at the top — long-head focus.',         form: 'Cable or single DB held with two hands. Elbows close to ears.', image: 'Cable_Rope_Overhead_Triceps_Extension'   },
      ],
    },
    pull: {
      duration: 60,
      muscles: ['Back', 'Biceps', 'Rear delts'],
      exercises: [
        { name: 'Pull-up (or lat pulldown if < 6 reps)', sets: 4, reps: '6–10',  rest: '2 min', tempo: '2-0-1-0', rir: '1–2', primary: true,  group: 'Back',    cue: 'Add weight on a belt when 4 × 10 clean.', form: 'Full hang, drive elbows to ribs, chest up.', image: 'Pullups'   },
        { name: 'Barbell row (Pendlay or chest-supported)', sets: 4, reps: '8–10', rest: '90 s', tempo: '2-0-1-0', rir: '1–2', primary: false, group: 'Back',   cue: 'Squeeze shoulder blades, don\'t yank.', form: 'Hinge at hips ~ 45°, neutral spine, pull to lower ribs.', image: 'Bent_Over_Barbell_Row'   },
        { name: 'Single-arm dumbbell row',                sets: 3, reps: '10–12 / side', rest: '60 s', tempo: '2-1-1-0', rir: '1',   primary: false, group: 'Back',   cue: 'Pull elbow to hip, not armpit.', form: 'Brace on bench, neutral spine, pause at top.', image: 'One-Arm_Dumbbell_Row'   },
        { name: 'Seated cable row · wide grip',          sets: 3, reps: '10–12', rest: '60 s', tempo: '2-0-1-1', rir: '1',   primary: false, group: 'Back',     cue: 'Pause + squeeze at the contraction.', form: 'Chest tall, elbows wide, don\'t lean back too far.', image: 'Seated_Cable_Rows'    },
        { name: 'Face pull · rope, high cable',          sets: 3, reps: '12–15', rest: '45 s', tempo: '2-0-1-1', rir: '0–1', primary: false, group: 'Rear delts', cue: 'Elbows high, rear-delt focused.', form: 'Pull rope toward ears, externally rotate at the end.', image: 'Face_Pull'   },
        { name: 'Barbell biceps curl',                   sets: 3, reps: '8–10',  rest: '60 s', tempo: '2-0-1-0', rir: '1–2', primary: false, group: 'Biceps',   cue: 'No body swing.', form: 'Elbows pinned. Don\'t let shoulders roll forward at top.', image: 'Barbell_Curl'    },
        { name: 'Incline dumbbell curl',                 sets: 3, reps: '10–12', rest: '45 s', tempo: '3-0-1-0', rir: '1',   primary: false, group: 'Biceps',   cue: 'Last set: drop-set. Stretch the biceps at the bottom.', form: 'Bench at 45°. Let arms hang fully, control the negative.', image: 'Incline_Dumbbell_Curl'   },
        { name: 'Hammer curl · rope or DB',               sets: 2, reps: '12–15', rest: '45 s', tempo: '2-0-1-0', rir: '0–1', primary: false, group: 'Biceps',   cue: 'Targets brachialis — adds arm thickness.', form: 'Neutral grip throughout. Don\'t swing.', image: 'Hammer_Curls'    },
      ],
    },
    legs: {
      duration: 60,
      muscles: ['Quads', 'Hamstrings', 'Calves'],
      exercises: [
        { name: 'Barbell back squat',         sets: 4, reps: '6–8',   rest: '3 min', tempo: '3-0-1-0', rir: '1–2', primary: true,  group: 'Quads',     cue: 'Below parallel. Add 2.5 kg when 4 × 8 clean.', form: 'Bar on mid-traps, knees track over toes, brace core.', image: 'Barbell_Squat'   },
        { name: 'Romanian deadlift',          sets: 3, reps: '8–10',  rest: '2 min', tempo: '3-1-1-0', rir: '1–2', primary: false, group: 'Hamstrings', cue: 'Hinge at hips, slight knee bend, feel hamstring stretch.', form: 'Neutral spine, bar close to legs, push hips back.', image: 'Romanian_Deadlift'   },
        { name: 'Leg press',                  sets: 3, reps: '10–12', rest: '90 s', tempo: '2-0-1-0', rir: '1',   primary: false, group: 'Quads',     cue: 'Last set: 1.5 reps for the final 6.', form: 'Feet shoulder-width. Knees in line with toes. Full ROM.', image: 'Leg_Press'   },
        { name: 'Walking dumbbell lunge',     sets: 3, reps: '10 / leg', rest: '90 s', tempo: '2-0-1-0', rir: '1–2', primary: false, group: 'Quads / Glutes', cue: 'Long stride for glute, short for quad.', form: 'Step → drop knee → drive through front heel.', image: 'Dumbbell_Lunges'   },
        { name: 'Lying leg curl (machine)',   sets: 4, reps: '10–12', rest: '60 s', tempo: '3-0-1-1', rir: '1',   primary: false, group: 'Hamstrings', cue: 'Pause + squeeze at top.', form: 'Pad above heels, hips down throughout the lift.', image: 'Lying_Leg_Curls'   },
        { name: 'Standing calf raise',         sets: 4, reps: '12–15', rest: '45 s', tempo: '2-1-1-2', rir: '0–1', primary: false, group: 'Calves',    cue: '2-s stretch at the bottom.', form: 'Pause at top + bottom. Full ROM.', image: 'Standing_Calf_Raises'   },
        { name: 'Seated calf raise',           sets: 3, reps: '15–20', rest: '45 s', tempo: '2-0-1-1', rir: '0–1', primary: false, group: 'Calves',    cue: 'Hits the soleus (deep calf).', form: 'Knees at 90°. Slow controlled tempo.', image: 'Seated_Calf_Raise'   },
      ],
    },
    upper: {
      duration: 60,
      muscles: ['Arms', 'Chest', 'Shoulders'],
      exercises: [
        { name: 'Incline barbell bench press',       sets: 4, reps: '8–10',  rest: '2 min', tempo: '3-0-1-0', rir: '1–2', primary: true,  group: 'Chest',     cue: 'Upper chest emphasis.', form: '30° incline. Bar to upper chest. Drive through palms.', image: 'Barbell_Incline_Bench_Press_-_Medium_Grip'   },
        { name: 'T-bar row (or chest-supported)',    sets: 4, reps: '8–10',  rest: '90 s', tempo: '2-0-1-0', rir: '1–2', primary: false, group: 'Back',      cue: 'Thick mid-back focus.', form: 'Neutral spine, pull to chest, controlled lower.', image: 'T-Bar_Row_with_Handle'   },
        { name: 'Seated dumbbell shoulder press',    sets: 3, reps: '10–12', rest: '90 s', tempo: '2-0-1-0', rir: '1',   primary: false, group: 'Shoulders', cue: 'Lighter than Push day — focus on form.', form: 'Don\'t lock out, keep tension.', image: 'Dumbbell_Shoulder_Press'    },
        { name: 'Cable bicep curl (EZ bar)',         sets: 4, reps: '10–12', rest: '60 s', tempo: '2-0-1-1', rir: '1',   primary: false, group: 'Biceps',    cue: 'Peak contraction hold.', form: 'Elbows pinned, slight forward lean, squeeze at top.', image: 'High_Cable_Curls'   },
        { name: 'Skull-crusher (EZ bar)',            sets: 4, reps: '8–10',  rest: '60 s', tempo: '3-0-1-0', rir: '1–2', primary: false, group: 'Triceps',   cue: 'Lower behind the head for longer stretch.', form: 'Elbows tucked, bar travels behind the head.', image: 'EZ-Bar_Skullcrusher'   },
        { name: 'Cable lateral raise · single arm',  sets: 3, reps: '12–15 / side', rest: '45 s', tempo: '2-0-1-1', rir: '0–1', primary: false, group: 'Shoulders', cue: 'Better isolation than dumbbell version.', form: 'Cable from opposite side, lead with elbow.', image: 'Cable_Seated_Lateral_Raise'   },
        { name: 'Hanging leg raise',                  sets: 3, reps: '10–15', rest: '60 s', tempo: '2-0-1-0', rir: '1',   primary: false, group: 'Core',      cue: 'Slow and controlled, no swinging.', form: 'Hang from bar, raise legs to 90°, lower under control.', image: 'Hanging_Leg_Raise'   },
        { name: 'Cable crunch',                       sets: 2, reps: '15–20', rest: '45 s', tempo: '2-0-1-1', rir: '0–1', primary: false, group: 'Core',      cue: 'Round the spine fully — abs in full contraction.', form: 'Kneel, rope behind neck, crunch down with abs not arms.', image: 'Cable_Crunch'   },
      ],
    },
    rest: {
      duration: 30,
      muscles: ['Active recovery'],
      exercises: [
        { name: '30–45 min walk',          sets: 1, reps: 'continuous', rest: '—', tempo: 'easy',   rir: '—', primary: true, group: 'Cardio', cue: 'Light-intensity. Aim for 5000+ daily steps.', form: 'Conversational pace. Outdoors if possible.', image: ''   },
        { name: 'Foam roll problem areas', sets: 1, reps: '5 min',      rest: '—', tempo: 'slow',   rir: '—', primary: false, group: 'Mobility', cue: 'Mid-back, quads, glutes if any tightness.', form: 'Linger 20–30 s on each tight spot.', image: ''   },
        { name: 'Hamstring + hip stretch', sets: 1, reps: '5 min',      rest: '—', tempo: 'hold',   rir: '—', primary: false, group: 'Mobility', cue: 'Gentle, no bouncing.', form: 'Hold each stretch ≥ 30 s.', image: ''   },
      ],
    },
    flex: {
      duration: 60,
      muscles: ['Free / choice'],
      exercises: [],
    },
  };

  /* ───── Meals per cycle day */
  const meals = {
    1: [
      { type: 'breakfast',  name: 'Breakfast',         time: '07:30', calories: 720, protein: 36, tag: 'NO DAIRY',   foods: [
          { em: '🫘', nm: 'Foul medames',      qty: '1 cup' },
          { em: '🥚', nm: 'Whole eggs',        qty: '3' },
          { em: '🫓', nm: 'Baladi bread',      qty: '90 g' },
          { em: '🥗', nm: 'Tomato-cucumber salad', qty: '200 g' },
          { em: '🍌', nm: 'Banana',           qty: '1' },
        ], notes: 'Skip dairy this morning — iron tablet later requires a 2 h window.' },
      { type: 'snack',      name: 'Mid-morning snack', time: '11:00', calories: 160, protein: 2,  tag: '+ IRON · Vit C', foods: [
          { em: '🍊', nm: 'Orange',           qty: '1 large' },
          { em: '🍎', nm: 'Apple',            qty: '1 medium' },
        ], notes: 'Take iron 65 mg + Vit C 500 mg with these fruits.' },
      { type: 'lunch',      name: 'Lunch',             time: '13:00', calories: 770, protein: 50, foods: [
          { em: '🍗', nm: 'Chicken breast',   qty: '180 g' },
          { em: '🍚', nm: 'White rice',       qty: '200 g' },
          { em: '🌿', nm: 'Molokhia',         qty: '250 g' },
          { em: '🥗', nm: 'Salad + olive oil',qty: '200 g + 1 tbsp' },
        ] },
      { type: 'preworkout', name: 'Pre-workout',       time: '16:30', calories: 380, protein: 28, tag: '+ CREATINE 5 g', foods: [
          { em: '🌾', nm: 'Oats',             qty: '40 g' },
          { em: '🥛', nm: 'Whey scoop',       qty: '1' },
          { em: '🍌', nm: 'Banana',           qty: '1' },
          { em: '🍯', nm: 'Honey',            qty: '1 tsp' },
        ] },
      { type: 'postworkout',name: 'Post-workout',      time: '18:30', calories: 290, protein: 30, foods: [
          { em: '🥛', nm: 'Whey + milk',      qty: '1 scoop · 250 ml' },
          { em: '🌰', nm: 'Dates',            qty: '3' },
        ] },
      { type: 'dinner',     name: 'Dinner',            time: '20:00', calories: 600, protein: 42, tag: '+ CaMgZn · Omega-3', foods: [
          { em: '🐟', nm: 'Grilled tilapia',  qty: '200 g' },
          { em: '🍠', nm: 'Sweet potato',     qty: '250 g' },
          { em: '🥬', nm: 'Spinach',          qty: '200 g' },
          { em: '🫒', nm: 'Olive oil',        qty: '1 tbsp' },
        ] },
    ],
    2: [
      { type: 'breakfast',  name: 'Breakfast', time: '07:30', calories: 700, protein: 45, foods: [
          { em: '🌾', nm: 'Oats',         qty: '60 g' },
          { em: '🥛', nm: 'Whey + milk',  qty: '1 scoop · 250 ml' },
          { em: '🥜', nm: 'Peanut butter',qty: '1 tbsp' },
          { em: '🍌', nm: 'Banana',       qty: '1' },
        ] },
      { type: 'lunch',      name: 'Lunch',     time: '13:00', calories: 800, protein: 45, foods: [
          { em: '🍖', nm: 'Beef köfta (lean)', qty: '150 g' },
          { em: '🌾', nm: 'Freekeh',           qty: '200 g cooked' },
          { em: '🌶️', nm: 'Grilled pepper + onion', qty: '200 g' },
          { em: '🥒', nm: 'Cucumber-yogurt-mint salad', qty: '100 g' },
        ] },
      { type: 'preworkout', name: 'Pre-workout', time: '16:30', calories: 380, protein: 18, tag: '+ CREATINE 5 g', foods: [
          { em: '🫓', nm: 'Baladi bread',  qty: '60 g' },
          { em: '🧀', nm: 'White cheese',  qty: '60 g' },
          { em: '🍯', nm: 'Honey',         qty: '1 tsp' },
          { em: '🍎', nm: 'Apple',         qty: '1' },
        ] },
      { type: 'postworkout',name: 'Post-workout', time: '18:30', calories: 350, protein: 32, foods: [
          { em: '🥛', nm: 'Whey + milk',   qty: '1 scoop · 250 ml' },
          { em: '🍌', nm: 'Banana',        qty: '1' },
        ] },
      { type: 'dinner',     name: 'Dinner',    time: '20:00', calories: 700, protein: 45, tag: '+ D3 · CaMgZn · Omega-3', foods: [
          { em: '🍗', nm: 'Chicken thigh',  qty: '180 g' },
          { em: '🍚', nm: 'Basmati rice',   qty: '200 g' },
          { em: '🫛', nm: 'Green beans + carrot', qty: '200 g + 1 tbsp oil' },
          { em: '🥣', nm: 'Labneh',         qty: '60 g' },
        ], notes: 'D3 5 000 IU sublingual after the meal (Tue + Sat only).' },
    ],
    3: [
      { type: 'breakfast',  name: 'Breakfast', time: '07:30', calories: 760, protein: 40, tag: 'NO DAIRY', foods: [
          { em: '🥚', nm: 'Scrambled eggs',  qty: '4' },
          { em: '🫘', nm: 'Foul medames',   qty: '1 cup' },
          { em: '🫓', nm: 'Baladi bread',   qty: '90 g' },
          { em: '🥗', nm: 'Salad',          qty: '200 g' },
        ] },
      { type: 'snack',      name: 'Mid-morning',time: '11:00', calories: 170, protein: 3, tag: '+ IRON · Vit C', foods: [
          { em: '🍊', nm: 'Orange',         qty: '1' },
          { em: '🍇', nm: 'Pomegranate / guava', qty: '1 / 2' },
        ] },
      { type: 'lunch',      name: 'Lunch',     time: '13:00', calories: 750, protein: 45, foods: [
          { em: '🐟', nm: 'Canned tuna',     qty: '140 g drained' },
          { em: '🍝', nm: 'Pasta',           qty: '200 g cooked' },
          { em: '🫒', nm: 'Olive oil + garlic + tomato', qty: '1 tbsp' },
          { em: '🥗', nm: 'Large salad',     qty: '200 g' },
          { em: '🍎', nm: 'Apple',           qty: '1' },
        ] },
      { type: 'snack',      name: 'Afternoon snack', time: '16:30', calories: 380, protein: 22, foods: [
          { em: '🧀', nm: 'Cottage cheese', qty: '150 g' },
          { em: '🌰', nm: 'Dates',          qty: '4' },
          { em: '🥜', nm: 'Walnut',         qty: '20 g' },
        ] },
      { type: 'dinner',     name: 'Dinner',    time: '20:00', calories: 680, protein: 45, tag: '+ CaMgZn · Omega-3', foods: [
          { em: '🍗', nm: 'Chicken breast', qty: '180 g' },
          { em: '🍟', nm: 'Potato wedges (oven)', qty: '250 g' },
          { em: '🥒', nm: 'Sautéed zucchini', qty: '200 g' },
          { em: '🥗', nm: 'Salad',          qty: '150 g' },
        ] },
    ],
    4: [
      { type: 'breakfast',  name: 'Breakfast', time: '07:30', calories: 750, protein: 42, foods: [
          { em: '🥚', nm: 'Eggs',           qty: '3' },
          { em: '🧀', nm: 'White cheese',   qty: '50 g' },
          { em: '🫓', nm: 'Baladi bread',   qty: '90 g' },
          { em: '🍌', nm: 'Banana',         qty: '1' },
          { em: '🥛', nm: 'Milk',           qty: '250 ml' },
        ] },
      { type: 'lunch',      name: 'Lunch (big)', time: '13:00', calories: 880, protein: 50, tag: 'BIG FUEL', foods: [
          { em: '🥩', nm: 'Lean beef',      qty: '150 g' },
          { em: '🍚', nm: 'Rice',           qty: '250 g' },
          { em: '🌶️', nm: 'Bamya in tomato', qty: '250 g' },
          { em: '🥗', nm: 'Salad + olive oil', qty: '200 g + 1 tbsp' },
        ] },
      { type: 'preworkout', name: 'Pre-workout (heavy)', time: '16:30', calories: 480, protein: 30, tag: '+ CREATINE 5 g', foods: [
          { em: '🌾', nm: 'Oats',           qty: '50 g' },
          { em: '🥛', nm: 'Whey scoop',     qty: '1' },
          { em: '🍌', nm: 'Banana',         qty: '1' },
          { em: '🌰', nm: 'Dates',          qty: '3' },
        ] },
      { type: 'postworkout',name: 'Post-workout', time: '18:30', calories: 350, protein: 32, foods: [
          { em: '🥛', nm: 'Whey + milk',    qty: '1 scoop · 250 ml' },
          { em: '🍌', nm: 'Banana',         qty: '1' },
        ] },
      { type: 'dinner',     name: 'Dinner',    time: '20:00', calories: 600, protein: 42, tag: '+ CaMgZn · Omega-3', foods: [
          { em: '🐟', nm: 'Grilled fish',   qty: '200 g' },
          { em: '🍠', nm: 'Sweet potato',   qty: '200 g' },
          { em: '🥬', nm: 'Spinach + olive oil', qty: '200 g' },
          { em: '🥣', nm: 'Labneh',         qty: '60 g' },
        ] },
    ],
    5: [
      { type: 'breakfast',  name: 'Breakfast', time: '07:30', calories: 680, protein: 32, tag: 'NO DAIRY', foods: [
          { em: '🫘', nm: 'Foul medames',  qty: '1 cup' },
          { em: '🥚', nm: 'Eggs',          qty: '2' },
          { em: '🫓', nm: 'Baladi bread',  qty: '90 g' },
          { em: '🍌', nm: 'Banana',        qty: '1' },
        ] },
      { type: 'snack',      name: 'Mid-morning', time: '11:00', calories: 220, protein: 9, tag: '+ IRON · Vit C', foods: [
          { em: '🍊', nm: 'Orange',        qty: '1' },
          { em: '🍎', nm: 'Apple',         qty: '1' },
          { em: '🥚', nm: 'Boiled egg',    qty: '1' },
        ] },
      { type: 'lunch',      name: 'Lunch',     time: '13:00', calories: 760, protein: 50, foods: [
          { em: '🍗', nm: 'Chicken shawarma-style', qty: '180 g' },
          { em: '🌾', nm: 'Bulgur',        qty: '200 g' },
          { em: '🥗', nm: 'Tomato salad',  qty: '200 g' },
          { em: '🥣', nm: 'Yogurt sauce',  qty: '50 g' },
        ] },
      { type: 'preworkout', name: 'Pre-workout', time: '16:30', calories: 410, protein: 14, tag: '+ CREATINE 5 g', foods: [
          { em: '🫓', nm: 'Baladi bread',  qty: '60 g' },
          { em: '🥜', nm: 'Peanut butter', qty: '1 tbsp' },
          { em: '🍌', nm: 'Banana',        qty: '1' },
          { em: '🍯', nm: 'Honey',         qty: '1 tsp' },
        ] },
      { type: 'postworkout',name: 'Post-workout', time: '18:30', calories: 290, protein: 30, foods: [
          { em: '🥛', nm: 'Whey + milk',   qty: '1 scoop · 250 ml' },
          { em: '🌰', nm: 'Dates',         qty: '3' },
        ] },
      { type: 'dinner',     name: 'Dinner',    time: '20:00', calories: 700, protein: 42, tag: '+ D3 · CaMgZn · Omega-3', foods: [
          { em: '🥩', nm: 'Beef',          qty: '150 g' },
          { em: '🍚', nm: 'Rice',          qty: '200 g' },
          { em: '🥦', nm: 'Grilled veg',   qty: '250 g + 1 tbsp oil' },
        ] },
    ],
    6: [
      { type: 'breakfast',  name: 'Breakfast', time: '07:30', calories: 700, protein: 45, foods: [
          { em: '🌾', nm: 'Oats',          qty: '60 g' },
          { em: '🥛', nm: 'Milk + whey',   qty: '250 ml · 1 scoop' },
          { em: '🥜', nm: 'Peanut butter', qty: '1 tbsp' },
          { em: '🍌', nm: 'Banana',        qty: '1' },
        ] },
      { type: 'lunch',      name: 'Lunch',     time: '13:00', calories: 750, protein: 50, foods: [
          { em: '🍲', nm: 'Egyptian chicken soup', qty: '1 bowl' },
          { em: '🍗', nm: 'Chicken pieces',qty: '180 g' },
          { em: '🍚', nm: 'Rice',          qty: '200 g' },
          { em: '🥦', nm: 'Vegetables + salad', qty: '250 g' },
        ] },
      { type: 'snack',      name: 'Snack',     time: '16:30', calories: 350, protein: 22, foods: [
          { em: '🧀', nm: 'Cottage cheese',qty: '150 g' },
          { em: '🍎', nm: 'Apple',         qty: '1' },
          { em: '🥜', nm: 'Walnut',        qty: '20 g' },
        ] },
      { type: 'dinner',     name: 'Dinner',    time: '20:00', calories: 600, protein: 42, tag: '+ CaMgZn · Omega-3', foods: [
          { em: '🐟', nm: 'Fish',          qty: '200 g' },
          { em: '🥔', nm: 'Potato',        qty: '200 g' },
          { em: '🥬', nm: 'Greens',        qty: '200 g' },
          { em: '🥣', nm: 'Labneh',        qty: '60 g' },
        ] },
    ],
    7: [
      { type: 'breakfast',  name: 'Breakfast', time: '07:30', calories: 700, protein: 40, foods: [
          { em: '🌾', nm: 'Oats',         qty: '50 g' },
          { em: '🥛', nm: 'Whey + milk',  qty: '1 scoop · 250 ml' },
          { em: '🍌', nm: 'Banana',       qty: '1' },
          { em: '🥜', nm: 'Peanut butter',qty: '1 tbsp' },
        ] },
      { type: 'lunch',      name: 'Lunch',     time: '13:00', calories: 750, protein: 45, foods: [
          { em: '🍗', nm: 'Chicken / fish',qty: '180 g' },
          { em: '🍚', nm: 'Rice or pasta', qty: '200 g' },
          { em: '🥦', nm: 'Vegetables',    qty: '250 g' },
          { em: '🥗', nm: 'Salad',         qty: '200 g' },
        ] },
      { type: 'snack',      name: 'Free meal slot', time: '16:30', calories: 700, protein: 30, tag: 'FREE MEAL', foods: [
          { em: '🍕', nm: 'Free meal of your choice', qty: '± 500 kcal of target' },
        ], notes: 'Koshary, shawarma, kebda sandwich — all fine inside the budget. Skip alcohol on training days.' },
      { type: 'dinner',     name: 'Dinner',    time: '20:00', calories: 650, protein: 42, tag: '+ CaMgZn · Omega-3', foods: [
          { em: '🐟', nm: 'Fish / chicken',qty: '180 g' },
          { em: '🥔', nm: 'Potato',        qty: '200 g' },
          { em: '🥬', nm: 'Greens',        qty: '200 g' },
        ] },
    ],
  };

  /* ───── Supplement timeline */
  const supplementsTimeline = [
    { time: '07:30', when: 'morning', name: 'Morning · breakfast', items: [
        { nm: 'Milga Max — B-complex + Mg + CoQ10', dose: '1 tab', tag: 'milga', every: 'alt days · 4 wk on / 2 wk off' },
        { nm: 'Coffee / tea — OK now (no iron in this window)', dose: 'as preferred', every: 'daily' },
      ], note: 'Cycle Milga: 4 weeks on, 2 weeks off. Long-term daily use risks B6 nerve toxicity.' },
    { time: '11:00', when: 'midday', name: 'Midday window · iron-day only', items: [
        { nm: 'Iron 65 mg (ferrous sulfate)', dose: '65 mg', tag: 'iron', every: 'alternate days · pending ferritin test' },
        { nm: 'Vitamin C 500 mg — boosts iron absorption 2–4×', dose: '500 mg', tag: 'create', every: 'with iron' },
      ], note: 'Take with fruit only — NO dairy, coffee, tea, or calcium supplement.' },
    { time: '13:00', when: 'lunch', name: 'Lunch', items: [
        { nm: 'Cal-Mg-Zn-D3 caplet — 333 mg Ca · 133 mg Mg · 5 mg Zn', dose: '1 caplet', tag: 'rest', every: 'daily' },
      ], note: 'Skip the lunch caplet on Milga days — avoids the Mg stacking issue.' },
    { time: '16:30', when: 'preworkout', name: 'Pre-workout', items: [
        { nm: 'Creatine monohydrate · Creapure', dose: '5 g', tag: 'create', every: 'every day' },
      ], note: 'Daily, any time. Mix in water, juice, or shake.' },
    { time: '18:30', when: 'postworkout', name: 'Post-workout', items: [
        { nm: 'Whey protein — only if dinner is > 1 h away', dose: '~ 24 g', tag: 'rest', every: 'as needed' },
      ] },
    { time: '20:00', when: 'evening', name: 'Evening stack · dinner', items: [
        { nm: 'Cal-Mg-Zn-D3 caplet — same as lunch', dose: '1 caplet', tag: 'rest', every: 'daily' },
        { nm: 'Omega-3 — with fatty meal', dose: '1–2 g EPA + DHA', tag: 'omega', every: 'daily' },
        { nm: 'Vitamin D3 5 000 IU — sublingual after fat', dose: 'Tue + Sat only', tag: 'd3', every: '2 × per week' },
      ], note: 'Mg supports sleep · D3 absorbs better with dietary fat.' },
  ];

  const avoidWithIron = [
    { em: '☕', nm: 'Coffee' },
    { em: '🍵', nm: 'Tea' },
    { em: '🥛', nm: 'Milk · Yogurt · Cheese' },
    { em: '💊', nm: 'CaMgZn caplet' },
    { em: '🍫', nm: 'Dark chocolate' },
  ];

  const safetyFlags = [
    { type: 'iron',   title: 'Iron 65 mg > NIH ceiling',         body: 'Get a CBC + ferritin blood test before continuing daily iron. Until then, alternate-day only.' },
    { type: 'd3',     title: 'Vitamin D3 5 000 IU > NIH UL',     body: '5 000 IU daily exceeds the 4 000 IU limit. Plan uses 2 × per week (Tue + Sat).' },
    { type: 'milga',  title: 'Milga Max · B6 100 mg = UL',       body: 'Long-term daily risks neuropathy. Use every other day, 4 wk on / 2 wk off.' },
    { type: 'cazn',   title: 'Cal-Mg-Zn-D3 · 2 caplets, not 3',  body: '1 000 mg Ca in one shot exceeds the absorption ceiling. Split lunch + dinner.' },
  ];

  /* ───── Food swaps */
  const swaps = [
    { group: 'protein', label: 'Protein', qty: 'per 100 g chicken breast', items: [
        { em: '🍗', nm: 'Chicken breast',  meta: '100 g' },
        { em: '🐟', nm: 'White fish',     meta: '100 g' },
        { em: '🥩', nm: 'Lean beef',      meta: '100 g' },
        { em: '🥚', nm: 'Egg whites + yolk', meta: '4 + 1' },
        { em: '🥫', nm: 'Tuna',           meta: '100 g drained' },
      ] },
    { group: 'carbs', label: 'Carbs', qty: 'per 100 g cooked rice', items: [
        { em: '🍚', nm: 'White rice',     meta: '100 g cooked' },
        { em: '🍝', nm: 'Pasta',          meta: '100 g cooked' },
        { em: '🌾', nm: 'Freekeh',        meta: '100 g cooked' },
        { em: '🥔', nm: 'Potato',         meta: '150 g' },
        { em: '🍠', nm: 'Sweet potato',   meta: '130 g' },
        { em: '🫓', nm: 'Baladi bread',   meta: '60 g' },
      ] },
    { group: 'legumes', label: 'Legumes', qty: 'per cup of foul medames', items: [
        { em: '🫘', nm: 'Foul medames',   meta: '1 cup' },
        { em: '🫛', nm: 'Chickpeas',      meta: '100 g cooked' },
        { em: '⚪', nm: 'White beans',    meta: '100 g cooked' },
      ] },
    { group: 'fruit', label: 'Fruit', qty: 'per 1 banana', items: [
        { em: '🍌', nm: 'Banana',         meta: '1 medium' },
        { em: '🍎', nm: 'Apple',          meta: '1 large' },
        { em: '🍊', nm: 'Orange',         meta: '1 + 1 mandarin' },
        { em: '🌰', nm: 'Dates',          meta: '3' },
        { em: '🍇', nm: 'Pomegranate',    meta: '1' },
      ] },
    { group: 'fats', label: 'Fats', qty: 'per 1 tbsp olive oil', items: [
        { em: '🫒', nm: 'Olive oil',      meta: '1 tbsp' },
        { em: '🥜', nm: 'Peanut butter',  meta: '1 tbsp' },
        { em: '🧈', nm: 'Ghee',           meta: '1 tbsp' },
        { em: '🌰', nm: 'Walnut',         meta: '20 g' },
      ] },
    { group: 'dairy', label: 'Dairy & whey', qty: 'per 1 scoop whey (24 g)', items: [
        { em: '🥛', nm: 'Whey scoop',     meta: '24 g protein' },
        { em: '🧀', nm: 'Cottage cheese', meta: '200 g' },
        { em: '🥣', nm: 'Labneh',         meta: '150 g' },
        { em: '🥚', nm: 'Egg whites + yolk', meta: '4 + 1' },
      ] },
  ];

  return {
    client, targets, status, cycle, workouts, meals,
    supplementsTimeline, avoidWithIron, safetyFlags, swaps,
  };
})();
