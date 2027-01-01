// Historical descriptor keeps old Monday sets and restores identifiable.
const RETIRED_MONDAY_ABDUCTION = {
  "id": "mon__lower_b_ex_back_ext",
  "name": "Seated Hip Abduction",
  "muscle": "Glutes",
  "sets": 2,
  "targetReps": "12–20",
  "startingWeight": "Light (find weight)",
  "rest": "2 min",
  "notes": "Push your knees apart against the pads; this is abduction, not adduction. Keep your pelvis steady, use a controlled range, and return slowly. Leave 1–3 clean reps in reserve.",
  "videoUrl": "https://www.youtube.com/results?search_query=seated+hip+abduction+machine+technique",
  "isOptional": false,
  "superset": null,
  "increment": 5,
  "restSeconds": 120,
  "needsBaseline": true,
  "mondayRevision": 1,
  "previousExercise": {
    "name": "45-Degree Back Extension",
    "muscle": "Glutes / Hamstrings",
    "targetReps": "8–12",
    "startingWeight": "Bodyweight",
    "notes": "Pad just below the hip crease, feet secured, hinge slowly at the hips while keeping the spine comfortably steady. Rise until torso and legs align; don’t swing or arch backward. Effort: finish with 3–4 clean reps in reserve.",
    "videoUrl": "https://www.youtube.com/results?search_query=45+degree+back+extension+for+glutes+technique",
    "increment": 5,
    "programSets": 3
  },
  "equipmentAlternatives": [
    {
      "name": "45-Degree Back Extension",
      "muscle": "Glutes / Hamstrings",
      "targetReps": "8–12",
      "startingWeight": "Bodyweight",
      "notes": "Pad just below the hip crease, feet secured, hinge slowly at the hips while keeping the spine comfortably steady. Rise until torso and legs align; don’t swing or arch backward. Effort: finish with 3–4 clean reps in reserve.",
      "videoUrl": "https://www.youtube.com/results?search_query=45+degree+back+extension+for+glutes+technique",
      "increment": 5,
      "programSets": 3
    }
  ]
};

const MONDAY_HIP_ADDUCTION = {
  "id": "mon__lower_b_ex_adduction",
  "name": "Seated Hip Adduction",
  "muscle": "Adductors / Glutes",
  "sets": 2,
  "targetReps": "12–20",
  "startingWeight": "Light (find weight)",
  "rest": "2 min",
  "notes": "Squeeze your knees together against the pads; this is adduction (inner thighs), not abduction. Keep your pelvis steady, pause briefly on the inner squeeze, and control the stretch on the way out. Leave 1–3 clean reps in reserve.",
  "videoUrl": "https://www.youtube.com/results?search_query=seated+hip+adduction+machine+technique",
  "isOptional": false,
  "superset": null,
  "increment": 5,
  "restSeconds": 120,
  "needsBaseline": true,
  "mondayRevision": 1
};

const ONE_TIME_SUNDAY_UPPER_B_ARMS_COMBO = {
  "id": "sun__upper_b_arms_combo_onetime",
  "title": "Sun - Upper B + Arms (One-Time)",
  "tag": "Upper + Arms (One-Time)",
  "oneTime": true,
  "replacesDayIds": ["sat___upper_b", "sun___db_arms"],
  "exercises": [
    {
      "id": "combo_upper_b_arms_ex1",
      "sourceExerciseId": "sat___upper_b_ex1",
      "name": "Smith Machine Incline Press (30°)",
      "muscle": "Chest",
      "sets": 3,
      "targetReps": "6–8",
      "startingWeight": "Bar + 50–70 lbs",
      "rest": "3 min",
      "notes": "Bench at ~30°; bar lowers directly to clavicle/upper chest; tuck elbows 45°; 2–3s descent.",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+smith+machine+incline+press",
      "isOptional": false,
      "superset": null,
      "increment": 10,
      "restSeconds": 180
    },
    {
      "id": "combo_upper_b_arms_ex2",
      "sourceExerciseId": "sat___upper_b_ex2",
      "name": "Half-Kneeling Single-Arm Pulldown",
      "muscle": "Back / Lats",
      "sets": 3,
      "targetReps": "8–12",
      "startingWeight": "40–55 lbs",
      "rest": "2 min",
      "notes": "Set pulley high; kneel on mat; drive elbow straight down to hip pocket for pure lat focus.",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+single+arm+lat+pulldown",
      "isOptional": false,
      "superset": null,
      "increment": 5,
      "restSeconds": 120
    },
    {
      "id": "combo_upper_b_arms_ex3",
      "sourceExerciseId": "sat___upper_b_ex_cable_row",
      "name": "Neutral-Grip Seated Cable Row",
      "muscle": "Back / Lats",
      "sets": 3,
      "targetReps": "8–12",
      "startingWeight": "90–120 lbs",
      "rest": "2 min",
      "notes": "Sit tall with chest proud; pull attachment into navel; pause 1s at contraction; slow stretch.",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+seated+cable+row+technique",
      "isOptional": false,
      "superset": null,
      "increment": 10,
      "restSeconds": 120
    },
    {
      "id": "combo_upper_b_arms_ex4",
      "sourceExerciseId": "sat___upper_b_ex4",
      "name": "Machine Pec Deck Flye",
      "muscle": "Chest",
      "sets": 3,
      "targetReps": "8–12",
      "startingWeight": "70–90 lbs",
      "rest": "2 min",
      "notes": "Soft bend in elbows; squeeze chest together without shrugging shoulders forward; deep stretch.",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+chest+flye+pec+deck",
      "isOptional": false,
      "superset": {
        "id": "combo_pec_lateral_superset",
        "tag": "4A",
        "name": "Chest + Side Delt Superset",
        "tip": "Alternate Machine Pec Deck Flye and Standing Dumbbell Lateral Raise. Rest 60 seconds after each set.",
        "rest": "60 sec",
        "restSeconds": 60
      },
      "increment": 5,
      "restSeconds": 120
    },
    {
      "id": "combo_upper_b_arms_ex5",
      "sourceExerciseId": "sun___db_arms_ex2",
      "name": "Standing Dumbbell Lateral Raise",
      "muscle": "Shoulders",
      "sets": 3,
      "targetReps": "8–12",
      "startingWeight": "15–20 lbs DBs",
      "rest": "2 min",
      "notes": "Stand with slight forward torso hinge; raise dumbbells out leading with your elbows; control the 2-second negative. Zero bench needed!",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+lateral+raise",
      "isOptional": false,
      "superset": {
        "id": "combo_pec_lateral_superset",
        "tag": "4B",
        "name": "Chest + Side Delt Superset",
        "tip": "Alternate Machine Pec Deck Flye and Standing Dumbbell Lateral Raise. Rest 60 seconds after each set.",
        "rest": "60 sec",
        "restSeconds": 60
      },
      "increment": 5,
      "restSeconds": 120
    },
    {
      "id": "combo_upper_b_arms_ex6",
      "sourceExerciseId": "sun___db_arms_ex3",
      "name": "Standing Dumbbell Biceps / Hammer Curl",
      "muscle": "Biceps",
      "sets": 3,
      "targetReps": "8–12",
      "startingWeight": "20–30 lbs DBs",
      "rest": "2 min",
      "notes": "Stand tall with chest up; keep elbows pinned slightly forward of hips; curl with controlled supination (or hammer grip) and squeeze at the top; 2–3s negative. Zero bench needed!",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+bicep+curl",
      "isOptional": false,
      "superset": {
        "id": "combo_db_arm_superset",
        "tag": "5A",
        "name": "Dumbbell Arm Superset (Biceps + Triceps)",
        "tip": "Alternate one set of each exercise. Rest 60 seconds after each set.",
        "rest": "60 sec",
        "restSeconds": 60
      },
      "increment": 5,
      "restSeconds": 120
    },
    {
      "id": "combo_upper_b_arms_ex7",
      "sourceExerciseId": "sun___db_arms_ex4",
      "name": "Standing / Seated DB Overhead Triceps Extension",
      "muscle": "Triceps",
      "sets": 3,
      "targetReps": "8–12",
      "startingWeight": "30–45 lbs DB",
      "rest": "2 min",
      "notes": "Cup one dumbbell with both hands overhead (standing or seated in a regular chair); lower behind head for full triceps stretch; flare elbows only slightly. Zero bench needed!",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+overhead+tricep+extension",
      "isOptional": false,
      "superset": {
        "id": "combo_db_arm_superset",
        "tag": "5B",
        "name": "Dumbbell Arm Superset (Biceps + Triceps)",
        "tip": "Alternate one set of each exercise. Rest 60 seconds after each set.",
        "rest": "60 sec",
        "restSeconds": 60
      },
      "increment": 5,
      "restSeconds": 120
    },
    {
      "id": "combo_upper_b_arms_opt_reardelt",
      "sourceExerciseId": "sun___db_arms_ex5",
      "name": "Standing Bent-Over DB Rear Delt Flye",
      "muscle": "Shoulders",
      "sets": 2,
      "targetReps": "10–12",
      "startingWeight": "15–20 lbs DBs",
      "rest": "2 min",
      "notes": "Hinge at the hips with soft knees and a flat back; sweep dumbbells out wide leading with pinkies to isolate rear delts. Zero bench needed!",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+rear+delt+flye",
      "isOptional": true,
      "superset": null,
      "increment": 5,
      "restSeconds": 120
    },
    {
      "id": "combo_upper_b_arms_opt_forearms",
      "sourceExerciseId": "sun___db_arms_ex_forearms",
      "name": "Standing Dumbbell Reverse Curl",
      "muscle": "Forearms",
      "sets": 2,
      "targetReps": "10–12",
      "startingWeight": "15–25 lbs DBs",
      "rest": "2 min",
      "notes": "Pronated overhand grip (palms down/knuckles forward); lock wrists straight; controlled 2–3s negative to blast the brachioradialis and forearm extensors. Zero bench needed!",
      "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+reverse+curl+technique",
      "isOptional": true,
      "superset": null,
      "increment": 5,
      "restSeconds": 120
    }
  ]
};

// Routine from routine.xlsx + Sunday DB Arms & Shoulders + approved Monday revision (2026-10-30)
const V45_ROUTINE = [
  {
    "id": "wed___upper_a",
    "title": "Wed - Upper A",
    "tag": "Upper",
    "exercises": [
      {
        "id": "wed___upper_a_ex1",
        "name": "Converging Machine Chest Press",
        "muscle": "Chest",
        "sets": 3,
        "targetReps": "6–8",
        "startingWeight": "100–120 lbs",
        "rest": "3 min",
        "notes": "Seat height so handles align with mid-chest; elbows at 45–60°; 2–3s negative.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+machine+chest+press+technique",
        "isOptional": false,
        "superset": null,
        "increment": 10,
        "restSeconds": 180
      },
      {
        "id": "wed___upper_a_ex2",
        "name": "Neutral-Grip Lat Pulldown",
        "muscle": "Back / Lats",
        "sets": 3,
        "targetReps": "8–10",
        "startingWeight": "110–130 lbs",
        "rest": "2 min",
        "notes": "Clamp thigh pads down tightly to brace your frame; let lats stretch fully at the top.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+lat+pulldown+technique",
        "isOptional": false,
        "superset": null,
        "increment": 10,
        "restSeconds": 120
      },
      {
        "id": "wed___upper_a_ex3",
        "name": "Chest-Supported Machine Row",
        "muscle": "Back / Lats",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "90–110 lbs",
        "rest": "2 min",
        "notes": "Adjust chest pad forward so arms fully extend; flare elbows 45–60° for upper back and rear delts.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+chest+supported+row+technique",
        "isOptional": false,
        "superset": null,
        "increment": 10,
        "restSeconds": 120
      },
      {
        "id": "wed___upper_a_ex4",
        "name": "Cable Lateral Raise",
        "muscle": "Shoulders",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "10–15 lbs",
        "rest": "2 min",
        "notes": "Set pulley to wrist height; stand slightly sideways; lead with your elbows to isolate side delts.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+cable+lateral+raise",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "wed___upper_a_ex5",
        "name": "Triceps Rope Pushdown",
        "muscle": "Triceps",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "40–50 lbs",
        "rest": "2 min",
        "notes": "Lock elbows against ribs; spread rope apart firmly at bottom contraction.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+tricep+pushdown+technique",
        "isOptional": false,
        "superset": {
          "id": "upper_a_arms",
          "tag": "5A",
          "name": "Arm Finisher Superset (Triceps + Biceps)",
          "tip": "Alternate one set of each exercise. Rest 60 seconds after each set.",
          "rest": "60 sec",
          "restSeconds": 60
        },
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "wed___upper_a_ex6",
        "name": "Cable Biceps Curl",
        "muscle": "Biceps",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "40–50 lbs",
        "rest": "2 min",
        "notes": "Straight bar or EZ-attachment; elbows held slightly forward of hips; full extension at bottom.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+cable+bicep+curl",
        "isOptional": false,
        "superset": {
          "id": "upper_a_arms",
          "tag": "5B",
          "name": "Arm Finisher Superset (Triceps + Biceps)",
          "tip": "Alternate one set of each exercise. Rest 60 seconds after each set.",
          "rest": "60 sec",
          "restSeconds": 60
        },
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "wed___upper_a_opt_facepull",
        "name": "Cable Face Pull (Rear Delts & Posture)",
        "muscle": "Shoulders",
        "sets": 2,
        "targetReps": "10–12",
        "startingWeight": "30–40 lbs",
        "rest": "2 min",
        "notes": "Set pulley to eye level; thumbs back; pull rope toward forehead while pulling elbows back to build healthy shoulders.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+face+pull+technique",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      }
    ]
  },
  {
    "id": "fri___lower_a",
    "hackSquatClarifyVersion": 1,
    "title": "Fri - Lower A",
    "tag": "Lower",
    "exercises": [
      {
        "id": "fri___lower_a_ex1",
        "name": "Hack Squat",
        "muscle": "Quads",
        "sets": 3,
        "targetReps": "6–8",
        "startingWeight": "140 lbs",
        "rest": "3 min",
        "notes": "Feet mid-to-low and shoulder-width; descend to deep knee bend; keep lower back/glutes glued to pad.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+hack+squat+technique",
        "isOptional": false,
        "superset": null,
        "increment": 10,
        "restSeconds": 180
      },
      {
        "id": "fri___lower_a_ex2",
        "name": "Leg Extension",
        "muscle": "Quads",
        "sets": 4,
        "targetReps": "8–12",
        "startingWeight": "80–100 lbs",
        "rest": "2 min",
        "notes": "Slide backrest fully back to align knee joint with machine pivot; hold 1s squeeze at top.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+leg+extension+technique",
        "isOptional": false,
        "superset": {
          "id": "lower_a_quad_ham",
          "tag": "2A",
          "name": "Antagonist Superset (Quads + Hamstrings)",
          "tip": "Alternate Leg Extension and Seated Leg Curl. Rest 60 seconds after extensions and 75 seconds after curls.",
          "rest": "60 sec",
          "restSeconds": 60
        },
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "fri___lower_a_ex3",
        "name": "Seated Leg Curl",
        "muscle": "Hamstrings / Glutes",
        "sets": 4,
        "targetReps": "8–12",
        "startingWeight": "80–100 lbs",
        "rest": "2 min",
        "notes": "Clamp thigh pad down firmly; lean torso slightly forward; slow 3s eccentric stretch.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+seated+leg+curl",
        "isOptional": false,
        "superset": {
          "id": "lower_a_quad_ham",
          "tag": "2B",
          "name": "Antagonist Superset (Quads + Hamstrings)",
          "tip": "Alternate Leg Extension and Seated Leg Curl. Rest 60 seconds after extensions and 75 seconds after curls.",
          "rest": "75 sec",
          "restSeconds": 75
        },
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "fri___lower_a_ex4",
        "name": "Standing / Leg Press Calf Raise",
        "muscle": "Calves",
        "sets": 4,
        "targetReps": "8–12",
        "startingWeight": "120–150 lbs",
        "rest": "2 min",
        "notes": "Full 2-second dead pause at bottom stretch to eliminate Achilles elastic rebound.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+calf+raise+technique",
        "isOptional": false,
        "superset": null,
        "increment": 10,
        "restSeconds": 120
      },
      {
        "id": "fri___lower_a_ex5",
        "name": "Kneeling Cable Crunch",
        "muscle": "Abs / Core",
        "sets": 3,
        "targetReps": "10–12",
        "startingWeight": "60–80 lbs",
        "rest": "2 min",
        "notes": "Anchor hips in place; actively round ribcage down into your pelvis like rolling up a mat.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+cable+crunch+technique",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      }
    ]
  },
  {
    "id": "sat___upper_b",
    "title": "Sat - Upper B",
    "tag": "Upper",
    "exercises": [
      {
        "id": "sat___upper_b_ex1",
        "name": "Smith Machine Incline Press (30°)",
        "muscle": "Chest",
        "sets": 3,
        "targetReps": "6–8",
        "startingWeight": "Bar + 50–70 lbs",
        "rest": "3 min",
        "notes": "Bench at ~30°; bar lowers directly to clavicle/upper chest; tuck elbows 45°; 2–3s descent.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+smith+machine+incline+press",
        "isOptional": false,
        "superset": null,
        "increment": 10,
        "restSeconds": 180
      },
      {
        "id": "sat___upper_b_ex2",
        "name": "Half-Kneeling Single-Arm Pulldown",
        "muscle": "Back / Lats",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "40–55 lbs",
        "rest": "2 min",
        "notes": "Set pulley high; kneel on mat; drive elbow straight down to hip pocket for pure lat focus.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+single+arm+lat+pulldown",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "sat___upper_b_ex3",
        "name": "Machine Overhead Shoulder Press",
        "muscle": "Shoulders",
        "sets": 3,
        "targetReps": "8–10",
        "startingWeight": "70–90 lbs",
        "rest": "3 min",
        "notes": "Set seat low so handles start level with ears; drive straight up without hyper-arching lower back. Keep 2 reps in reserve to stay fresh for Sunday DB shoulders & arms.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+shoulder+press+technique",
        "isOptional": false,
        "superset": null,
        "increment": 10,
        "restSeconds": 180
      },
      {
        "id": "sat___upper_b_ex_cable_row",
        "name": "Neutral-Grip Seated Cable Row",
        "muscle": "Back / Lats",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "90–120 lbs",
        "rest": "2 min",
        "notes": "Sit tall with chest proud; pull attachment into navel; pause 1s at contraction; slow stretch.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+seated+cable+row+technique",
        "isOptional": false,
        "superset": null,
        "increment": 10,
        "restSeconds": 120
      },
      {
        "id": "sat___upper_b_ex4",
        "name": "Machine Pec Deck Flye",
        "muscle": "Chest",
        "sets": 4,
        "targetReps": "8–12",
        "startingWeight": "70–90 lbs",
        "rest": "2 min",
        "notes": "Soft bend in elbows; squeeze chest together without shrugging shoulders forward; deep stretch.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+chest+flye+pec+deck",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      }
    ]
  },
  {
    "id": "sun___db_arms",
    "title": "Sun - DB Arms & Shoulders",
    "tag": "Arms / Shoulders",
    "exercises": [
      {
        "id": "sun___db_arms_ex2",
        "name": "Standing Dumbbell Lateral Raise",
        "muscle": "Shoulders",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "15–20 lbs DBs",
        "rest": "2 min",
        "notes": "Stand with slight forward torso hinge; raise dumbbells out leading with your elbows; control the 2-second negative. Zero bench needed!",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+lateral+raise",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "sun___db_arms_ex5",
        "name": "Standing Bent-Over DB Rear Delt Flye",
        "muscle": "Shoulders",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "15–20 lbs DBs",
        "rest": "2 min",
        "notes": "Hinge at the hips with soft knees and a flat back; sweep dumbbells out wide leading with pinkies to isolate rear delts. Zero bench needed!",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+rear+delt+flye",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "sun___db_arms_ex3",
        "name": "Standing Dumbbell Biceps / Hammer Curl",
        "muscle": "Biceps",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "20–30 lbs DBs",
        "rest": "2 min",
        "notes": "Stand tall with chest up; keep elbows pinned slightly forward of hips; curl with controlled supination (or hammer grip) and squeeze at the top; 2–3s negative. Zero bench needed!",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+bicep+curl",
        "isOptional": false,
        "superset": {
          "id": "sun_db_arm_superset",
          "tag": "2A",
          "name": "Dumbbell Arm Superset (Biceps + Triceps)",
          "tip": "Alternate one set of each exercise. Rest 60 seconds after each set.",
          "rest": "60 sec",
          "restSeconds": 60
        },
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "sun___db_arms_ex4",
        "name": "Standing / Seated DB Overhead Triceps Extension",
        "muscle": "Triceps",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "30–45 lbs DB",
        "rest": "2 min",
        "notes": "Cup one dumbbell with both hands overhead (standing or seated in a regular chair); lower behind head for full triceps stretch; flare elbows only slightly. Zero bench needed!",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+overhead+tricep+extension",
        "isOptional": false,
        "superset": {
          "id": "sun_db_arm_superset",
          "tag": "2B",
          "name": "Dumbbell Arm Superset (Biceps + Triceps)",
          "tip": "Alternate one set of each exercise. Rest 60 seconds after each set.",
          "rest": "60 sec",
          "restSeconds": 60
        },
        "increment": 5,
        "restSeconds": 120
      },
      {
        "id": "sun___db_arms_ex_forearms",
        "name": "Standing Dumbbell Reverse Curl",
        "muscle": "Forearms",
        "sets": 3,
        "targetReps": "10–12",
        "startingWeight": "15–25 lbs DBs",
        "rest": "2 min",
        "notes": "Pronated overhand grip (palms down/knuckles forward); lock wrists straight; controlled 2–3s negative to blast the brachioradialis and forearm extensors. Zero bench needed!",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+reverse+curl+technique",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      }
    ]
  },
  {
    "id": "mon__lower_b",
    "abductionRestoreVersion": 1,
    "adductionSupersetVersion": 1,
    "legPressSupersetFlowVersion": 1,
    "title": "Mon - Lower B",
    "tag": "Lower",
    "exercises": [
      {
        "id": "mon__lower_b_ex_hip_thrust",
        "name": "45-Degree Back Extension",
        "muscle": "Glutes / Hamstrings",
        "sets": 3,
        "targetReps": "10–12",
        "startingWeight": "Bodyweight or light added weight",
        "rest": "3 min",
        "notes": "Hold a plate or dumbbell securely. Hinge at the hips with control, then raise your torso to a straight body line without leaning back. Leave 2–3 reps in reserve; add weight gradually when all three sets reach 12 controlled reps.",
        "videoUrl": "https://www.youtube.com/results?search_query=45+degree+weighted+back+extension+technique",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 180,
        "needsBaseline": true,
        "mondayRevision": 1,
        "previousExercise": {
          "name": "Machine Hip Thrust / Glute Drive",
          "muscle": "Glutes",
          "targetReps": "6–8",
          "startingWeight": "Light (find weight)",
          "notes": "Position the belt/pad across the hips, brace, and raise the hips without arching the lower back. Lower under control. Effort: finish with 2–3 reps in reserve.",
          "videoUrl": "https://www.youtube.com/results?search_query=machine+hip+thrust+glute+drive+technique",
          "increment": 10,
          "programSets": 3
        },
        "equipmentAlternatives": [
          {
            "name": "Machine Hip Thrust / Glute Drive",
            "muscle": "Glutes",
            "targetReps": "6–8",
            "startingWeight": "Light (find weight)",
            "notes": "Position the belt/pad across the hips, brace, and raise the hips without arching the lower back. Lower under control. Effort: finish with 2–3 reps in reserve.",
            "videoUrl": "https://www.youtube.com/results?search_query=machine+hip+thrust+glute+drive+technique",
            "increment": 10,
            "programSets": 3
          }
        ],
        "backExtensionRevision": 1,
        "rdlVersion": {
          "id": "mon__lower_b_ex_hip_thrust",
          "name": "Barbell Romanian Deadlift",
          "muscle": "Hamstrings / Glutes",
          "sets": 3,
          "targetReps": "8–10",
          "startingWeight": "Light (find weight)",
          "rest": "3 min",
          "notes": "Count the bar in total load. Brace, keep a soft knee bend, and push hips back with the bar close to your legs. Lower only as far as you can control the hinge; stand tall without leaning back. Leave 2–3 reps in reserve. For your first couple of sessions, use 2 working sets (remove one in exercise options), then build to 3.",
          "videoUrl": "https://www.youtube.com/results?search_query=barbell+romanian+deadlift+technique",
          "isOptional": false,
          "superset": null,
          "increment": 5,
          "restSeconds": 180,
          "needsBaseline": true,
          "mondayRevision": 1,
          "previousExercise": {
            "name": "Machine Hip Thrust / Glute Drive",
            "muscle": "Glutes",
            "targetReps": "6–8",
            "startingWeight": "Light (find weight)",
            "notes": "Position the belt/pad across the hips, brace, and raise the hips without arching the lower back. Lower under control. Effort: finish with 2–3 reps in reserve.",
            "videoUrl": "https://www.youtube.com/results?search_query=machine+hip+thrust+glute+drive+technique",
            "increment": 10,
            "programSets": 3
          },
          "equipmentAlternatives": [
            {
              "name": "Machine Hip Thrust / Glute Drive",
              "muscle": "Glutes",
              "targetReps": "6–8",
              "startingWeight": "Light (find weight)",
              "notes": "Position the belt/pad across the hips, brace, and raise the hips without arching the lower back. Lower under control. Effort: finish with 2–3 reps in reserve.",
              "videoUrl": "https://www.youtube.com/results?search_query=machine+hip+thrust+glute+drive+technique",
              "increment": 10,
              "programSets": 3
            }
          ]
        }
      },
      {
        "id": "mon__lower_b_ex2",
        "name": "45° Leg Press",
        "muscle": "Quads",
        "sets": 3,
        "targetReps": "6–8",
        "startingWeight": "180–230 lbs",
        "rest": "3 min",
        "notes": "45° leg press sled: feet placed low-to-mid and shoulder-width on platform; maximize knee flexion depth to target quads while keeping hips glued to the pad.",
        "videoUrl": "https://www.youtube.com/results?search_query=45+degree+leg+press+technique",
        "isOptional": false,
        "superset": {
          "id": "lower_b_leg_press_calf",
          "tag": "2A",
          "name": "Same-Machine Superset (45° Leg Press + Calves)",
          "tip": "Do 45° Leg Press warm-ups first, then start working sets with Leg Press Calf Press before alternating 45° Leg Press and Calf Press. Rest 90 seconds after each set.",
          "rest": "90 sec",
          "restSeconds": 90
        },
        "increment": 10,
        "restSeconds": 180
      },
      {
        "id": "mon__lower_b_ex5",
        "name": "Leg Press Calf Press",
        "muscle": "Calves",
        "sets": 4,
        "targetReps": "8–12",
        "startingWeight": "140–180 lbs",
        "rest": "2 min",
        "notes": "Balls of feet on lower edge of the 45° leg press platform; achieve full ankle flexion stretch with a 2-second dead stop.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+calf+press+leg+press",
        "isOptional": false,
        "superset": {
          "id": "lower_b_leg_press_calf",
          "tag": "2B",
          "name": "Same-Machine Superset (45° Leg Press + Calves)",
          "tip": "Do 45° Leg Press warm-ups first, then start working sets with Leg Press Calf Press before alternating 45° Leg Press and Calf Press. Rest 90 seconds after each set.",
          "rest": "90 sec",
          "restSeconds": 90,
          "leadWorking": true
        },
        "increment": 10,
        "restSeconds": 120
      },
      {
        "id": "mon__lower_b_ex3",
        "name": "Lying Leg Curl",
        "muscle": "Hamstrings / Glutes",
        "sets": 3,
        "targetReps": "8–12",
        "startingWeight": "70–90 lbs",
        "rest": "2 min",
        "notes": "Keep hips pinned flat into the pad; avoid hyperextending lower back; control the negative.",
        "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+lying+leg+curl",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120
      },
      {...RETIRED_MONDAY_ABDUCTION},
      {...MONDAY_HIP_ADDUCTION},
      {
        "id": "mon__lower_b_ex6",
        "name": "Machine Crunch",
        "muscle": "Abs / Core",
        "sets": 3,
        "targetReps": "10–12",
        "startingWeight": "Light (find weight)",
        "rest": "2 min",
        "notes": "Adjust the seat and pads to fit. Curl your ribcage toward your pelvis with a controlled exhale, keeping your hips steady. Return slowly and avoid pulling mainly with your arms. Leave 1–3 clean reps in reserve.",
        "videoUrl": "https://www.youtube.com/results?search_query=abdominal+crunch+machine+technique",
        "isOptional": false,
        "superset": null,
        "increment": 5,
        "restSeconds": 120,
        "needsBaseline": true,
        "mondayRevision": 1,
        "previousExercise": {
          "name": "Captain's Chair Knee Raise",
          "muscle": "Abs / Core",
          "targetReps": "10–12",
          "startingWeight": "Bodyweight",
          "notes": "Forearms locked on pads; pull knees up while actively rolling pelvis toward your chest.",
          "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+hanging+knee+raise+technique",
          "increment": 5,
          "programSets": 3
        },
        "equipmentAlternatives": [
          {
            "name": "Captain's Chair Knee Raise",
            "muscle": "Abs / Core",
            "targetReps": "10–12",
            "startingWeight": "Bodyweight",
            "notes": "Forearms locked on pads; pull knees up while actively rolling pelvis toward your chest.",
            "videoUrl": "https://www.youtube.com/results?search_query=Jeff+Nippard+hanging+knee+raise+technique",
            "increment": 5,
            "programSets": 3
          }
        ]
      }
    ]
  }
];

// Biomechanically equivalent substitutions for machine availability & variety
const EXERCISE_SUBSTITUTIONS = {
  "Converging Machine Chest Press": [
    { name: "Incline Dumbbell Bench Press", type: "Dumbbell", muscle: "Chest", targetReps: "6–8", notes: "Set bench to 30°; lower dumbbells under control; press up and slightly inward.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+incline+dumbbell+press" },
    { name: "Flat Dumbbell Bench Press", type: "Dumbbell", muscle: "Chest", targetReps: "6–8", notes: "Tuck elbows 45–60°; arch upper back; squeeze chest at top.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+bench+press" },
    { name: "Machine Pec Deck Flye", type: "Machine", muscle: "Chest", targetReps: "10–12", notes: "Seat height so handles line up with mid-chest; feel full horizontal adduction stretch.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+pec+deck+fly" },
    { name: "Smith Machine Chest Press", type: "Machine", muscle: "Chest", targetReps: "6–8", notes: "Bar tracks directly to mid-chest; full control on 2–3s negative.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+smith+machine+bench+press" }
  ],
  "Neutral-Grip Lat Pulldown": [
    { name: "Wide-Grip Lat Pulldown", type: "Cable", muscle: "Back / Lats", targetReps: "8–10", notes: "Grip just outside shoulder width; lean back 10–15°; pull bar to upper clavicle.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+wide+grip+lat+pulldown" },
    { name: "Chest-Supported Machine Row", type: "Machine", muscle: "Back / Lats", targetReps: "8–12", notes: "Chest flat against pad; pull elbows tight to ribs for lats.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+chest+supported+row" },
    { name: "One-Arm Dumbbell Row", type: "Dumbbell", muscle: "Back / Lats", targetReps: "8–10", notes: "Brace on bench; pull dumbbell toward hip pocket; full stretch at bottom.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+one+arm+dumbbell+row" },
    { name: "Dumbbell Pullover", type: "Dumbbell", muscle: "Back / Lats", targetReps: "10–12", notes: "Lie across bench; lower DB overhead feeling full lat extension.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+pullover" }
  ],
  "Chest-Supported Machine Row": [
    { name: "Neutral-Grip Seated Cable Row", type: "Cable", muscle: "Back / Lats", targetReps: "8–12", notes: "Sit tall with chest proud; pull attachment into navel; pause 1s.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+seated+cable+row" },
    { name: "Chest-Supported Dumbbell Row", type: "Dumbbell", muscle: "Back / Lats", targetReps: "8–12", notes: "Lie chest down on 30–45° incline bench; pull DBs up to ribcage.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+chest+supported+dumbbell+row" },
    { name: "T-Bar Row Machine", type: "Machine", muscle: "Back / Lats", targetReps: "8–10", notes: "Chest flat against pad; neutral grip; focus on squeezing shoulder blades.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+t+bar+row" }
  ],
  "Cable Lateral Raise": [
    { name: "Standing Dumbbell Lateral Raise", type: "Dumbbell", muscle: "Shoulders", targetReps: "10–15", notes: "Slight forward torso lean; raise DBs in scapular plane (30° forward).", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+lateral+raise" },
    { name: "Machine Lateral Raise", type: "Machine", muscle: "Shoulders", targetReps: "10–15", notes: "Seat adjusted so pivot axis aligns with shoulder joints; lead with elbows.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+machine+lateral+raise" },
    { name: "Incline Leaning Cable Lateral Raise", type: "Cable", muscle: "Shoulders", targetReps: "10–12", notes: "Pulley at knee height; lean away from cable tower for continuous tension.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+cable+lateral+raise" }
  ],
  "Triceps Rope Pushdown": [
    { name: "Straight Bar Cable Pushdown", type: "Cable", muscle: "Triceps", targetReps: "8–12", notes: "Overhand grip; lock elbows at sides; full lockout at bottom.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+straight+bar+pushdown" },
    { name: "Overhead Cable Triceps Extension", type: "Cable", muscle: "Triceps", targetReps: "10–12", notes: "Face away from high/low pulley; extend arms overhead for long head tricep stretch.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+overhead+cable+tricep+extension" },
    { name: "Standing / Seated DB Overhead Triceps Extension", type: "Dumbbell", muscle: "Triceps", targetReps: "10–12", notes: "Cup DB with both hands overhead; keep elbows pointing upward.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+overhead+dumbbell+tricep+extension" }
  ],
  "Cable Biceps Curl": [
    { name: "Standing Alternating DB Curl", type: "Dumbbell", muscle: "Biceps", targetReps: "8–12", notes: "Supinate wrists as you curl up; squeeze biceps hard at the peak.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+bicep+curl" },
    { name: "Incline Dumbbell Curl", type: "Dumbbell", muscle: "Biceps", targetReps: "8–12", notes: "Bench at 45–60°; arms hang vertical; intense stretch on long head.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+incline+dumbbell+curl" },
    { name: "Preacher Curl Machine", type: "Machine", muscle: "Biceps", targetReps: "8–12", notes: "Armpits over pad; eliminate momentum; smooth controlled contraction.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+preacher+curl" }
  ],
  "Seated Leg Curl": [
    { name: "Lying Leg Curl", type: "Machine", muscle: "Hamstrings", targetReps: "8–12", notes: "Hips pressed flat into pad; dorsiflex toes; squeeze hamstrings to glutes.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+lying+leg+curl" },
    { name: "Dumbbell Romanian Deadlift (RDL)", type: "Dumbbell", muscle: "Hamstrings", targetReps: "8–10", notes: "Soft knees; hinge hips straight back; feel deep stretch in hamstrings.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+rdl" },
    { name: "Standing Single-Leg Curl", type: "Machine", muscle: "Hamstrings", targetReps: "10–12", notes: "Single leg isolation; curl heel up to glute with steady tempo.", videoUrl: "https://www.youtube.com/results?search_query=single+leg+curl+machine" }
  ],
  "Leg Extension": [
    { name: "Goblet Squat (Heels Elevated)", type: "Dumbbell", muscle: "Quads", targetReps: "10–12", notes: "Elevate heels on 5lb plates; torso upright; knee flexion isolates quads.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+goblet+squat" },
    { name: "Bulgarian Split Squat", type: "Dumbbell", muscle: "Quads", targetReps: "8–10", notes: "Rear foot on bench; stay upright to target front quad.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+bulgarian+split+squat" },
    { name: "Sissy Squat (Machine/Bodyweight)", type: "Bodyweight", muscle: "Quads", targetReps: "10–12", notes: "Lean back maintaining straight hip line; intense rectus femoris stretch.", videoUrl: "https://www.youtube.com/results?search_query=sissy+squat+technique" }
  ],
  "Neutral-Grip Seated Cable Row": [
    { name: "Chest-Supported Machine Row", type: "Machine", muscle: "Back / Lats", targetReps: "8–12", notes: "Pad adjusted; elbows tight to sides for lats.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+chest+supported+row" },
    { name: "One-Arm Dumbbell Row", type: "Dumbbell", muscle: "Back / Lats", targetReps: "8–10", notes: "Brace on bench; pull DB to hip pocket; control the stretch.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+one+arm+dumbbell+row" },
    { name: "T-Bar Row Machine", type: "Machine", muscle: "Back / Lats", targetReps: "8–10", notes: "Neutral grip; pull into abdomen.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+t+bar+row" }
  ],
  "Lat Pulldown (Wide-Grip)": [
    { name: "Neutral-Grip Lat Pulldown", type: "Cable", muscle: "Back / Lats", targetReps: "8–10", notes: "Close parallel grip; pull to upper chest; intense lat stretch.", videoUrl: "https://www.youtube.com/results?search_query=neutral+grip+lat+pulldown" },
    { name: "Single-Arm Cable Lat Pulldown", type: "Cable", muscle: "Back / Lats", targetReps: "10–12", notes: "Kneeling at cable; unilateral focus for lat mind-muscle connection.", videoUrl: "https://www.youtube.com/results?search_query=single+arm+cable+pulldown" },
    { name: "Straight-Arm Cable Lat Pushdown", type: "Cable", muscle: "Back / Lats", targetReps: "10–15", notes: "Hips hinged; sweep bar down in arc to thighs.", videoUrl: "https://www.youtube.com/results?search_query=straight+arm+lat+pulldown" }
  ],
  "Incline Overhead Cable Triceps Extension": [
    { name: "Triceps Rope Pushdown", type: "Cable", muscle: "Triceps", targetReps: "8–12", notes: "Lock elbows at ribs; spread rope at bottom.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+tricep+pushdown" },
    { name: "Standing / Seated DB Overhead Triceps Extension", type: "Dumbbell", muscle: "Triceps", targetReps: "10–12", notes: "Both hands cup DB overhead; deep elbow flexion.", videoUrl: "https://www.youtube.com/results?search_query=overhead+dumbbell+tricep+extension" },
    { name: "Skull Crushers (Dumbbell or EZ-Bar)", type: "Free Weight", muscle: "Triceps", targetReps: "8–12", notes: "Lie flat; lower weight towards forehead; extend back up.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+skull+crushers" }
  ],
  "Cable Bayesian / Behind-the-Back Curl": [
    { name: "Incline Dumbbell Curl", type: "Dumbbell", muscle: "Biceps", targetReps: "8–12", notes: "Bench at 45–60°; arms hang vertical behind torso.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+incline+dumbbell+curl" },
    { name: "Cable Biceps Curl", type: "Cable", muscle: "Biceps", targetReps: "8–12", notes: "Facing low pulley; elbows locked slightly forward.", videoUrl: "https://www.youtube.com/results?search_query=cable+bicep+curl" },
    { name: "Standing Alternating DB Curl", type: "Dumbbell", muscle: "Biceps", targetReps: "8–12", notes: "Supinate at top of contraction.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+bicep+curl" }
  ],
  "Lying Leg Curl": [
    { name: "Seated Leg Curl", type: "Machine", muscle: "Hamstrings", targetReps: "8–12", notes: "Thigh pad firmly locked; dorsiflex feet; curl heels under.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+seated+leg+curl" },
    { name: "Dumbbell Romanian Deadlift (RDL)", type: "Dumbbell", muscle: "Hamstrings", targetReps: "8–10", notes: "Push hips back; keep back flat; feel hamstring tension.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+rdl" },
    { name: "Swiss Ball / Slider Leg Curl", type: "Bodyweight", muscle: "Hamstrings", targetReps: "10–15", notes: "Bridge hips and curl heels toward glutes.", videoUrl: "https://www.youtube.com/results?search_query=swiss+ball+leg+curl" }
  ],
  "Leg Press": [
    { name: "Hack Squat", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–12", notes: "Shoulders snug against pads; descent to parallel.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+hack+squat" },
    { name: "Smith Machine Squat", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–10", notes: "Bar on upper traps; feet slightly forward; deep squat.", videoUrl: "https://www.youtube.com/results?search_query=smith+machine+squat" },
    { name: "Dumbbell Goblet Squat", type: "Dumbbell", muscle: "Quads / Glutes", targetReps: "10–12", notes: "Hold heavy dumbbell at chest; controlled reps.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+goblet+squat" }
  ],
  "Seated Calf Raise": [
    { name: "Standing / Leg Press Calf Raise", type: "Machine", muscle: "Calves", targetReps: "10–15", notes: "Full range of motion; hold bottom stretch 2 seconds.", videoUrl: "https://www.youtube.com/results?search_query=standing+calf+raise" },
    { name: "Leg Press Calf Press", type: "Machine", muscle: "Calves", targetReps: "12–15", notes: "Balls of feet on bottom edge; deep stretch and peak extension.", videoUrl: "https://www.youtube.com/results?search_query=leg+press+calf+raise" }
  ],
  "Cable Face Pull (Rear Delts & Posture)": [
    { name: "Standing Bent-Over DB Rear Delt Flye", type: "Dumbbell", muscle: "Shoulders", targetReps: "10–12", notes: "Hinge at hips; sweep DBs out leading with pinkies; squeeze rear delts.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+rear+delt+flye" },
    { name: "Machine Reverse Pec Deck / Rear Delt", type: "Machine", muscle: "Shoulders", targetReps: "10–12", notes: "Chest flat against pad; pull handles back horizontally in line with shoulders.", videoUrl: "https://www.youtube.com/results?search_query=reverse+pec+deck" },
    { name: "Incline Prone DB Row to Chest", type: "Dumbbell", muscle: "Shoulders / Upper Back", targetReps: "10–12", notes: "Chest down on 30° incline; flare elbows 70° pulling to chest line.", videoUrl: "https://www.youtube.com/results?search_query=incline+rear+delt+row" }
  ],
  "Hack Squat": [
    { name: "45° Leg Press", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–12", notes: "Feet shoulder-width on lower platform; depth to 90° knee angle.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+leg+press" },
    { name: "Smith Machine Squat", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–10", notes: "Feet slightly in front of bar; upright torso; deep knee flexion.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+smith+machine+squat" },
    { name: "Dumbbell Goblet Squat (Heels Elevated)", type: "Dumbbell", muscle: "Quads / Glutes", targetReps: "10–12", notes: "Heavy DB held at chest; heels on 5lb plates; squat between knees with control.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+goblet+squat" }
  ],
  "Standing / Leg Press Calf Raise": [
    { name: "Seated Calf Raise", type: "Machine", muscle: "Calves", targetReps: "12–15", notes: "Knees bent 90°; targets soleus; 2s pause at bottom stretch.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+seated+calf+raise" },
    { name: "Leg Press Calf Press", type: "Machine", muscle: "Calves", targetReps: "12–15", notes: "Balls of feet on lower edge of sled; full ankle flexion and extension.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+leg+press+calf+raise" },
    { name: "Single-Leg Dumbbell Calf Raise", type: "Dumbbell", muscle: "Calves", targetReps: "12–15", notes: "Hold DB in working hand; stand on step; pause at deep stretch.", videoUrl: "https://www.youtube.com/results?search_query=single+leg+calf+raise" }
  ],
  "Kneeling Cable Crunch": [
    { name: "Machine Crunch", type: "Machine", muscle: "Abs / Core", targetReps: "10–15", notes: "Seat adjusted; curl ribs toward pelvis; avoid pulling with arms.", videoUrl: "https://www.youtube.com/results?search_query=machine+ab+crunch+technique" },
    { name: "Captain's Chair Knee Raise", type: "Bodyweight", muscle: "Abs / Core", targetReps: "10–12", notes: "Forearms braced; tuck pelvis up toward sternum.", videoUrl: "https://www.youtube.com/results?search_query=hanging+knee+raise" },
    { name: "Decline Bench Sit-Up", type: "Bodyweight", muscle: "Abs / Core", targetReps: "12–15", notes: "Cross arms on chest; round spine smoothly as you curl up.", videoUrl: "https://www.youtube.com/results?search_query=decline+sit+up+technique" }
  ],
  "Smith Machine Incline Press (30°)": [
    { name: "Incline Dumbbell Bench Press", type: "Dumbbell", muscle: "Chest", targetReps: "6–8", notes: "Set bench to 30°; lower DBs under control; press up and slightly inward.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+incline+dumbbell+press" },
    { name: "Converging Machine Incline Press", type: "Machine", muscle: "Chest", targetReps: "6–8", notes: "Seat height so handles line up with upper chest; full extension at top.", videoUrl: "https://www.youtube.com/results?search_query=incline+chest+press+machine" },
    { name: "Flat Dumbbell Bench Press", type: "Dumbbell", muscle: "Chest", targetReps: "6–8", notes: "Tuck elbows 45–60°; arch upper back; squeeze chest at top.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+bench+press" }
  ],
  "Half-Kneeling Single-Arm Pulldown": [
    { name: "Neutral-Grip Lat Pulldown", type: "Cable", muscle: "Back / Lats", targetReps: "8–10", notes: "Close grip attachment; pull elbows into sides.", videoUrl: "https://www.youtube.com/results?search_query=neutral+grip+lat+pulldown" },
    { name: "Chest-Supported Machine Row", type: "Machine", muscle: "Back / Lats", targetReps: "8–12", notes: "Pad adjusted; elbows tight to sides for lats.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+chest+supported+row" },
    { name: "One-Arm Dumbbell Row", type: "Dumbbell", muscle: "Back / Lats", targetReps: "8–10", notes: "Brace hand and knee on bench; pull dumbbell toward hip pocket.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+one+arm+dumbbell+row" }
  ],
  "Machine Overhead Shoulder Press": [
    { name: "Seated Dumbbell Shoulder Press", type: "Dumbbell", muscle: "Shoulders", targetReps: "8–10", notes: "Bench at 75–80°; press dumbbells overhead without clanking.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+shoulder+press" },
    { name: "Smith Machine Overhead Press", type: "Machine", muscle: "Shoulders", targetReps: "8–10", notes: "Seat adjusted; bar passes just in front of nose; elbows tucked 30°.", videoUrl: "https://www.youtube.com/results?search_query=smith+machine+shoulder+press" },
    { name: "Standing Dumbbell Overhead Press", type: "Dumbbell", muscle: "Shoulders", targetReps: "8–10", notes: "Core braced; press overhead with clean vertical bar path.", videoUrl: "https://www.youtube.com/results?search_query=standing+dumbbell+overhead+press" }
  ],
  "Machine Pec Deck Flye": [
    { name: "Standing Cable Crossover / Fly", type: "Cable", muscle: "Chest", targetReps: "10–12", notes: "Pulleys at mid height; hug-a-tree motion; squeeze inner pecs.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+cable+crossover" },
    { name: "Flat Dumbbell Fly", type: "Dumbbell", muscle: "Chest", targetReps: "10–12", notes: "Slight bend in elbows; deep chest stretch at bottom; squeeze up.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+dumbbell+fly" },
    { name: "Incline Cable Fly", type: "Cable", muscle: "Chest", targetReps: "10–12", notes: "Bench at 30°; cables pull from low position up across upper chest.", videoUrl: "https://www.youtube.com/results?search_query=incline+cable+fly" }
  ],
  "Overhead Cable Triceps Extension": [
    { name: "Triceps Rope Pushdown", type: "Cable", muscle: "Triceps", targetReps: "8–12", notes: "Lock elbows at ribs; spread rope at bottom.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+tricep+pushdown" },
    { name: "Standing / Seated DB Overhead Triceps Extension", type: "Dumbbell", muscle: "Triceps", targetReps: "10–12", notes: "Both hands cup DB overhead; deep elbow flexion.", videoUrl: "https://www.youtube.com/results?search_query=overhead+dumbbell+tricep+extension" },
    { name: "Skull Crushers (Dumbbell or EZ-Bar)", type: "Free Weight", muscle: "Triceps", targetReps: "8–12", notes: "Lie flat; lower weight towards forehead; extend back up.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+skull+crushers" }
  ],
  "Incline / Bayesian Cable Curl": [
    { name: "Incline Dumbbell Curl", type: "Dumbbell", muscle: "Biceps", targetReps: "8–12", notes: "Bench at 45–60°; arms hang vertical behind torso for deep stretch.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+incline+dumbbell+curl" },
    { name: "Cable Biceps Curl", type: "Cable", muscle: "Biceps", targetReps: "8–12", notes: "Facing low pulley; elbows locked slightly forward.", videoUrl: "https://www.youtube.com/results?search_query=cable+bicep+curl" },
    { name: "Standing Alternating DB Curl", type: "Dumbbell", muscle: "Biceps", targetReps: "8–12", notes: "Supinate wrists as you curl up; squeeze biceps hard at peak.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+bicep+curl" }
  ],
  "Standing Dumbbell Overhead Press": [
    { name: "Machine Overhead Shoulder Press", type: "Machine", muscle: "Shoulders", targetReps: "8–10", notes: "Set seat low; drive straight up without hyper-arching lower back. Keep 2 reps in reserve to stay fresh for Sunday DB shoulders & arms.", videoUrl: "https://www.youtube.com/results?search_query=machine+overhead+press" },
    { name: "Seated Dumbbell Shoulder Press", type: "Dumbbell", muscle: "Shoulders", targetReps: "8–10", notes: "Seated on bench/chair; press dumbbells overhead with control.", videoUrl: "https://www.youtube.com/results?search_query=seated+dumbbell+shoulder+press" },
    { name: "Smith Machine Overhead Press", type: "Machine", muscle: "Shoulders", targetReps: "8–10", notes: "Bar clears nose; elbows tucked 30° into scapular plane.", videoUrl: "https://www.youtube.com/results?search_query=smith+machine+overhead+press" }
  ],
  "Standing Dumbbell Lateral Raise": [
    { name: "Cable Lateral Raise", type: "Cable", muscle: "Shoulders", targetReps: "10–12", notes: "Pulley at wrist/knee height; lead with elbows for side delt isolation.", videoUrl: "https://www.youtube.com/results?search_query=cable+lateral+raise" },
    { name: "Machine Lateral Raise", type: "Machine", muscle: "Shoulders", targetReps: "10–15", notes: "Align pivot with shoulder axis; smooth continuous tension.", videoUrl: "https://www.youtube.com/results?search_query=machine+lateral+raise" },
    { name: "Leaning Dumbbell Lateral Raise", type: "Dumbbell", muscle: "Shoulders", targetReps: "10–12", notes: "Hold pole/rack with one hand; lean away 15° to alter resistance curve.", videoUrl: "https://www.youtube.com/results?search_query=leaning+dumbbell+lateral+raise" }
  ],
  "Standing Dumbbell Biceps / Hammer Curl": [
    { name: "Standing Dumbbell Zottman Curl", type: "Dumbbell", muscle: "Biceps / Forearms", targetReps: "10–12", notes: "Curl up with supinated grip; rotate wrists down at the peak; lower slowly on the negative.", videoUrl: "https://www.youtube.com/results?search_query=zottman+curl+technique" },
    { name: "Cable Biceps Curl", type: "Cable", muscle: "Biceps", targetReps: "8–12", notes: "Straight bar or rope; maintain strict elbow position.", videoUrl: "https://www.youtube.com/results?search_query=cable+bicep+curl" },
    { name: "Incline Dumbbell Curl", type: "Dumbbell", muscle: "Biceps", targetReps: "8–12", notes: "Incline bench 45°; maximum stretch on bicep head.", videoUrl: "https://www.youtube.com/results?search_query=incline+dumbbell+curl" },
    { name: "Preacher Curl Machine", type: "Machine", muscle: "Biceps", targetReps: "8–12", notes: "Armpits over pad; eliminate shoulder momentum.", videoUrl: "https://www.youtube.com/results?search_query=preacher+curl" }
  ],
  "Standing / Seated DB Overhead Triceps Extension": [
    { name: "Triceps Rope Pushdown", type: "Cable", muscle: "Triceps", targetReps: "8–12", notes: "Lock elbows at sides; flare rope at full extension.", videoUrl: "https://www.youtube.com/results?search_query=tricep+rope+pushdown" },
    { name: "Overhead Cable Triceps Extension", type: "Cable", muscle: "Triceps", targetReps: "10–12", notes: "Step forward from high/mid pulley; extend arms overhead.", videoUrl: "https://www.youtube.com/results?search_query=overhead+cable+tricep+extension" },
    { name: "Bench Dips (Bodyweight)", type: "Bodyweight", muscle: "Triceps", targetReps: "10–15", notes: "Hands on bench behind hips; lower to 90° elbow bend; press up.", videoUrl: "https://www.youtube.com/results?search_query=bench+dips" }
  ],
  "Standing Bent-Over DB Rear Delt Flye": [
    { name: "Cable Face Pull (Rear Delts & Posture)", type: "Cable", muscle: "Shoulders", targetReps: "10–12", notes: "Rope to eye level; pull toward face while spreading elbows wide.", videoUrl: "https://www.youtube.com/results?search_query=face+pull" },
    { name: "Machine Reverse Pec Deck", type: "Machine", muscle: "Shoulders", targetReps: "10–12", notes: "Chest against pad; pull handles back horizontally.", videoUrl: "https://www.youtube.com/results?search_query=reverse+pec+deck" },
    { name: "Prone Incline DB Rear Delt Flye", type: "Dumbbell", muscle: "Shoulders", targetReps: "10–12", notes: "Lie face down on 30° incline; sweep dumbbells wide.", videoUrl: "https://www.youtube.com/results?search_query=incline+rear+delt+flye" }
  ],
  "Machine Hip Thrust / Glute Drive": [
    { name: "Barbell Hip Thrust", type: "Barbell", muscle: "Glutes", targetReps: "8–10", notes: "Upper back against bench, bar padded across hips; drive hips to horizontal.", videoUrl: "https://www.youtube.com/results?search_query=barbell+hip+thrust" },
    { name: "Dumbbell Romanian Deadlift (RDL)", type: "Dumbbell", muscle: "Glutes / Hamstrings", targetReps: "8–10", notes: "Push hips back with soft knees; feel glute and hamstring stretch.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+rdl" },
    { name: "Cable Pull-Through", type: "Cable", muscle: "Glutes", targetReps: "10–12", notes: "Face away from low pulley; hinge hips back; snap hips forward to lockout.", videoUrl: "https://www.youtube.com/results?search_query=cable+pull+through" },
    { name: "45° Back Extension (Glute Focus)", type: "Machine", muscle: "Glutes", targetReps: "10–12", notes: "Turn toes out 30°; round upper back slightly to isolate glutes.", videoUrl: "https://www.youtube.com/results?search_query=45+degree+back+extension+for+glutes" }
  ],
  "45° Leg Press": [
    { name: "Horizontal Leg Press", type: "Machine", muscle: "Quads", targetReps: "6–8", notes: "Feet placed low-to-mid and shoulder-width on platform; maximize knee flexion depth to target quads while keeping hips glued to the pad.", videoUrl: "https://www.youtube.com/results?search_query=Jeff+Nippard+leg+press+technique" },
    { name: "Hack Squat", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–10", notes: "Back glued to pad; descend under control; drive through midfoot.", videoUrl: "https://www.youtube.com/results?search_query=hack+squat" },
    { name: "Smith Machine Squat", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–10", notes: "Feet slightly forward of bar; upright torso; smooth squat cadence.", videoUrl: "https://www.youtube.com/results?search_query=smith+machine+squat" },
    { name: "Dumbbell Goblet Squat", type: "Dumbbell", muscle: "Quads / Glutes", targetReps: "10–12", notes: "Hold heavy DB at chest; keep chest proud; deep controlled squat.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+goblet+squat" }
  ],
  "Horizontal Leg Press": [
    { name: "45° Leg Press", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–12", notes: "Feet shoulder-width on platform; lower sled to 90° knee angle.", videoUrl: "https://www.youtube.com/results?search_query=45+degree+leg+press" },
    { name: "Hack Squat", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–10", notes: "Back glued to pad; descend under control; drive through midfoot.", videoUrl: "https://www.youtube.com/results?search_query=hack+squat" },
    { name: "Dumbbell Goblet Squat", type: "Dumbbell", muscle: "Quads / Glutes", targetReps: "10–12", notes: "Hold heavy DB at chest; keep chest proud; deep controlled squat.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+goblet+squat" },
    { name: "Smith Machine Squat", type: "Machine", muscle: "Quads / Glutes", targetReps: "8–10", notes: "Feet slightly forward of bar; upright torso; smooth squat cadence.", videoUrl: "https://www.youtube.com/results?search_query=smith+machine+squat" }
  ],
  "Leg Press Calf Press": [
    { name: "Standing / Leg Press Calf Raise", type: "Machine", muscle: "Calves", targetReps: "10–15", notes: "Full stretch at bottom; pause 2s; explode onto balls of feet.", videoUrl: "https://www.youtube.com/results?search_query=standing+calf+raise" },
    { name: "Seated Calf Raise", type: "Machine", muscle: "Calves", targetReps: "12–15", notes: "Knees bent 90°; targets soleus muscle; full stretch pause.", videoUrl: "https://www.youtube.com/results?search_query=seated+calf+raise" },
    { name: "Single-Leg Dumbbell Calf Raise", type: "Dumbbell", muscle: "Calves", targetReps: "12–15", notes: "Hold dumbbell on working side; ball of foot on step; deep pause.", videoUrl: "https://www.youtube.com/results?search_query=single+leg+calf+raise" }
  ],
  "Barbell Romanian Deadlift": [
    { name: "Dumbbell Romanian Deadlift (RDL)", type: "Dumbbell", muscle: "Hamstrings / Glutes", targetReps: "8–10", notes: "Hold dumbbells close to your legs and hinge under control.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+rdl+technique" },
    { name: "Smith Machine Romanian Deadlift", type: "Machine", muscle: "Hamstrings / Glutes", targetReps: "8–10", notes: "Set up for a controlled hip hinge with the bar close to your legs.", videoUrl: "https://www.youtube.com/results?search_query=smith+machine+romanian+deadlift" }
  ],
  "Seated Hip Abduction": [
    { name: "Standing Cable Hip Abduction", type: "Cable", muscle: "Glutes", targetReps: "12–20", notes: "Use an ankle strap and move the leg outward without leaning your torso.", videoUrl: "https://www.youtube.com/results?search_query=standing+cable+hip+abduction" }
  ],
  "Seated Hip Adduction": [
    { name: "Standing Cable Hip Adduction", type: "Cable", muscle: "Adductors / Glutes", targetReps: "12–20", notes: "Use an ankle strap and pull the working leg across your midline with a steady torso.", videoUrl: "https://www.youtube.com/results?search_query=standing+cable+hip+adduction" },
    { name: "Copenhagen Adductor Plank / Raise", type: "Bodyweight", muscle: "Adductors / Glutes", targetReps: "10–15", notes: "Top leg supported on a bench; lift hips smoothly to work the inner thigh.", videoUrl: "https://www.youtube.com/results?search_query=copenhagen+plank+adductors" }
  ],
  "Machine Crunch": [
    { name: "Kneeling Cable Crunch", type: "Cable", muscle: "Abs / Core", targetReps: "10–12", notes: "Curl your ribcage toward your pelvis without swinging your hips.", videoUrl: "https://www.youtube.com/results?search_query=kneeling+cable+crunch" }
  ],
  "Standing Dumbbell Romanian Deadlift (RDL)": [
    { name: "Barbell Romanian Deadlift", type: "Barbell", muscle: "Hamstrings / Glutes", targetReps: "8–10", notes: "Keep bar skimming shins; push hips back; maintain flat back.", videoUrl: "https://www.youtube.com/results?search_query=barbell+rdl+technique" },
    { name: "45° Back Extension (Glute & Hamstring Focus)", type: "Machine", muscle: "Glutes / Hamstrings", targetReps: "10–12", notes: "Hinge at hips; round upper back slightly to maximize glute contraction.", videoUrl: "https://www.youtube.com/results?search_query=45+degree+back+extension+for+glutes" },
    { name: "Cable Pull-Through", type: "Cable", muscle: "Glutes / Hamstrings", targetReps: "10–12", notes: "Face away from low pulley; hinge hips back; snap hips forward into lockout.", videoUrl: "https://www.youtube.com/results?search_query=cable+pull+through" }
  ],
  "45-Degree Back Extension": [
    { name: "Standing Dumbbell Romanian Deadlift (RDL)", type: "Dumbbell", muscle: "Glutes / Hamstrings", targetReps: "8–10", notes: "Push hips back; keep back flat; feel deep stretch in hamstrings and glutes.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+rdl" },
    { name: "Seated Leg Curl", type: "Machine", muscle: "Hamstrings", targetReps: "8–12", notes: "Thigh pad firmly clamped; curl heels smoothly under seat.", videoUrl: "https://www.youtube.com/results?search_query=seated+leg+curl" },
    { name: "Cable Pull-Through", type: "Cable", muscle: "Glutes / Hamstrings", targetReps: "10–12", notes: "Hinge hips back with rope between legs; extend hips forward.", videoUrl: "https://www.youtube.com/results?search_query=cable+pull+through" }
  ],
  "45° Back Extension (Glute & Hamstring Focus)": [
    { name: "Standing Dumbbell Romanian Deadlift (RDL)", type: "Dumbbell", muscle: "Glutes / Hamstrings", targetReps: "8–10", notes: "Push hips back; keep back flat; feel deep stretch in hamstrings and glutes.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+rdl" },
    { name: "Seated Leg Curl", type: "Machine", muscle: "Hamstrings", targetReps: "8–12", notes: "Thigh pad firmly clamped; curl heels smoothly under seat.", videoUrl: "https://www.youtube.com/results?search_query=seated+leg+curl" },
    { name: "Cable Pull-Through", type: "Cable", muscle: "Glutes / Hamstrings", targetReps: "10–12", notes: "Hinge hips back with rope between legs; extend hips forward.", videoUrl: "https://www.youtube.com/results?search_query=cable+pull+through" }
  ],
  "Captain's Chair Knee Raise": [
    { name: "Kneeling Cable Crunch", type: "Cable", muscle: "Abs / Core", targetReps: "10–12", notes: "Anchor hips in place; actively round ribcage down into pelvis.", videoUrl: "https://www.youtube.com/results?search_query=kneeling+cable+crunch" },
    { name: "Hanging Knee / Leg Raise", type: "Bodyweight", muscle: "Abs / Core", targetReps: "10–12", notes: "Hang from pull-up bar; curl pelvis up towards sternum.", videoUrl: "https://www.youtube.com/results?search_query=hanging+knee+raise" },
    { name: "Decline Bench Sit-Up", type: "Bodyweight", muscle: "Abs / Core", targetReps: "12–15", notes: "Cross arms on chest; round spine smoothly as you curl up.", videoUrl: "https://www.youtube.com/results?search_query=decline+sit+up" }
  ],
  "Standing Dumbbell Reverse Curl": [
    { name: "Seated DB Wrist Curl (on Thighs)", type: "Dumbbell", muscle: "Forearms", targetReps: "12–15", notes: "Forearms resting on thighs or chair, palms facing up; curl wrists upward for deep wrist flexor thickness.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+wrist+curl+technique" },
    { name: "Standing Dumbbell Zottman Curl", type: "Dumbbell", muscle: "Biceps / Forearms", targetReps: "10–12", notes: "Supinated curl up (biceps overload), rotate palms down at top, slow controlled pronated negative (brachioradialis).", videoUrl: "https://www.youtube.com/results?search_query=zottman+curl+technique" },
    { name: "Dumbbell Hammer Finger Curl", type: "Dumbbell", muscle: "Forearms", targetReps: "12–15", notes: "Hold dumbbells in neutral grip; let fingers open down to fingertips, then curl fingers closed into strong squeeze.", videoUrl: "https://www.youtube.com/results?search_query=dumbbell+finger+curls+forearms" }
  ]
};

const EXERCISE_ALIASES = {
  "Pec Fly Machine": "Machine Pec Deck Flye",
  "Machine Ab Crunch": "Machine Crunch",
  "Standing Overhead DB Triceps Extension": "Standing / Seated DB Overhead Triceps Extension",
  "Standing Calf Raise Machine": "Standing / Leg Press Calf Raise",
  "Seated Calf Raise Machine": "Seated Calf Raise",
  "Cable Face Pull": "Cable Face Pull (Rear Delts & Posture)",
  "Hack Squat Machine": "Hack Squat",
  "Hack Squat (or 45° Leg Press)": "Hack Squat",
  "Standing Overhead DB Press": "Standing Dumbbell Overhead Press",
  "Cable Bayian / Behind-the-Back Curl": "Cable Bayesian / Behind-the-Back Curl",
  "Incline / Bayonet Cable Curl": "Incline / Bayesian Cable Curl",
  "Hack Squat (or Leg Press)": "Hack Squat",
  "Standing Calf Raise": "Standing / Leg Press Calf Raise",
  "Cable Crunch": "Kneeling Cable Crunch",
  "Machine Shoulder Press": "Machine Overhead Shoulder Press",
  "Horizontal Leg Press": "45° Leg Press"
};

// Keep the previous equipment family for swaps and pre-v46 draft identification.
const LIFTLOG_DEFAULTS = {
  wed___upper_a_opt_facepull: 'Machine Reverse Pec Deck / Rear Delt',
  sat___upper_b_ex1: 'Incline Dumbbell Bench Press',
  sat___upper_b_ex3: 'Seated Dumbbell Shoulder Press',
  sun___db_arms_ex2: 'Leaning Dumbbell Lateral Raise',
  mon__lower_b_ex2: '45° Leg Press'
};
const V49_ROUTINE = V45_ROUTINE.map(day => ({
  ...day,
  exercises: day.exercises.map(ex => {
    const name = LIFTLOG_DEFAULTS[ex.id];
    if (!name) return ex;
    if (ex.id === 'mon__lower_b_ex2') return { ...ex, targetReps: '8–12' };
    const sub = EXERCISE_SUBSTITUTIONS[ex.name].find(item => item.name === name);
    const { name: oldName, muscle, targetReps, increment, notes, videoUrl, startingWeight } = ex;
    const previous = { name: oldName, muscle, targetReps, increment, notes, videoUrl, startingWeight };
    return {
      ...ex, name, muscle: sub.muscle, targetReps: sub.targetReps, notes: sub.notes, videoUrl: sub.videoUrl,
      increment: 5, startingWeight: '', needsBaseline: true, equipmentAlternatives: [previous]
    };
  })
}));

// Separate slots, shared equipment names. The retired Monday back-extension
// metadata must never be inherited by Friday's abduction machine.
const FRIDAY_HIP_EXERCISES = [RETIRED_MONDAY_ABDUCTION, MONDAY_HIP_ADDUCTION].map(
  ({ mondayRevision, previousExercise, equipmentAlternatives, ...exercise }, i) => ({
    ...exercise, id: i === 0 ? 'fri___lower_a_ex_abduction' : 'fri___lower_a_ex_adduction'
  })
);

function addFridayHipExercises(day) {
  if (!day || day.id !== 'fri___lower_a' || day.fridayHipVersion === 1) return;
  const missing = FRIDAY_HIP_EXERCISES.filter(ex => !day.exercises.some(item =>
    item.id === ex.id || item.name.trim().toLowerCase() === ex.name.toLowerCase()));
  const crunch = day.exercises.findIndex(ex => ex.id === 'fri___lower_a_ex5');
  day.exercises.splice(crunch < 0 ? day.exercises.length : crunch, 0, ...missing.map(ex => ({ ...ex })));
  day.fridayHipVersion = 1;
}

addFridayHipExercises(V49_ROUTINE.find(day => day.id === 'fri___lower_a'));

// Keep the v49 Sunday and its original IDs intact for old sessions and the home option.
// Gym exercises have separate IDs and require a load on their own equipment.
function workoutPair(id, tag, name, restSeconds, tip) {
  return { id, tag, name, restSeconds, rest: `${restSeconds} sec`, tip };
}

function gymLift(id, name, muscle, sets, targetReps, notes, superset = null, restSeconds = 120) {
  return {
    id, name, muscle, sets, targetReps, notes, superset, isOptional: false,
    startingWeight: '', needsBaseline: true, increment: 5,
    restSeconds, rest: restSeconds === 120 ? '2 min' : `${restSeconds} sec`,
    ...(restSeconds < 120 ? { minRestSeconds: restSeconds } : {}),
    videoUrl: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' technique')
  };
}

const flyePair = tag => workoutPair('upper_b_chest_side', tag, 'Chest + Side Delts', 60,
  'Alternate for three rounds, then finish with the fourth flye set. Rest 60 seconds after each set.');
const stretchPair = tag => workoutPair('arms_stretch', tag, 'Overhead Extension + Bayesian Curl', 60,
  'Warm up with light sets, then alternate. Rest 60 seconds after each exercise.');
const machinePair = tag => workoutPair('arms_machines', tag, 'Dip + Preacher Curl', 75,
  'Alternate machines. Rest 75 seconds after each exercise.');
const cablePair = tag => workoutPair('arms_cables', tag, 'Crossbody Extension + Hammer Curl', 60,
  'Train both sides before resting. Rest 60 seconds after each exercise.');

const SATURDAY_DELTS = [
  gymLift('sat___upper_b_lateral', 'Machine Lateral Raise', 'Side Delts', 3, '10–15',
    'Align your shoulders with the pivots. Lead with the elbows, keep shoulders down and lower under control.', flyePair('5B')),
  gymLift('sat___upper_b_rear', 'Machine Reverse Pec Deck / Rear Delt', 'Rear Delts', 2, '10–15',
    'Keep your chest against the pad. Sweep the handles out with soft elbows and avoid shrugging.', null, 75)
];

const SUNDAY_ARMS = {
  id: 'sun___arms', title: 'Sun - Arms', tag: 'Arms',
  exercises: [
    gymLift('sun___arms_overhead', 'Overhead Cable Triceps Extension', 'Triceps', 3, '10–15',
      'Start with light warm-ups. Keep upper arms steady and lower for 2–3 seconds into a comfortable stretch. Leave two reps in reserve through the first two Sundays.', stretchPair('1A')),
    gymLift('sun___arms_bayesian', 'Bayesian Cable Curl', 'Biceps', 3, '10–15',
      'Face away from the low pulley. Keep your palm up and upper arm slightly behind you. Control the return. Log both sides as one set.', stretchPair('1B')),
    gymLift('sun___arms_dip', 'Seated Triceps Dip Machine', 'Triceps', 3, '8–12',
      'Stay upright with elbows close. Use a comfortable depth. Swap to V-bar pushdowns if your chest or shoulders limit you after Saturday.', machinePair('2A')),
    gymLift('sun___arms_preacher', 'Machine Preacher Curl', 'Biceps', 3, '8–12',
      'Keep upper arms against the pad. Lower slowly and change direction without bouncing.', machinePair('2B')),
    gymLift('sun___arms_crossbody', 'Single-Arm Crossbody Cable Triceps Extension', 'Triceps', 3, '10–15',
      'Keep the upper arm steady. Extend diagonally across your body, then return under control. Log both sides as one set.', cablePair('3A')),
    gymLift('sun___arms_hammer', 'Cable Rope Hammer Curl', 'Biceps', 3, '10–15',
      'Keep a neutral grip and straight wrists. Curl without swinging or leaning back. Lower slowly.', cablePair('3B')),
    gymLift('sun___arms_reverse', 'EZ-Bar Reverse Curl', 'Forearms', 2, '10–15',
      'Use an overhand grip, keep wrists neutral and pin elbows to your sides. Leave one or two clean reps in reserve.', null, 75)
  ]
};

function addGymAlternatives(lift, alternatives) {
  const choices = alternatives.map(([name, type, notes]) => ({
    name, type, notes, muscle: lift.muscle, targetReps: lift.targetReps,
    videoUrl: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' technique')
  }));
  const existing = EXERCISE_SUBSTITUTIONS[lift.name] || [];
  EXERCISE_SUBSTITUTIONS[lift.name] = [...choices, ...existing.filter(sub => !choices.some(choice => choice.name === sub.name))];
}

addGymAlternatives(SATURDAY_DELTS[0], [
  ['Cable Lateral Raise', 'Cable', 'Raise the elbow out to the side, keeping the shoulder down.'],
  ['Leaning Dumbbell Lateral Raise', 'Dumbbell', 'Hold a support, lean slightly away and lift without swinging.']
]);
addGymAlternatives(SATURDAY_DELTS[1], [
  ['Chest-Supported DB Rear Flye', 'Dumbbell', 'Lie against an incline bench and sweep the arms wide.'],
  ['Cable Rear-Delt Flye', 'Cable', 'Reach across to opposite cables, then open with elbows slightly bent.']
]);
addGymAlternatives(SUNDAY_ARMS.exercises[0], [
  ['Standing / Seated DB Overhead Triceps Extension', 'Dumbbell', 'Sit upright and lower the dumbbell behind your head with elbows steady.'],
  ['EZ-Bar French Press', 'Barbell', 'Use a comfortable grip and lower the bar slowly behind the head.']
]);
addGymAlternatives(SUNDAY_ARMS.exercises[1], [
  ['Incline Dumbbell Curl', 'Dumbbell', 'Set the bench to 45°. Keep your upper arms behind your torso.'],
  ['Cable Biceps Curl', 'Cable', 'Face the low pulley and curl without moving your upper arms.']
]);
addGymAlternatives(SUNDAY_ARMS.exercises[2], [
  ['V-Bar Pushdown', 'Cable', 'Pin elbows close to your ribs and press the handle down.'],
  ['EZ-Bar Skull Crusher', 'Barbell', 'Lie on a bench and bend at the elbows, lowering slowly behind the forehead.']
]);
addGymAlternatives(SUNDAY_ARMS.exercises[3], [
  ['EZ-Bar Preacher Curl', 'Barbell', 'Rest upper arms on the pad and lower the bar slowly.'],
  ['DB Spider Curl', 'Dumbbell', 'Lie chest down on an incline bench. Curl with arms hanging straight down.']
]);
addGymAlternatives(SUNDAY_ARMS.exercises[4], [
  ['Single-Arm Cable Pushdown', 'Cable', 'Keep the elbow beside your torso. Complete both sides per set.'],
  ['Straight-Bar Pushdown', 'Cable', 'Keep wrists straight and elbows still as you press down.']
]);
addGymAlternatives(SUNDAY_ARMS.exercises[5], [
  ['DB Hammer Curl', 'Dumbbell', 'Keep palms facing inward and curl without swinging.'],
  ['Crossbody DB Hammer Curl', 'Dumbbell', 'Curl toward the opposite shoulder with a neutral grip.']
]);
addGymAlternatives(SUNDAY_ARMS.exercises[6], [
  ['Cable Reverse Curl', 'Cable', 'Use an overhand grip on the low pulley and keep wrists neutral.'],
  ['Standing Dumbbell Reverse Curl', 'Dumbbell', 'Curl palms down with elbows close and wrists straight.']
]);
EXERCISE_ALIASES['Bayesian Cable Curl'] = 'Cable Bayesian / Behind-the-Back Curl';
EXERCISE_ALIASES['Machine Preacher Curl'] = 'Preacher Curl Machine';

function applyWeekendProgram(routine) {
  const clone = value => JSON.parse(JSON.stringify(value));
  const wed = routine.find(day => day.id === 'wed___upper_a');
  const sat = routine.find(day => day.id === 'sat___upper_b');
  const addDelts = sat && !sat.weekendVersion;
  for (const day of [wed, sat]) {
    if (!day || day.weekendVersion === 1) continue;
    const prior = V49_ROUTINE.find(old => old.id === day.id);
    for (const ex of day.exercises) {
      const original = prior.exercises.find(item => item.id === ex.id);
      if (!original || original.name !== ex.name) continue;
      const rear = ex.id === 'wed___upper_a_opt_facepull';
      if (rear && ex.sets === 2) ex.sets = 3;
      if (ex.restSeconds !== original.restSeconds) continue;
      const seconds = rear || ex.id === 'wed___upper_a_ex4' ? 75 : ex.id === 'sat___upper_b_ex2' ? 90 : 120;
      ex.restSeconds = seconds;
      ex.rest = seconds === 120 ? '2 min' : `${seconds} sec`;
      if (seconds < 120) ex.minRestSeconds = seconds;
    }
    day.weekendVersion = 1;
  }
  if (addDelts) {
    const flye = sat.exercises.find(ex => ex.id === 'sat___upper_b_ex4' && ex.name === 'Machine Pec Deck Flye');
    const additions = clone(SATURDAY_DELTS).filter(ex => !sat.exercises.some(item => item.id === ex.id || item.name === ex.name));
    const lateral = additions.find(ex => ex.superset);
    if (lateral && flye && !flye.superset) flye.superset = flyePair('5A');
    else if (lateral) lateral.superset = null;
    sat.exercises.splice(flye ? sat.exercises.indexOf(flye) + 1 : sat.exercises.length, 0, ...additions);
  }
  const home = routine.find(day => day.id === 'sun___db_arms');
  if (home && !routine.some(day => day.id === SUNDAY_ARMS.id)) {
    home.alternateFor = SUNDAY_ARMS.id;
    routine.splice(routine.indexOf(home), 1, clone(SUNDAY_ARMS));
    routine.push(home);
  }
}

const DEFAULT_ROUTINE = JSON.parse(JSON.stringify(V49_ROUTINE));
applyWeekendProgram(DEFAULT_ROUTINE);

function applyV53Prescriptions(routine) {
  if (!Array.isArray(routine)) return;
  const setRest = (ex, seconds) => {
    ex.restSeconds = seconds;
    ex.rest = seconds === 180 ? '3 min' : seconds === 120 ? '2 min' : `${seconds} sec`;
    if (seconds < 120) ex.minRestSeconds = seconds;
    else delete ex.minRestSeconds;
  };
  const oldSatTip = 'Alternate for three rounds, then finish with the fourth flye set. Rest 60 seconds after each set.';
  const newSatTip = 'Alternate for three rounds. Rest 60 seconds after each set.';

  const wed = routine.find(day => day.id === 'wed___upper_a');
  if (wed && wed.v53PrescriptionVersion !== 1) {
    wed.exercises.forEach(ex => {
      if (ex.id === 'wed___upper_a_ex1' && ex.restSeconds === 120) setRest(ex, 180);
      if (ex.id === 'wed___upper_a_ex4' && ex.name === 'Cable Lateral Raise' && ex.targetReps === '8–12') ex.targetReps = '10–15';
      if (ex.id === 'wed___upper_a_opt_facepull' && ex.name === 'Machine Reverse Pec Deck / Rear Delt' && ex.targetReps === '10–12') ex.targetReps = '10–15';
    });
    wed.v53PrescriptionVersion = 1;
  }

  const fri = routine.find(day => day.id === 'fri___lower_a');
  if (fri && fri.v53PrescriptionVersion !== 1) {
    fri.exercises.forEach(ex => {
      if (['fri___lower_a_ex2', 'fri___lower_a_ex3', 'fri___lower_a_ex4'].includes(ex.id) && ex.sets === 4) ex.sets = 3;
      if (ex.id === 'fri___lower_a_ex_abduction' && ex.name === 'Seated Hip Abduction' && ex.restSeconds === 120) setRest(ex, 75);
      if (ex.id === 'fri___lower_a_ex_adduction' && ex.name === 'Seated Hip Adduction' && ex.restSeconds === 120) setRest(ex, 75);
      if (ex.id === 'fri___lower_a_ex5') {
        if (ex.name === 'Kneeling Cable Crunch' && ex.targetReps === '10–12') ex.targetReps = '10–15';
        if (ex.restSeconds === 120) setRest(ex, 90);
      }
    });
    fri.v53PrescriptionVersion = 1;
  }

  const sat = routine.find(day => day.id === 'sat___upper_b');
  if (sat && sat.v53PrescriptionVersion !== 1) {
    sat.exercises.forEach(ex => {
      if (ex.id === 'sat___upper_b_ex1' && ex.restSeconds === 120) setRest(ex, 180);
      if (ex.id === 'sat___upper_b_ex3') {
        if (ex.name === 'Seated Dumbbell Shoulder Press' && ex.targetReps === '8–10') ex.targetReps = '8–12';
        if (ex.restSeconds === 120) setRest(ex, 180);
      }
      if (ex.id === 'sat___upper_b_ex4') {
        if (ex.sets === 4) ex.sets = 3;
        if (ex.superset?.id === 'upper_b_chest_side' && ex.superset.tip === oldSatTip) ex.superset.tip = newSatTip;
      }
      if (ex.id === 'sat___upper_b_lateral') {
        if (ex.superset?.id === 'upper_b_chest_side' && ex.superset.tip === oldSatTip) ex.superset.tip = newSatTip;
      }
    });
    sat.v53PrescriptionVersion = 1;
  }

  const sun = routine.find(day => day.id === 'sun___arms');
  if (sun && sun.v53PrescriptionVersion !== 1) {
    sun.exercises.forEach(ex => {
      if (['sun___arms_dip', 'sun___arms_preacher', 'sun___arms_crossbody', 'sun___arms_hammer'].includes(ex.id) && ex.sets === 3) {
        ex.sets = 2;
      }
    });
    sun.v53PrescriptionVersion = 1;
  }

  const mon = routine.find(day => day.id === 'mon__lower_b');
  if (mon && mon.v53PrescriptionVersion !== 1) {
    mon.exercises.forEach(ex => {
      if (ex.id === 'mon__lower_b_ex_hip_thrust' && ex.name === '45-Degree Back Extension' && ex.restSeconds === 180) setRest(ex, 120);
      if (ex.id === 'mon__lower_b_ex5' && ex.sets === 4) ex.sets = 3;
      if (ex.id === 'mon__lower_b_ex_back_ext' && ex.name === 'Seated Hip Abduction' && ex.restSeconds === 120) setRest(ex, 75);
      if (ex.id === 'mon__lower_b_ex_adduction' && ex.name === 'Seated Hip Adduction' && ex.restSeconds === 120) setRest(ex, 75);
      if (ex.id === 'mon__lower_b_ex6') {
        if (ex.name === 'Machine Crunch' && ex.targetReps === '10–12') ex.targetReps = '10–15';
        if (ex.restSeconds === 120) setRest(ex, 90);
      }
    });
    mon.v53PrescriptionVersion = 1;
  }
}

applyV53Prescriptions(DEFAULT_ROUTINE);

if (typeof module !== "undefined") {
  module.exports = { DEFAULT_ROUTINE, ONE_TIME_SUNDAY_UPPER_B_ARMS_COMBO, EXERCISE_SUBSTITUTIONS, EXERCISE_ALIASES, RETIRED_MONDAY_ABDUCTION, MONDAY_HIP_ADDUCTION, applyV53Prescriptions };
}
