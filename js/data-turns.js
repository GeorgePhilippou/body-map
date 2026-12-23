/* Movements that need a true 3D view: out to the side, turning, side bending, and the neck and back.
   Same shape as JOINTS in data-moves.js, plus:
   tab / clin: name on the button in Plain / Clinical
   does: what the movement does and where it turns up
   muscles: [name, roots, nerve id in NERVES or '', nerve label, what it does here, name of the drawn muscle if different]
   on: the drawn muscles that pull in that direction (keys in js/turns.js)
   Ranges are commonly quoted adult values; published tables differ by 5 to 20 degrees. */
const PARTS = [['neck', 'Neck'], ['back', 'Back'], ['shoulder', 'Shoulder'], ['elbow', 'Elbow'], ['wrist', 'Wrist'], ['hip', 'Hip'], ['knee', 'Knee'], ['ankle', 'Ankle']];
const TURNS = {
  shoulder: {
    abduction: { tab: 'Out to the side', clin: 'Abduction and adduction', min: 0, max: 180, start: 60,
      pos: { name: 'Abduction', plain: 'Lifting the arm out to the side', does: 'Takes the arm away from the body, out and up. You use it to reach a high shelf to one side, or put on a coat.', on: ['Supraspinatus', 'Middle deltoid', 'Serratus anterior', 'Trapezius'],
        muscles: [['Supraspinatus', 'C5, C6', 'brachial', 'Suprascapular', 'Helps start the lift and keeps the ball centred in its socket'], ['Middle deltoid', 'C5, C6', 'axillary', 'Axillary', 'The main lifter'], ['Serratus anterior', 'C5 to C7', 'brachial', 'Long thoracic', 'Turns the shoulder blade upward so the arm can pass shoulder height'], ['Trapezius', 'C3, C4', 'cranial', 'Accessory (cranial XI)', 'Works with serratus anterior to turn the shoulder blade', 'Trapezius']] },
      neg: { name: 'Adduction', plain: 'Pulling the arm down to the side', does: 'Brings the arm back towards the body against resistance, as in a pull-up or squeezing something under the arm.', on: ['Pectoralis major', 'Latissimus dorsi', 'Teres major'],
        muscles: [['Latissimus dorsi', 'C6 to C8', 'brachial', 'Thoracodorsal', 'The big pulling muscle of the back'], ['Pectoralis major', 'C5 to T1', 'brachial', 'Medial and lateral pectoral', 'Pulls the arm in and across the chest'], ['Teres major', 'C5 to C7', 'brachial', 'Lower subscapular', 'Helps latissimus dorsi']] },
      note: 'Watch the shoulder blade turn as the arm rises. The arm bone also has to roll outward to clear the bone above it, which is why lifting with the thumb up usually feels easier.' },
    rotation: { tab: 'Turning in and out', clin: 'Rotation', min: -70, max: 90, start: 20,
      pos: { name: 'External rotation', plain: 'Turning the arm outward', does: 'With the elbow bent at your side, swings the forearm away from the belly. You need it for the wind-up of a throw and for reaching behind your head.', on: ['Infraspinatus', 'Teres minor', 'Posterior deltoid'],
        muscles: [['Infraspinatus', 'C5, C6', 'brachial', 'Suprascapular', 'The main outward turner'], ['Teres minor', 'C5, C6', 'axillary', 'Axillary', 'Helps turn out and steadies the joint'], ['Posterior deltoid', 'C5, C6', 'axillary', 'Axillary', 'Adds force, most when the arm is raised']] },
      neg: { name: 'Internal rotation', plain: 'Turning the arm inward', does: 'Swings the forearm across the belly. It drives a throw, and lets you reach behind your back.', on: ['Subscapularis', 'Pectoralis major', 'Teres major'],
        muscles: [['Subscapularis', 'C5, C6', 'brachial', 'Upper and lower subscapular', 'The rotator cuff’s inward turner, on the front of the shoulder blade'], ['Pectoralis major', 'C5 to T1', 'brachial', 'Medial and lateral pectoral', 'Adds power'], ['Teres major', 'C5 to C7', 'brachial', 'Lower subscapular', 'Helps, together with latissimus dorsi']] },
      note: 'You are looking down from above. Full inward range is measured with the arm out to the side, because the belly gets in the way in this position.' } },
  elbow: {
    rotation: { tab: 'Turning the palm', clin: 'Supination and pronation', min: -80, max: 80, start: 40,
      pos: { name: 'Supination', plain: 'Turning the palm up', does: 'Turns the palm to face up or forward, as if carrying soup. It tightens a screw with the right hand.', on: ['Biceps', 'Supinator'],
        muscles: [['Biceps brachii', 'C5, C6', 'musculo', 'Musculocutaneous', 'The strongest, especially with the elbow bent', 'Biceps'], ['Supinator', 'C6, C7', 'radial', 'Radial, deep branch', 'Works on its own for slow, easy turning']] },
      neg: { name: 'Pronation', plain: 'Turning the palm down', does: 'Turns the palm to face down or back, as when typing. It loosens a screw with the right hand.', on: ['Pronator teres', 'Pronator quadratus'],
        muscles: [['Pronator quadratus', 'C8, T1', 'median', 'Anterior interosseous (median)', 'The main one for everyday turning'], ['Pronator teres', 'C6, C7', 'median', 'Median', 'Joins in for speed or force']] },
      note: 'The elbow hinge itself doesn’t turn. One forearm bone, the radius, rolls over the other, the ulna. Palm forward they lie side by side; palm back they cross.' } },
  wrist: {
    deviation: { tab: 'Side to side', clin: 'Radial and ulnar deviation', min: -30, max: 20, start: 0,
      pos: { name: 'Radial deviation', plain: 'Tilting towards the thumb', does: 'Tips the hand towards the thumb side, as when raising a hammer.', on: ['Flexor carpi radialis', 'Extensor carpi radialis'],
        muscles: [['Flexor carpi radialis', 'C6, C7', 'median', 'Median', 'Pulls from the palm side'], ['Extensor carpi radialis longus and brevis', 'C6 to C8', 'radial', 'Radial', 'Pull from the back of the hand', 'Extensor carpi radialis']] },
      neg: { name: 'Ulnar deviation', plain: 'Tilting towards the little finger', does: 'Tips the hand towards the little finger, as when a hammer lands or you pour from a jug.', on: ['Flexor carpi ulnaris', 'Extensor carpi ulnaris'],
        muscles: [['Flexor carpi ulnaris', 'C7 to T1', 'ulnar', 'Ulnar', 'Pulls from the palm side'], ['Extensor carpi ulnaris', 'C7, C8', 'radial', 'Radial, deep branch', 'Pulls from the back of the hand']] },
      note: 'Each tilt needs one muscle from the front of the forearm and one from the back. Their bending and straightening pulls cancel out, leaving a clean sideways tilt.' } },
  hip: {
    abduction: { tab: 'Out to the side', clin: 'Abduction and adduction', min: -20, max: 40, start: 15,
      pos: { name: 'Abduction', plain: 'Taking the leg out to the side', does: 'Moves the leg away from the other one, as when stepping sideways. The same muscles keep the pelvis level each time you stand on one leg.', on: ['Gluteus medius', 'Gluteus minimus', 'Tensor fasciae latae'],
        muscles: [['Gluteus medius', 'L4 to S1', 'gluteal', 'Superior gluteal', 'The main one, and the key muscle for level walking'], ['Gluteus minimus', 'L4 to S1', 'gluteal', 'Superior gluteal', 'Sits underneath and helps'], ['Tensor fasciae latae', 'L4 to S1', 'gluteal', 'Superior gluteal', 'Pulls through the band down the outer thigh']] },
      neg: { name: 'Adduction', plain: 'Bringing the leg across', does: 'Draws the leg towards and past the other one, as when kicking a ball with the inside of the foot.', on: ['Adductor longus', 'Adductor magnus', 'Gracilis'],
        muscles: [['Adductor longus', 'L2 to L4', 'obturator', 'Obturator', 'The one most often hurt in a groin strain'], ['Adductor magnus', 'L2 to L4', 'obturator', 'Obturator, with a part from the tibial', 'The largest and strongest'], ['Gracilis', 'L2, L3', 'obturator', 'Obturator', 'Long and thin, and crosses the knee too']] },
      note: 'If the pelvis drops on the lifted side when someone stands on one leg, the hip abductors on the standing side may be weak. That is the Trendelenburg sign.' },
    rotation: { tab: 'Turning in and out', clin: 'Rotation', min: -45, max: 45, start: 15,
      pos: { name: 'Internal rotation', plain: 'Turning the leg inward', does: 'Rolls the whole thigh so the toes point in. It lets the body turn over a planted foot.', on: ['Gluteus minimus', 'Gluteus medius', 'Tensor fasciae latae'],
        muscles: [['Gluteus medius, front part', 'L4 to S1', 'gluteal', 'Superior gluteal', 'Its front fibres turn the thigh in', 'Gluteus medius'], ['Gluteus minimus', 'L4 to S1', 'gluteal', 'Superior gluteal', 'Works with gluteus medius'], ['Tensor fasciae latae', 'L4 to S1', 'gluteal', 'Superior gluteal', 'Helps from the front of the hip']] },
      neg: { name: 'External rotation', plain: 'Turning the leg outward', does: 'Rolls the thigh so the toes point out, as when getting out of a car or crossing an ankle over the knee.', on: ['Piriformis', 'Obturator internus', 'Quadratus femoris'],
        muscles: [['Piriformis', 'S1, S2', 'sacral', 'Nerve to piriformis', 'The sciatic nerve usually passes just below it'], ['Obturator internus and gemelli', 'L5, S1', 'sacral', 'Small sacral plexus branches', 'Deep turners that also steady the hip', 'Obturator internus'], ['Quadratus femoris', 'L5, S1', 'sacral', 'Nerve to quadratus femoris', 'A short, strong turner low in the buttock'], ['Gluteus maximus', 'L5 to S2', 'gluteal', 'Inferior gluteal', 'The most powerful, not drawn here so the deep ones show']] },
      note: 'You are looking from behind. Watch the foot: the turn happens at the hip, and the whole leg follows.' } },
  knee: {
    rotation: { tab: 'Turning the shin', clin: 'Tibial rotation (knee bent)', min: -30, max: 40, start: 10,
      pos: { name: 'External rotation', plain: 'Turning the shin outward', does: 'With the knee bent, turns the lower leg so the toes swing out.', on: ['Biceps femoris'],
        muscles: [['Biceps femoris', 'L5 to S2', 'sciatic', 'Sciatic', 'The outer hamstring, and the main outward turner']] },
      neg: { name: 'Internal rotation', plain: 'Turning the shin inward', does: 'Turns the lower leg so the toes swing in. It also unlocks a straight knee at the start of a bend.', on: ['Semitendinosus', 'Semimembranosus', 'Popliteus', 'Sartorius', 'Gracilis'],
        muscles: [['Semitendinosus', 'L5 to S2', 'sciatic', 'Sciatic', 'Inner hamstring'], ['Semimembranosus', 'L5 to S2', 'sciatic', 'Sciatic', 'Inner hamstring, deeper'], ['Popliteus', 'L4 to S1', 'tibial', 'Tibial', 'Unlocks the straight knee'], ['Sartorius', 'L2, L3', 'femoral', 'Femoral', 'Helps from the inner side'], ['Gracilis', 'L2, L3', 'obturator', 'Obturator', 'Helps from the inner side']] },
      note: 'The knee only turns when it is bent. Straight, it locks. It has almost no active side-to-side movement: the ligaments on each side prevent it. Published turning ranges vary a lot, so treat these as rough.' } },
  ankle: {
    inversion: { tab: 'Tilting the sole', clin: 'Inversion and eversion', min: -20, max: 30, start: 8,
      pos: { name: 'Inversion', plain: 'Turning the sole inward', does: 'Tips the sole towards the other foot. It helps you balance on a slope, and going too far is how most ankles get sprained.', on: ['Tibialis posterior', 'Tibialis anterior'],
        muscles: [['Tibialis posterior', 'L4, L5', 'tibial', 'Tibial', 'The main one, and it holds up the arch'], ['Tibialis anterior', 'L4, L5', 'fibular', 'Deep fibular', 'Helps from the front of the shin']] },
      neg: { name: 'Eversion', plain: 'Turning the sole outward', does: 'Tips the sole away from the other foot. These muscles are the ankle’s active guard against rolling over.', on: ['Fibularis longus', 'Fibularis brevis'],
        muscles: [['Fibularis longus', 'L5, S1', 'fibular', 'Superficial fibular', 'Runs under the foot to the base of the big toe'], ['Fibularis brevis', 'L5, S1', 'fibular', 'Superficial fibular', 'Attaches to the outer edge of the foot']] },
      note: 'You are looking from behind. This tilt happens mostly at the joint below the ankle, between the heel bone and the talus, not at the ankle hinge.' } },
  neck: {
    flexion: { tab: 'Forward and back', clin: 'Flexion and extension', min: -60, max: 50, start: 15,
      pos: { name: 'Flexion', plain: 'Bending the neck forward', does: 'Brings the chin towards the chest, as when looking down at a phone.', on: ['Sternocleidomastoid', 'Longus colli', 'Scalenes'],
        muscles: [['Longus colli and capitis', 'C1 to C6', 'cervical', 'Neck nerve branches', 'Deep muscles that nod and steady the neck', 'Longus colli'], ['Sternocleidomastoid', 'C2, C3', 'cranial', 'Accessory (cranial XI)', 'Strong, and works most against resistance'], ['Scalenes', 'C3 to C8', 'cervical', 'Neck nerve branches', 'Help bend, and lift the first ribs when breathing hard']] },
      neg: { name: 'Extension', plain: 'Looking up', does: 'Tips the head back, and holds it up all day against gravity.', on: ['Splenius', 'Longissimus capitis', 'Upper trapezius'],
        muscles: [['Splenius', 'C2 to C6', 'cervical', 'Back branches of the neck nerves', 'Pulls the head back'], ['Longissimus capitis', 'C3 to C8', 'cervical', 'Back branches of the neck nerves', 'Part of the long column of back muscles'], ['Upper trapezius', 'C3, C4', 'cranial', 'Accessory (cranial XI)', 'Helps when both sides work together']] },
      note: 'The nod at the very top happens between the skull and the first bone of the neck. The rest is shared down the neck, a few degrees at each level.' },
    side: { tab: 'Side bending', clin: 'Lateral flexion', min: -45, max: 45, start: 15,
      pos: { name: 'Side flexion to the right', plain: 'Ear to right shoulder', does: 'Tilts the head to the right, as when holding a phone against the shoulder.', on: ['Right sternocleidomastoid', 'Right scalenes', 'Right levator scapulae'],
        muscles: [['Right scalenes', 'C3 to C8', 'cervical', 'Neck nerve branches', 'Bend the neck to their own side'], ['Right sternocleidomastoid', 'C2, C3', 'cranial', 'Accessory (cranial XI)', 'Tilts to its own side'], ['Right levator scapulae', 'C3 to C5', 'cervical', 'Neck branches and dorsal scapular', 'Tilts the neck when the shoulder blade is held still']] },
      neg: { name: 'Side flexion to the left', plain: 'Ear to left shoulder', does: 'Tilts the head to the left, using the same muscles on the left side.', on: ['Left sternocleidomastoid', 'Left scalenes', 'Left levator scapulae'],
        muscles: [['Left scalenes', 'C3 to C8', 'cervical', 'Neck nerve branches', 'Bend the neck to their own side'], ['Left sternocleidomastoid', 'C2, C3', 'cranial', 'Accessory (cranial XI)', 'Tilts to its own side'], ['Left levator scapulae', 'C3 to C5', 'cervical', 'Neck branches and dorsal scapular', 'Tilts the neck when the shoulder blade is held still']] },
      note: 'You are facing the figure, so its right is on your left. In real life the neck always turns slightly as it tilts, which the drawing leaves out.' },
    rotation: { tab: 'Turning', clin: 'Rotation', min: -80, max: 80, start: 25,
      pos: { name: 'Rotation to the right', plain: 'Looking over the right shoulder', does: 'Turns the face to the right, as when checking behind you in a car.', on: ['Left sternocleidomastoid', 'Right splenius'],
        muscles: [['Left sternocleidomastoid', 'C2, C3', 'cranial', 'Accessory (cranial XI)', 'Turns the face to the opposite side'], ['Right splenius', 'C2 to C6', 'cervical', 'Back branches of the neck nerves', 'Turns the face to its own side']] },
      neg: { name: 'Rotation to the left', plain: 'Looking over the left shoulder', does: 'Turns the face to the left.', on: ['Right sternocleidomastoid', 'Left splenius'],
        muscles: [['Right sternocleidomastoid', 'C2, C3', 'cranial', 'Accessory (cranial XI)', 'Turns the face to the opposite side'], ['Left splenius', 'C2 to C6', 'cervical', 'Back branches of the neck nerves', 'Turns the face to its own side']] },
      note: 'About half of the turn happens between the top two neck bones, C1 and C2. To turn right, the front muscle on the left works with the back muscle on the right.' } },
  back: {
    flexion: { tab: 'Forward and back', clin: 'Flexion and extension', min: -25, max: 80, start: 20,
      pos: { name: 'Flexion', plain: 'Curling forward', does: 'Rounds the spine, as when sitting up from lying down or tying a shoe.', on: ['Rectus abdominis', 'External oblique'],
        muscles: [['Rectus abdominis', 'T7 to T12', 'thoracic', 'Lower intercostal', 'The “six-pack”: pulls the ribs towards the pelvis'], ['External oblique', 'T7 to T12', 'thoracic', 'Lower intercostal', 'Both sides together help curl forward']] },
      neg: { name: 'Extension', plain: 'Straightening and arching back', does: 'Lifts the trunk upright and arches it back. The same muscles lower you gently when you bend forward.', on: ['Erector spinae', 'Multifidus'],
        muscles: [['Erector spinae', 'C8 to L5', '', 'Back branches of the spinal nerves', 'The long columns either side of the spine'], ['Multifidus', 'C3 to L5', '', 'Back branches of the spinal nerves', 'Short, deep muscles that steady each level']] },
      note: 'Touching your toes uses the hips as well as the spine. The pelvis is held still here to show the spine alone, and the arms are left out so you can see it. Published ranges run from about 50° to 90°, depending on how it is measured.' },
    side: { tab: 'Side bending', clin: 'Lateral flexion', min: -30, max: 30, start: 12,
      pos: { name: 'Side flexion to the right', plain: 'Leaning to the right', does: 'Slides the right hand down the right thigh, as when picking up a bag beside you.', on: ['Right erector spinae', 'Right quadratus lumborum', 'Right external oblique'],
        muscles: [['Right quadratus lumborum', 'T12 to L4', 'lumbar', 'Lumbar plexus branches', 'Joins the lowest rib to the pelvis, and hitches the hip'], ['Right external oblique', 'T7 to T12', 'thoracic', 'Lower intercostal', 'Closes the gap between ribs and hip'], ['Right erector spinae', 'C8 to L5', '', 'Back branches of the spinal nerves', 'One side working alone bends to that side']] },
      neg: { name: 'Side flexion to the left', plain: 'Leaning to the left', does: 'Slides the left hand down the left thigh, using the same muscles on the left side.', on: ['Left erector spinae', 'Left quadratus lumborum', 'Left external oblique'],
        muscles: [['Left quadratus lumborum', 'T12 to L4', 'lumbar', 'Lumbar plexus branches', 'Joins the lowest rib to the pelvis, and hitches the hip'], ['Left external oblique', 'T7 to T12', 'thoracic', 'Lower intercostal', 'Closes the gap between ribs and hip'], ['Left erector spinae', 'C8 to L5', '', 'Back branches of the spinal nerves', 'One side working alone bends to that side']] },
      note: 'You are looking from behind. Once you lean past upright, gravity pulls you over, so the muscles on the far side do most of the work, letting you down slowly and bringing you back.' },
    rotation: { tab: 'Turning', clin: 'Rotation', min: -30, max: 30, start: 12,
      pos: { name: 'Rotation to the right', plain: 'Turning to the right', does: 'Turns the chest to the right over a still pelvis, as when reaching for a seat belt.', on: ['Left external oblique', 'Right internal oblique'],
        muscles: [['Left external oblique', 'T7 to T12', 'thoracic', 'Lower intercostal', 'Turns the chest to the opposite side'], ['Right internal oblique', 'T7 to L1', 'thoracic', 'Lower intercostal and first lumbar', 'Turns the chest to its own side']] },
      neg: { name: 'Rotation to the left', plain: 'Turning to the left', does: 'Turns the chest to the left over a still pelvis.', on: ['Right external oblique', 'Left internal oblique'],
        muscles: [['Right external oblique', 'T7 to T12', 'thoracic', 'Lower intercostal', 'Turns the chest to the opposite side'], ['Left internal oblique', 'T7 to L1', 'thoracic', 'Lower intercostal and first lumbar', 'Turns the chest to its own side']] },
      note: 'Most of the turn comes from the upper back. The joints of the lower back face the wrong way to allow much, only a degree or two at each level.' } }
};
/* The forward-and-back movements share their wording with the Forces page (data-moves.js), so they are built from it.
   DOES: what each direction does. FIRST: name on the button. */
const DOES = {
  shoulder: ['Lifts the arm forward and up, as when reaching for a shelf in front of you.', 'Takes the arm back behind you, as when rowing or pushing up from a chair.'],
  elbow: ['Brings the hand towards the shoulder, as when eating or lifting a bag.', 'Straightens the arm, as when pushing a door or doing a press-up.'],
  wrist: ['Curls the palm towards the forearm.', 'Lifts the back of the hand, which sets the wrist for a strong grip.'],
  hip: ['Lifts the thigh in front, as when climbing a step.', 'Drives the leg back, as when standing up, climbing or running.'],
  knee: ['Brings the heel towards the buttock, and lifts the foot clear when you walk.', 'Straightens the leg, as when standing up or kicking.'],
  ankle: ['Lifts the foot so the toes don’t catch when you walk.', 'Pushes the ball of the foot down, as when standing on tiptoe or pushing off.']
};
const FIRST = { shoulder: 'Forward and back', elbow: 'Bend and straighten', wrist: 'Bend and straighten', hip: 'Forward and back', knee: 'Bend and straighten', ankle: 'Up and down' };
for (const [j, J] of Object.entries(JOINTS)) {
  const drawn = m => ({ 'Biceps brachii': 'Biceps', 'Triceps brachii': 'Triceps', 'Extensor carpi radialis longus and brevis': 'Extensor carpi radialis' })[m] || m;
  const side = (d, i) => ({ ...d, does: DOES[j][i], on: d.muscles.map(m => drawn(m[0])), muscles: d.muscles.map(m => [...m.slice(0, 4), '', drawn(m[0])]) });
  TURNS[j] = { flexion: { tab: FIRST[j], clin: `${J.pos.name} and ${J.neg.name.toLowerCase()}`, min: J.min, max: J.max, start: J.start, note: J.note, pos: side(J.pos, 0), neg: side(J.neg, 1) }, ...TURNS[j] };
}
