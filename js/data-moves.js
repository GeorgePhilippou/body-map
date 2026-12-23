/* Joint movement. min/max are commonly quoted healthy adult ranges in degrees.
   Muscle: [name, roots, nerve id in NERVES or '', nerve label]
   To add a joint: add it here, then give its muscles attachment points in js/movement.js. */
const JOINTS = {
  shoulder: { limb: 'arm', name: 'Shoulder', min: -60, max: 180, start: 40,
    pos: { name: 'Flexion', plain: 'Lifting the arm forward', to: 180, muscles: [['Anterior deltoid', 'C5, C6', 'axillary', 'Axillary'], ['Coracobrachialis', 'C5 to C7', 'musculo', 'Musculocutaneous'], ['Pectoralis major, upper part', 'C5 to C7', 'brachial', 'Lateral pectoral']] },
    neg: { name: 'Extension', plain: 'Taking the arm backward', to: 60, muscles: [['Latissimus dorsi', 'C6 to C8', 'brachial', 'Thoracodorsal'], ['Posterior deltoid', 'C5, C6', 'axillary', 'Axillary'], ['Teres major', 'C5, C6', 'brachial', 'Lower subscapular']] },
    note: 'The shoulder blade does part of the work. Of a full overhead lift, roughly two thirds comes from the ball-and-socket joint and one third from the shoulder blade turning.' },
  elbow: { limb: 'arm', name: 'Elbow', min: 0, max: 150, start: 75,
    pos: { name: 'Flexion', plain: 'Bending the elbow', to: 150, muscles: [['Biceps brachii', 'C5, C6', 'musculo', 'Musculocutaneous'], ['Brachialis', 'C5, C6', 'musculo', 'Musculocutaneous'], ['Brachioradialis', 'C5, C6', 'radial', 'Radial']] },
    neg: { name: 'Extension', plain: 'Straightening the elbow', to: 0, muscles: [['Triceps brachii', 'C6 to C8', 'radial', 'Radial'], ['Anconeus', 'C7, C8', 'radial', 'Radial']] },
    note: 'The biceps also turns the palm up, so it works best with the palm facing you. Brachialis bends the elbow whichever way the hand faces.' },
  wrist: { limb: 'arm', name: 'Wrist', min: -70, max: 80, start: 0,
    pos: { name: 'Flexion', plain: 'Curling the palm in', to: 80, muscles: [['Flexor carpi radialis', 'C6, C7', 'median', 'Median'], ['Flexor carpi ulnaris', 'C7 to T1', 'ulnar', 'Ulnar'], ['Palmaris longus', 'C7, C8', 'median', 'Median']] },
    neg: { name: 'Extension', plain: 'Cocking the wrist back', to: 70, muscles: [['Extensor carpi radialis longus and brevis', 'C6 to C8', 'radial', 'Radial'], ['Extensor carpi ulnaris', 'C7, C8', 'radial', 'Radial, deep branch']] },
    note: 'Grip is strongest with the wrist slightly back. Try making a fist with your wrist fully curled in and feel how weak it gets.' },
  hip: { limb: 'leg', name: 'Hip', min: -30, max: 120, start: 35,
    pos: { name: 'Flexion', plain: 'Lifting the knee', to: 120, muscles: [['Iliopsoas', 'L1 to L3', 'lumbar', 'Lumbar plexus and femoral'], ['Rectus femoris', 'L2 to L4', 'femoral', 'Femoral'], ['Sartorius', 'L2, L3', 'femoral', 'Femoral']] },
    neg: { name: 'Extension', plain: 'Taking the leg backward', to: 30, muscles: [['Gluteus maximus', 'L5 to S2', 'gluteal', 'Inferior gluteal'], ['Hamstrings', 'L5 to S2', 'sciatic', 'Sciatic']] },
    note: 'With the knee straight, tight hamstrings stop the hip early. Bend the knee and the hip can go much further. The figure shows joint range only, so it doesn’t include that limit.' },
  knee: { limb: 'leg', name: 'Knee', min: 0, max: 135, start: 50,
    pos: { name: 'Flexion', plain: 'Bending the knee', to: 135, muscles: [['Hamstrings', 'L5 to S2', 'sciatic', 'Sciatic'], ['Gastrocnemius', 'S1, S2', 'tibial', 'Tibial']] },
    neg: { name: 'Extension', plain: 'Straightening the knee', to: 0, muscles: [['Quadriceps', 'L2 to L4', 'femoral', 'Femoral']] },
    note: 'The kneecap works like a pulley. It holds the quadriceps tendon away from the joint, giving the muscle better leverage.' },
  ankle: { limb: 'leg', name: 'Ankle', min: -50, max: 20, start: 0,
    pos: { name: 'Dorsiflexion', plain: 'Pulling the toes up', to: 20, muscles: [['Tibialis anterior', 'L4, L5', 'fibular', 'Deep fibular'], ['Extensor digitorum longus', 'L5, S1', 'fibular', 'Deep fibular'], ['Extensor hallucis longus', 'L5, S1', 'fibular', 'Deep fibular']] },
    neg: { name: 'Plantarflexion', plain: 'Pointing the toes', to: 50, muscles: [['Gastrocnemius', 'S1, S2', 'tibial', 'Tibial'], ['Soleus', 'S1, S2', 'tibial', 'Tibial']] },
    note: 'Gastrocnemius crosses the knee as well as the ankle; soleus crosses only the ankle. That is why calf stretches are done with the knee straight and then bent.' }
};
