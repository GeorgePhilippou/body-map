/* Nerve test videos. id = nerve in data-nerves.js, or 'levels-arm' / 'levels-leg' for spinal levels.
   [test, what it looks at, YouTube video id, channel]
   Chosen by title and channel; each needs watching and approving by a clinician before it is relied on.
   To swap one, change the video id (the part after watch?v=) and the channel name. */
const TESTS = {
  median: [['Median nerve tension test (ULNT 1)', 'Whether gently stretching the nerve brings on symptoms', 'QebTJnTGGks', 'Physiotherapy University College Copenhagen'], ['Tinel’s and Phalen’s tests', 'Irritation at the carpal tunnel', '8B4A5_xhUPo', 'Geeky Medics'], ['Hand strength: radial, ulnar and median', 'The small muscles each nerve works', 'CVnWAySnEO8', 'Geeky Medics']],
  ulnar: [['Ulnar nerve tension test (ULNT 3)', 'Whether gently stretching the nerve brings on symptoms', 'w1vJGggGrXY', 'Physiotherapy University College Copenhagen'], ['Tinel’s test at the elbow', 'Irritation in the cubital tunnel', 'F3mpGnxOnFE', 'Clinical Physio'], ['Froment’s sign', 'Weakness of the thumb muscle the ulnar nerve works', '2D6QyLBLp8U', 'Catalyst University']],
  radial: [['Radial nerve tension test (ULTT 2b)', 'Whether gently stretching the nerve brings on symptoms', 'f2m62lSiKG8', 'Morphopedics'], ['Hand strength: radial, ulnar and median', 'Wrist and finger straightening', 'CVnWAySnEO8', 'Geeky Medics']],
  axillary: [['Axillary nerve test', 'Deltoid strength and outer shoulder feeling', 'NiaN6aeBd_w', 'Nayef Aslam']],
  brachial: [['Upper limb nerve tension tests', 'Radial, median and ulnar versions together', 'v3JDMblbGWI', 'ChiroUp'], ['Complete upper limb neuro exam', 'Strength, reflexes and feeling', 'W9LYTgrzMFc', 'Dr. Brian Abelson']],
  cranial: [['Cranial nerve examination', 'All twelve nerves in turn', 'yZ5kV7dJoZw', 'Geeky Medics'], ['Accessory nerve (XI) test', 'Trapezius and sternocleidomastoid', 'cVuH6wL1GU0', 'Physiotutors']],
  cerebellum: [['Cerebellar examination', 'Balance and coordination', '4Ii_lFmd7hw', 'Geeky Medics']],
  femoral: [['Prone knee bend test', 'Femoral nerve and upper lumbar roots', 'whb3Rknage0', 'Physiotutors']],
  lfcn: [['Pelvic compression test', 'Meralgia paraesthetica', 'NiwciPQ-QGk', 'Dr John Kiel']],
  gluteal: [['Trendelenburg’s test', 'Whether the pelvis stays level on one leg', 'xCVKkf17jXE', 'Geeky Medics']],
  sciatic: [['Straight leg raise', 'Sciatic nerve and lower lumbar roots', 'CnITUzAD1SE', 'Physiotutors'], ['Slump test', 'Sensitivity of the whole nerve line, sitting', '8U9Jw9tCWNY', 'Catalyst University']],
  tibial: [['Dorsiflexion eversion test', 'Irritation in the tarsal tunnel', 'Ki1mQ69WeTw', 'TheraXPro']],
  fibular: [['Common fibular nerve test', 'Lifting the foot, and feeling on top of it', '6VKGzNch0SY', 'The Knee Resource']],
  'levels-arm': [['Upper limb dermatomes', 'Feeling, level by level', 'VFtNlbeW2rU', 'Clinical Physio'], ['Complete upper limb neuro exam', 'Strength, reflexes and feeling', 'W9LYTgrzMFc', 'Dr. Brian Abelson']],
  'levels-leg': [['Lower limb dermatomes', 'Feeling, level by level', 'UU7c7MiyXp8', 'Clinical Physio'], ['Lower limb myotomes', 'Strength, level by level', 'fKXBMHl8vuo', 'Clinical Physio']]
};
