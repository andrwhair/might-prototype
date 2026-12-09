/* MIGHT motion · exercise data
   Angles in degrees. 0 = pointing up, +90 = forward (facing right), 180 = down.
   shin/thigh/torso point from the lower joint to the upper one; upper/fore/foot point away from the body.
   R = root joint position; `root` names which joint it is (ankle, toe, knee, hip, shoulder).

   Per-move fields
     support  feet | toes | split | plank | hang | seat   which base of support the balance check uses
     bar      back | hand | hip | db                      where the load sits (omit for bodyweight)
     grip     "backbar"                                   hands locked to a bar behind the neck
     work     main working muscles, glow Might yellow. Whole limbs: thigh shin torso upper fore; regions: glute,
              chest core back lowerback (torso), delts biceps triceps (upper arm)
     assist   assisting muscles, glow a dimmer yellow (e.g. biceps on a pull-up, back on a chin-up)
     props    static equipment lines [x1,y1,x2,y2]
     cable    [x,y] anchor; a cable is drawn from it to the hands every frame
     sled     true: a footplate is drawn under the soles every frame (leg press). { rail: y } adds a strut down to a
              rail and a carriage on it; { to: [x, y] } a strut to a fixed point on the frame
     kit      static machine parts: { line: [x1,y1,x2,y2], w } · { rect: [x,y,w,h], r } · { circle: [x,y,r] }
     stack    cable weight stack: { x, w, y, h, top }; x,y,w,h = the stack at rest, top = the cable's top run (y).
              The stack rises as the cable pays out. Use with `cable` (the pulley) and `handle`
     handle   what the hand holds on a cable: "rope" | "vbar"
     pad      machine roller: { seg: "shin"|"thigh", t, side: ±1, r, pivot: joint name or [x,y] }; t along the limb
              as drawn, side = which face (sign of the limb normal), a lever arm runs from the pivot to the pad
     hold     true: hands must touch a prop (bars, rings)
     barPath  "midfoot": the bar must stay over mid-foot (squats, hinges, presses)
     nearLegs true: a hanging barbell must ride the legs (RDL)
     liftAB   true: a→b is the lifting phase (fast), b→a is the lowering phase (slow)
     cycle    seconds per loop for a cyclic move (running): p runs 0→1 and wraps, no pauses
     armEdge  true: thin ink edge on the near arm, which swings across the torso
     speed    rig units the ground travels per cycle (treadmill marks under a running figure)
     *2 keys  thigh2 shin2 foot2 = far leg, upper2 fore2 = far arm (drawn behind the body)
     source   where the motion comes from */

export const STAND = { shin: 0, thigh: 0, torso: 0, foot: 105, upper: 180, fore: 180, head: 0 };
const st = o => ({ ...STAND, ...o });
const BACKBAR = { upper: 185, fore: 25 };

export const MOVES = {
  squat: { name: "Back squat", cue: "Sit between your heels. Chest up. Drive through the whole foot.",
    muscles: ["quads", "glutes"],
    root: "ankle", support: "feet", bar: "back", grip: "backbar", barPath: "midfoot", lean: true, work: ["thigh", "glute"],
    source: "CMU mocap trial 13_29 (sagittal FK, resampled by hip drop)",
    a: st({ R: [50, 106], ...BACKBAR }), b: st({ R: [50, 106], shin: 33, thigh: -108, torso: 37, head: -19, ...BACKBAR }),
    track: [{p:0,shin:0,thigh:0,torso:0,head:0},{p:.1,shin:8,thigh:-19,torso:13,head:-6},{p:.2,shin:13,thigh:-30,torso:19,head:-11},{p:.3,shin:18,thigh:-40,torso:24,head:-15},{p:.4,shin:23,thigh:-50,torso:27,head:-15},{p:.5,shin:27,thigh:-59,torso:30,head:-16},{p:.6,shin:31,thigh:-67,torso:32,head:-17},{p:.7,shin:34,thigh:-76,torso:34,head:-18},{p:.8,shin:35,thigh:-86,torso:37,head:-20},{p:.9,shin:35,thigh:-96,torso:39,head:-18},{p:1,shin:33,thigh:-108,torso:37,head:-19}] },

  frontsquat: { name: "Front squat", cue: "Elbows high. Stay tall all the way down.",
    root: "ankle", support: "feet", bar: "hand", grip: "frontrack", barPath: "midfoot", lean: true, work: ["thigh", "glute"], source: "keyframes",
    a: st({ R: [50, 106] }), b: st({ R: [50, 106], shin: 44, thigh: -76, torso: 12, head: -8 }) },

  legpress: { name: "Leg press", cue: "Feet shoulder-width. Lower until your knees reach 90°.",
    root: "hip", support: "seat", sled: { rail: 97 }, work: ["thigh", "glute"], source: "keyframes; seated horizontal press, ankle path solved level",
    props: [[14, 90, 40, 90], [24, 85.5, 10, 61.3], [27, 92, 27, 111]],   // seat pan, reclined back rest, post
    kit: [{ line: [40, 97, 101, 97], w: 3 }, { line: [98, 97, 98, 111], w: 3 }, { line: [40, 92, 40, 111], w: 3 }],   // sled rail on two posts
    a: st({ R: [30, 82], torso: -30, head: 10, thigh: -100, shin: -92, foot: 10, upper: 160, fore: 120 }),
    b: st({ R: [30, 82], torso: -30, head: 10, thigh: -148, shin: -53, foot: 10, upper: 160, fore: 120 }),
    track: [{p:0,thigh:-100.0,shin:-92.0},{p:0.1,thigh:-104.5,shin:-87.8},{p:0.2,thigh:-109.1,shin:-83.7},{p:0.3,thigh:-113.8,shin:-79.7},{p:0.4,thigh:-118.4,shin:-75.6},{p:0.5,thigh:-123.2,shin:-71.7},{p:0.6,thigh:-128.0,shin:-67.8},{p:0.7,thigh:-132.9,shin:-64.0},{p:0.8,thigh:-137.8,shin:-60.2},{p:0.9,thigh:-143.0,shin:-56.7},{p:1,thigh:-148.2,shin:-53.2}] },

  splitsquat: { name: "Bulgarian split squat", cue: "Back foot on the bench. Drop straight down.",
    root: "ankle", support: "split", bar: "db", work: ["thigh", "glute"], props: [[6, 90, 34, 90]], source: "keyframes",
    a: st({ R: [64, 106], shin: 5, thigh: -5, torso: 5, thigh2: 25, shin2: 75, foot2: -112 }),
    b: st({ R: [64, 106], shin: 25, thigh: -70, torso: 10, thigh2: 0, shin2: 122, foot2: -100 }) },

  legext: { name: "Leg extension", cue: "Pause at the top. Lower for three seconds.",
    root: "hip", support: "seat", liftAB: true, work: ["thigh"], props: [[22, 90, 62, 90], [29.5, 88, 27.5, 56], [40, 92, 40, 111]],
    pad: { seg: "shin", t: 0.86, side: -1, r: 3.2, pivot: "knee" }, source: "keyframes",
    a: st({ R: [40, 84], torso: -4, thigh: -90, shin: -5, foot: 100, upper: 170, fore: 170 }),
    b: st({ R: [40, 84], torso: -4, thigh: -90, shin: -88, foot: 10, upper: 170, fore: 170 }) },

  hipthrust: { name: "Hip thrust", cue: "Chin tucked. Squeeze at the top.",
    root: "ankle", support: "seat", bar: "hip", hands: [{ bar: true }], bend: "down", liftAB: true, work: ["glute"], assist: ["thigh"], props: [[0, 90, 22, 90]], source: "keyframes",
    a: st({ R: [72, 106], shin: -25, thigh: -128, torso: -60, head: 25, upper: 150, fore: 110 }),
    b: st({ R: [72, 106], shin: -2, thigh: -95, torso: -85, head: 40, upper: 150, fore: 110 }) },

  bridge: { name: "Glute bridge", cue: "Feet close. Drive through your heels.",
    root: "ankle", support: "seat", liftAB: true, work: ["glute"], assist: ["thigh"], source: "keyframes",
    a: st({ R: [72, 106], shin: -30, thigh: -135, torso: -92, head: 0, upper: 88, fore: 90 }),
    b: st({ R: [72, 106], shin: -10, thigh: -105, torso: -112, head: 20, upper: 92, fore: 92 }) },

  lunge: { name: "Walking lunge", cue: "Long step. Back knee almost touches the floor.",
    root: "ankle", support: "split", bar: "db", work: ["thigh", "glute"], source: "keyframes",
    a: st({ R: [60, 106], shin: 8, thigh: -8, thigh2: 20, shin2: 30, foot2: 150 }),
    b: st({ R: [60, 106], shin: 10, thigh: -80, thigh2: 10, shin2: 83, foot2: 150 }) },

  rdl: { name: "Romanian deadlift", cue: "Push your hips back. The bar stays close to your legs.",
    root: "ankle", support: "feet", bar: "hand", barPath: "midfoot", nearLegs: true, work: ["thigh", "glute"], assist: ["lowerback"], source: "keyframes, balance-solved",
    a: st({ R: [50, 106] }), b: st({ R: [50, 106], shin: -0.4, thigh: -38.4, torso: 65, head: -18, upper: 194, fore: 194 }),
    track: [{p:0,shin:6.8,thigh:-1.2,torso:0,head:0,upper:180,fore:180},{p:0.1,shin:5,thigh:-4.6,torso:6.5,head:-1.8,upper:181.4,fore:181.4},{p:0.2,shin:4.3,thigh:-9.4,torso:13,head:-3.6,upper:182.8,fore:182.8},{p:0.3,shin:4.4,thigh:-15,torso:19.5,head:-5.4,upper:184.2,fore:184.2},{p:0.4,shin:4.8,thigh:-20.9,torso:26,head:-7.2,upper:185.6,fore:185.6},{p:0.5,shin:5.1,thigh:-26.4,torso:32.5,head:-9,upper:187,fore:187},{p:0.6,shin:4.9,thigh:-31.1,torso:39,head:-10.8,upper:188.4,fore:188.4},{p:0.7,shin:3.8,thigh:-34.2,torso:45.5,head:-12.6,upper:189.8,fore:189.8},{p:0.8,shin:2.1,thigh:-35.9,torso:52,head:-14.4,upper:191.2,fore:191.2},{p:0.9,shin:0.7,thigh:-37.3,torso:58.5,head:-16.2,upper:192.6,fore:192.6},{p:1,shin:-0.4,thigh:-38.4,torso:65,head:-18,upper:194,fore:194}] },

  goodmorning: { name: "Good morning", cue: "Soft knees. Hinge until your back is flat.",
    root: "ankle", support: "feet", bar: "back", grip: "backbar", barPath: "foot", work: ["thigh", "glute"], assist: ["lowerback"], source: "keyframes, balance-solved",
    a: st({ R: [50, 106], ...BACKBAR }), b: st({ R: [50, 106], shin: 6, thigh: -30, torso: 66, head: -15, ...BACKBAR }), },

  curl: { name: "Leg curl", cue: "Hips down. Squeeze, then lower slowly.",
    root: "hip", support: "seat", liftAB: true, work: ["thigh"], assist: ["shin"], props: [[30, 92, 100, 92], [38, 92, 38, 111], [92, 92, 92, 111], [99, 94, 103, 108]],
    pad: { seg: "shin", t: 0.86, side: 1, r: 3.2, pivot: "knee" }, source: "keyframes",
    a: st({ R: [58, 85], torso: 90, head: 0, thigh: 90, shin: 90, foot: 180, upper: 150, fore: 120 }),
    b: st({ R: [58, 85], torso: 90, head: 0, thigh: 90, shin: 200, foot: 290, upper: 150, fore: 120 }) },

  nordic: { name: "Nordic curl", cue: "Lower as slowly as you can. Catch with your hands.",
    root: "knee", support: "seat", work: ["thigh"], props: [[2, 108, 42, 108]], source: "keyframes",
    a: st({ R: [32, 103], shin: 90, foot: 200, thigh: 0, torso: 0, upper: 170, fore: 20 }),
    b: st({ R: [32, 103], shin: 90, foot: 200, thigh: 58, torso: 62, head: -10, upper: 140, fore: 130 }) },

  calf: { name: "Standing calf raise", cue: "Full stretch at the bottom. Pause at the top.",
    root: "toe", support: "toes", bar: "db", liftAB: true, work: ["shin"], source: "keyframes, balance-solved",
    a: st({ R: [58.7, 108.3], foot: 105 }), b: st({ R: [58.7, 108.3], foot: 150 }) },

  seatedcalf: { name: "Seated calf raise", cue: "Slow and full range.",
    root: "hip", support: "seat", liftAB: true, work: ["shin"], props: [[18, 88, 40, 88], [29, 88, 29, 111], [80, 98, 80, 111]],
    pad: { seg: "thigh", t: 0.84, side: -1, r: 3.2, pivot: [80, 98] }, kit: [{ rect: [61, 108.6, 11, 2.4], r: 0.6 }], source: "keyframes",
    a: st({ R: [36, 81], thigh: -90, shin: 0, foot: 105 }), b: st({ R: [36, 81], thigh: -100, shin: 0, foot: 150 }) },

  bench: { name: "Bench press", cue: "Shoulder blades pinned. Bar to mid-chest.",
    muscles: ["chest", "triceps", "shoulders"],
    root: "hip", support: "seat", bar: "hand", grip: "bench", work: ["chest", "triceps"], assist: ["delts"], props: [[8, 92, 62, 92]], source: "keyframes; bench grip rule (vertical forearms, flared elbows)",
    a: st({ R: [58, 85], torso: -90, thigh: -108, shin: -9, foot: 100, upper: 0, fore: 0 }),
    b: st({ R: [58, 85], torso: -90, thigh: -108, shin: -9, foot: 100, upper: 120, fore: -20 }) },

  pushup: { name: "Push-up", cue: "Body in one line. Chest to the floor.",
    root: "toe", support: "plank", grip: "pushup", hands: [[78, 108.5]], work: ["chest", "triceps"], assist: ["delts", "core"],
    source: "Mesh2Motion Push-up (CC0, via opengym3d): timing, ankle and shoulder height (depth rescaled so the chest ends ~5 cm off the floor). Knee and hip held straight (cue: one line). Push-up grip rule: hands planted, forearms vertical, elbows flared",
    a: st({ R: [12, 109.6], knee: 0, hip: 0, ankle: -11.6, sh: 0.999 }), b: st({ R: [12, 109.6], knee: 0, hip: 0, ankle: -23.4, sh: 0.210 }),
    track: [{p:0,knee:0,hip:0,ankle:-11.6,sh:0.999},{p:0.1,knee:0,hip:0,ankle:-13.8,sh:0.919},{p:0.2,knee:0,hip:0,ankle:-15.5,sh:0.842},{p:0.3,knee:0,hip:0,ankle:-17,sh:0.764},{p:0.4,knee:0,hip:0,ankle:-18.4,sh:0.684},{p:0.5,knee:0,hip:0,ankle:-19.6,sh:0.603},{p:0.6,knee:0,hip:0,ankle:-20.6,sh:0.526},{p:0.7,knee:0,hip:0,ankle:-21.6,sh:0.447},{p:0.8,knee:0,hip:0,ankle:-22.3,sh:0.369},{p:0.9,knee:0,hip:0,ankle:-23,sh:0.287},{p:1,knee:0,hip:0,ankle:-23.4,sh:0.210}] },

  dip: { name: "Dip", cue: "Lean slightly. Lower to 90°.",
    root: "shoulder", support: "hang", hold: true, hands: [[50, 64]], bend: "back", noGround: true, work: ["chest", "triceps"], assist: ["delts"], props: [[38, 64, 66, 64]], source: "keyframes",
    a: st({ R: [50, 32], torso: 5, thigh: 0, shin: 40, foot: 150, upper: 178, fore: 180 }),
    b: st({ R: [50, 46], torso: 15, thigh: 0, shin: 40, foot: 150, upper: 215, fore: 105 }) },

  ohp: { name: "Overhead press", cue: "Squeeze your glutes. Press straight up past your face.",
    root: "ankle", support: "feet", bar: "hand", barPath: "midfoot", liftAB: true, work: ["delts", "triceps"], muscles: ["shoulders", "triceps"], source: "keyframes, bar path solved vertical",
    hands: [{ torso: 0.95, off: 8.2 }, { x: "midfoot", reach: 0.98, up: true }], bend: "cw",
    a: st({ R: [50, 106], torso: -14, head: 4 }), b: st({ R: [50, 106] }),
    track: [{p:0,torso:-14,head:4},{p:.35,torso:-13,head:-4},{p:.65,torso:-6,head:-2},{p:1,torso:0,head:0}] },

  frontraise: { name: "Front raise", cue: "Light weight. Stop at shoulder height.",
    root: "ankle", support: "feet", bar: "db", lean: true, liftAB: true, work: ["delts"], muscles: ["shoulders"], source: "keyframes; stance (soft knees ~14°, hips ~9°, torso 3°) measured from a 3D front-raise reference",
    a: st({ R: [50, 106], shin: 8, thigh: -6, torso: 3 }), b: st({ R: [50, 106], shin: 8, thigh: -6, torso: 3, upper: 90, fore: 90 }) },

  row: { name: "Bent-over row", cue: "Flat back. Pull to your belly button.",
    root: "ankle", support: "feet", bar: "hand", barPath: "midfoot", liftAB: true, work: ["back"], assist: ["biceps", "delts"], source: "keyframes, balance-solved",
    hands: [{ x: "midfoot", reach: 0.97 }, { torso: 0.3, off: 7 }], bend: "back",
    a: st({ R: [50, 106], shin: 1, thigh: -30, torso: 65, head: -15 }), b: st({ R: [50, 106], shin: 1, thigh: -30, torso: 65, head: -15 }) },

  pullup: { name: "Pull-up", cue: "Overhand grip, wide. Start from a full hang. Chin over the bar.",
    view: "-10 -20 122 142.3",
    root: "shoulder", support: "hang", hold: true, chinOver: true, grip: "overhead", handGrip: "over", hands: [[50, -2]], noGround: true, liftAB: true, work: ["back"], assist: ["biceps"], muscles: ["back", "biceps"], props: [[49.2, -2, 50.8, -2], [50, -2, 50, -12]], source: "keyframes",
    a: st({ R: [50, 30], upper: 0, fore: 0, shin: 10 }), b: st({ R: [50, 3], torso: -13, head: -8, thigh: -8, shin: 15 }) },

  chinup: { name: "Chin-up", cue: "Palms facing you. Lead with your chest.",
    view: "-10 -20 122 142.3",
    root: "shoulder", support: "hang", hold: true, chinOver: true, grip: "overhead", handGrip: "under", hands: [[50, -2]], noGround: true, liftAB: true, work: ["biceps", "back"], muscles: ["biceps", "back"], props: [[49.2, -2, 50.8, -2], [50, -2, 50, -12]], source: "keyframes",
    a: st({ R: [50, 30], upper: 0, fore: 0, shin: 10 }), b: st({ R: [50, 3], torso: -10, head: -12, thigh: -8, shin: 5 }) },

  cablerow: { name: "Seated cable row", cue: "Sit tall. Pull your elbows past your ribs.",
    root: "hip", support: "seat", cable: [90, 80], handle: "vbar", sled: { to: [90, 104] }, liftAB: true, work: ["back"], assist: ["biceps"],
    stack: { x: 94, w: 6, y: 91, h: 16, top: 80 }, kit: [{ line: [91.5, 56, 91.5, 111], w: 2.5 }, { line: [102.5, 56, 102.5, 111], w: 2.5 }, { line: [90, 56, 104, 56], w: 3 }, { rect: [4, 107, 52, 3.4], r: 1.2 }], source: "keyframes",
    a: st({ R: [30, 102], torso: 10, thigh: -105, shin: -69, foot: 30, upper: 90, fore: 90 }),
    b: st({ R: [30, 102], torso: -10, thigh: -105, shin: -69, foot: 30, upper: 220, fore: 100 }) },

  bicepcurl: { name: "Barbell curl", cue: "Elbows pinned. No swinging.",
    root: "ankle", support: "feet", bar: "hand", liftAB: true, work: ["biceps"], assist: ["fore"], muscles: ["biceps"], source: "keyframes",
    a: st({ R: [50, 106] }), b: st({ R: [50, 106], upper: 175, fore: 30 }) },

  pushdown: { name: "Triceps pushdown", cue: "Elbows fixed at your sides.",
    root: "ankle", support: "feet", cable: [64, -8], handle: "rope", liftAB: true, work: ["triceps"],
    stack: { x: 80, w: 10, y: 90, h: 18, top: -8 }, kit: [{ line: [77, -11, 77, 111], w: 2.5 }, { line: [93, -11, 93, 111], w: 2.5 }, { line: [60, -11, 95, -11], w: 3 }], muscles: ["triceps"], source: "keyframes",
    a: st({ R: [50, 106], torso: 8, upper: 175, fore: 60 }), b: st({ R: [50, 106], torso: 8, upper: 175, fore: 175 }) },

  crunch: { name: "Crunch", cue: "Ribs toward hips. Small and slow.",
    root: "hip", support: "seat", liftAB: true, work: ["core"], source: "keyframes",
    a: st({ R: [52, 102], torso: -88, thigh: -146, shin: -24, foot: 100, upper: -30, fore: -120 }),
    b: st({ R: [52, 102], torso: -60, head: 15, thigh: -146, shin: -24, foot: 100, upper: 0, fore: -60 }) },

  legraise: { name: "Hanging leg raise", cue: "No swinging. Curl your hips up.",
    view: "-10 -20 122 142.3",
    root: "shoulder", support: "hang", hold: true, hands: [[38, -2]], bend: "front", noGround: true, liftAB: true, work: ["core"], assist: ["thigh"], props: [[14, -2, 62, -2]], source: "keyframes",
    a: st({ R: [38, 30], upper: 0, fore: 0 }), b: st({ R: [38, 30], upper: 0, fore: 0, thigh: -85, shin: -88, foot: 30 }) },
  run: { name: "Easy run", cue: "Short, quick steps. Land under your hips. Relax your shoulders.",
    muscles: ["quads", "glutes", "hamstrings", "calves"],
    root: "hip", support: "run", cycle: 0.733, speed: 145, armEdge: true, work: ["thigh", "glute", "shin"],
    source: "CMU mocap trial 35_22 (run/jog), one stride (frames 12–100 at 120 fps), sagittal FK, both legs and arms",
    a: st({ R: [50, 50], thigh2: 0, shin2: 0, foot2: 105, upper2: 180, fore2: 180 }),
    b: st({ R: [50, 50], thigh2: 0, shin2: 0, foot2: 105, upper2: 180, fore2: 180 }),
    track: [{p:0,thigh:3,shin:87.2,foot:231.7,upper:204,fore:101.9,thigh2:-34.5,shin2:12.6,foot2:114.4,upper2:215.7,fore2:116.4,torso:6.4,head:-3.2,air:0},{p:0.0417,thigh:-8.2,shin:89.7,foot:228.8,upper:206.1,fore:110,thigh2:-31.2,shin2:22.9,foot2:116.8,upper2:209.6,fore2:111.3,torso:6.9,head:-3.5,air:0},{p:0.0833,thigh:-20.7,shin:85,foot:217.8,upper:209.6,fore:116.2,thigh2:-24.7,shin2:31.4,foot2:118.9,upper2:203.9,fore2:104.1,torso:7.3,head:-3.6,air:0},{p:0.125,thigh:-30.9,shin:75,foot:199.3,upper:214,fore:117.8,thigh2:-14.7,shin2:37.6,foot2:121.5,upper2:201.8,fore2:95.1,torso:7.1,head:-2.8,air:0},{p:0.1667,thigh:-37.1,shin:61.3,foot:176.9,upper:217.6,fore:118.1,thigh2:-4.3,shin2:41.4,foot2:130.1,upper2:200.6,fore2:86.9,torso:6.8,head:-2.3,air:0},{p:0.2083,thigh:-38.3,shin:46,foot:156,upper:221,fore:119,thigh2:4.9,shin2:44.6,foot2:144.4,upper2:200.3,fore2:80.9,torso:5.9,head:-1.4,air:0},{p:0.25,thigh:-37.1,shin:29,foot:138.5,upper:223.1,fore:120.1,thigh2:12.3,shin2:46.4,foot2:165.1,upper2:200,fore2:77.6,torso:4.6,head:1,air:0},{p:0.2917,thigh:-33.4,shin:11.8,foot:120.5,upper:225.6,fore:121.2,thigh2:17.5,shin2:48.9,foot2:183.7,upper2:200.1,fore2:75.5,torso:3.3,head:1.4,air:0.3},{p:0.3333,thigh:-29.6,shin:-2.5,foot:109.3,upper:227.5,fore:121.4,thigh2:18.5,shin2:54.8,foot2:193.4,upper2:200.7,fore2:75.2,torso:2.9,head:1.4,air:3.2},{p:0.375,thigh:-27.2,shin:-8.4,foot:105.4,upper:228.2,fore:120.5,thigh2:16,shin2:64,foot2:202.9,upper2:200.9,fore2:76.3,torso:3,head:0.7,air:3.9},{p:0.4167,thigh:-26,shin:-6.5,foot:107.2,upper:227.2,fore:117.9,thigh2:10.7,shin2:74.1,foot2:213,upper2:201.6,fore2:80.1,torso:3.3,head:-0.2,air:3.1},{p:0.4583,thigh:-26.3,shin:-0.7,foot:112.6,upper:223.5,fore:112.8,thigh2:3.7,shin2:84.5,foot2:223.7,upper2:204.6,fore2:87.4,torso:3.6,head:-1.3,air:1.4},{p:0.5,thigh:-26.9,shin:10.7,foot:112.1,upper:218.7,fore:105.1,thigh2:-5.5,shin2:91.3,foot2:229.4,upper2:207,fore2:96.5,torso:4.1,head:-2.8,air:0.7},{p:0.5417,thigh:-24.2,shin:21.2,foot:114.2,upper:210.7,fore:95.9,thigh2:-15.9,shin2:94.1,foot2:224.2,upper2:208.9,fore2:107,torso:5,head:-4.6,air:0.1},{p:0.5833,thigh:-17,shin:28.3,foot:117.4,upper:201.4,fore:86.8,thigh2:-27.7,shin2:89.7,foot2:215.4,upper2:211.5,fore2:115.5,torso:5.9,head:-5.5,air:0},{p:0.625,thigh:-9,shin:34.4,foot:122.5,upper:194.4,fore:77.4,thigh2:-38,shin2:79.1,foot2:201.2,upper2:215,fore2:118.4,torso:6.8,head:-6.5,air:0},{p:0.6667,thigh:-0.3,shin:38.6,foot:132.6,upper:190.9,fore:68.8,thigh2:-43.7,shin2:65.9,foot2:179.9,upper2:217.8,fore2:118.7,torso:7.3,head:-7.5,air:0.4},{p:0.7083,thigh:7.9,shin:41.7,foot:147.4,upper:190,fore:62.6,thigh2:-46,shin2:50.1,foot2:161.2,upper2:220.9,fore2:118.3,torso:6.8,head:-7.2,air:1},{p:0.75,thigh:15.7,shin:42.7,foot:170.7,upper:190,fore:60.8,thigh2:-45.2,shin2:33.6,foot2:140.3,upper2:223.3,fore2:119.5,torso:5.6,head:-5.7,air:0.7},{p:0.7917,thigh:20.8,shin:45.1,foot:186.8,upper:191.2,fore:62.3,thigh2:-42,shin2:17.5,foot2:124.2,upper2:224.9,fore2:119.9,torso:5,head:-4.5,air:1.6},{p:0.8333,thigh:23.1,shin:50.3,foot:196.2,upper:192.9,fore:66.9,thigh2:-38.2,shin2:3.2,foot2:112.2,upper2:225.6,fore2:119.7,torso:5.6,head:-6,air:2.9},{p:0.875,thigh:20.7,shin:59.4,foot:205,upper:195.9,fore:73.8,thigh2:-34.5,shin2:-6.5,foot2:104.3,upper2:225.1,fore2:119.6,torso:6,head:-6.3,air:3.2},{p:0.9167,thigh:17,shin:70.1,foot:214.7,upper:198.5,fore:82.9,thigh2:-33.1,shin2:-6.6,foot2:105.1,upper2:223.4,fore2:119.3,torso:6.3,head:-5.9,air:2.3},{p:0.9583,thigh:10.4,shin:79.7,foot:226.8,upper:201.2,fore:92.8,thigh2:-33.8,shin2:0.5,foot2:110.6,upper2:220.3,fore2:118.4,torso:6.2,head:-4.6,air:0.6},{p:1,thigh:3,shin:87.2,foot:231.7,upper:204,fore:101.9,thigh2:-34.5,shin2:12.6,foot2:114.4,upper2:215.7,fore2:116.4,torso:6.4,head:-3.2,air:0}] },
};
// dumbbell versions of the barbell moves: same motion, a dumbbell in each hand (lb = per dumbbell)
const DB = { dbohp: ["ohp", "Dumbbell overhead press", null], dbrow: ["row", "Dumbbell row", null],
  dbcurl: ["bicepcurl", "Dumbbell curl", null], dbrdl: ["rdl", "Dumbbell Romanian deadlift", "Push your hips back. The dumbbells stay close to your legs."] };
for (const [id, [src, name, cue]] of Object.entries(DB))
  MOVES[id] = { ...MOVES[src], name, cue: cue || MOVES[src].cue, bar: "db", source: MOVES[src].source + "; dumbbells" };
for (const [id, m] of Object.entries(MOVES)) m.id = id;
