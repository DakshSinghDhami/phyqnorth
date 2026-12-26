/*
 * Physics Universe content. Text between $ signs is TeX and is shown as MathML.
 *
 * source: 'client'  written in the client's Website Content Master Document or Brand Guidelines
 * source: 'added'   written for this build so the library is usable; needs the academic reviewer
 * reviewedBy stays null until someone has really reviewed the item.
 */
const r = String.raw

export const types = [
  {
    id: 'glossary', label: 'Physics Glossary', one: 'Definition',
    intro: 'Find a precise definition, formula, unit and physical meaning. Use related terms to see how ideas connect.',
    hint: 'Look up a term',
  },
  {
    id: 'concepts', label: 'Concepts with Examples', one: 'Concept',
    intro: 'Read the explanation, examine the assumptions and work through the example before attempting a similar question.',
    hint: 'Work through an idea',
  },
  {
    id: 'faster-calculations', label: 'Faster Calculations', one: 'Calculation',
    intro: 'Learn when ratios, symmetry and simple algebra can reduce calculation. Every method must preserve the physical assumptions.',
    hint: 'Shorten the arithmetic',
  },
  {
    id: 'question-of-the-day', label: 'Question of the Day', one: 'Question',
    intro: 'Attempt the question before opening the explanation. Use the solution to identify the step that needs revision.',
    hint: 'Check yourself',
  },
  {
    id: 'challenges', label: 'Physics Challenges', one: 'Challenge',
    intro: 'Try a problem that asks you to connect more than one idea. Register to submit your reasoning when submissions are open.',
    hint: 'Connect two ideas',
  },
  {
    id: 'blogs', label: 'Blogs & Insights', one: 'Article',
    intro: 'Read practical guidance on study habits, revision and problem solving. Choose an article that addresses a difficulty you are facing.',
    hint: 'Study better',
  },
]

export const chapters = [
  { slug: 'motion-in-a-straight-line', name: 'Motion in a Straight Line', level: 'xi', intro: 'Position, velocity and acceleration along one line. Falling objects are the case to master first, because the acceleration is known before you begin.' },
  { slug: 'motion-in-a-plane', name: 'Motion in a Plane', level: 'xi', intro: 'Motion in two dimensions requires both magnitude and direction. Begin with vectors, then examine projectile motion and circular motion. Resolve vectors into components when the directions are easier to handle separately.' },
  { slug: 'laws-of-motion', name: 'Laws of Motion', level: 'xi', intro: 'Forces explain why motion changes. Draw the free body diagram first, choose your axes, and only then write an equation for each direction.' },
  { slug: 'work-energy-and-power', name: 'Work, Energy and Power', level: 'xi', intro: 'Energy methods compare the start and the end of a motion without following every moment between them. They reward students who think in ratios.' },
  { slug: 'oscillations', name: 'Oscillations', level: 'xi', intro: 'Motion that repeats. The simple pendulum shows how the period depends on length and on the effective acceleration due to gravity.' },
  { slug: 'electrostatic-potential-and-capacitance', name: 'Electrostatic Potential and Capacitance', level: 'xii', intro: 'How charge, potential and geometry are linked. Learn which quantities a capacitor fixes by its shape and which depend on the battery.' },
  { slug: 'current-electricity', name: 'Current Electricity', level: 'xii', intro: 'Current, resistance and circuits. Separate what belongs to the material from what belongs to the shape of the conductor.' },
  { slug: 'ray-optics', name: 'Ray Optics', level: 'xii', intro: 'Light treated as rays that travel, reflect and bend. The refractive index tells you how much light slows down in a medium.' },
]

export const topics = [
  { slug: 'circular-motion', name: 'Circular Motion', chapter: 'motion-in-a-plane', intro: 'Circular motion involves a changing direction of velocity. Even at constant speed, an object has acceleration towards the centre. Explore the relationship between speed, radius and acceleration before attempting numerical questions.' },
  { slug: 'projectile-motion', name: 'Projectile Motion', chapter: 'motion-in-a-plane', intro: 'Motion under gravity after an object is launched at an angle. Treat the horizontal and vertical directions separately.' },
  { slug: 'newtons-second-law', name: 'Newton’s Second Law', chapter: 'laws-of-motion', intro: 'Net force sets acceleration. Add the forces with their directions first, then divide by the mass.' },
  { slug: 'normal-reaction', name: 'Normal Reaction', chapter: 'laws-of-motion', intro: 'The push of a surface, always at right angles to the contact. It equals the weight only in particular situations.' },
  { slug: 'pseudo-force', name: 'Pseudo Force', chapter: 'laws-of-motion', intro: 'An extra force you add when you describe motion from inside an accelerating lift, car or train.' },
  { slug: 'kinetic-energy', name: 'Kinetic Energy', chapter: 'work-energy-and-power', intro: 'Energy of motion. It grows with the square of the speed, which is why ratios are so effective here.' },
  { slug: 'free-fall', name: 'Free Fall', chapter: 'motion-in-a-straight-line', intro: 'Motion under gravity alone. Take one direction as positive and keep it for the whole solution.' },
  { slug: 'simple-pendulum', name: 'Simple Pendulum', chapter: 'oscillations', intro: 'A small bob on a light string. In an accelerating lift or vehicle, replace g with its effective value.' },
  { slug: 'capacitance', name: 'Capacitance', chapter: 'electrostatic-potential-and-capacitance', intro: 'The charge a conductor stores for each volt of potential difference.' },
  { slug: 'resistance', name: 'Resistance', chapter: 'current-electricity', intro: 'What a conductor offers to current, set by its material, its length, its area and its temperature.' },
  { slug: 'refraction', name: 'Refraction', chapter: 'ray-optics', intro: 'The bending of light as it passes from one medium to another and its speed changes.' },
]

export const levels = {
  'class-11': { id: 'xi', name: 'Class XI Physics', seo: 'Class XI Physics Resources', intro: 'Build your foundation through measurement, motion, forces, energy, rotation, gravitation, properties of matter, thermal Physics, oscillations and waves. Begin with the chapter you are studying and revisit earlier concepts whenever needed.' },
  'class-12': { id: 'xii', name: 'Class XII Physics', seo: 'Class XII Physics Resources', intro: 'Explore electricity, magnetism, electromagnetic induction, optics and modern Physics. Use the concept pages to understand relationships and the practice resources to test application.' },
  neet: { id: 'neet', name: 'NEET Physics', seo: 'NEET Physics Resources', intro: 'Revise the Physics topics relevant to your examination, practise numerical questions and identify weak areas. Use the official examination syllabus to plan your coverage; the resources here support that preparation.' },
}

const list = [
  // ---------- Glossary ----------
  {
    type: 'glossary', slug: 'centripetal-acceleration', title: 'Centripetal acceleration', source: 'client',
    chapter: 'motion-in-a-plane', topic: 'circular-motion', figure: 'orbit',
    summary: 'The inward acceleration of an object moving along a circular path.',
    formula: r`a = \frac{v^2}{r} = \omega^2 r`, unit: 'm/s²', dims: 'LT⁻²',
    body: [
      { p: 'Centripetal acceleration is the inward acceleration of an object moving along a circular path. The velocity is tangent to the path, and the acceleration points towards the centre.' },
      { note: 'The formula gives the whole acceleration only for uniform circular motion. If the speed is also changing, there is a tangential part as well.' },
      { example: 'A car travels at 10 m/s around a circle of radius 20 m.', steps: [r`$a = \frac{v^2}{r} = \frac{10^2}{20}$`, r`$a = 5\ \text{m/s}^2$, directed towards the centre`] },
    ],
    related: ['angular-velocity', 'centripetal-force', 'doubling-speed-and-radius'],
  },
  {
    type: 'glossary', slug: 'angular-velocity', title: 'Angular velocity', source: 'added',
    chapter: 'motion-in-a-plane', topic: 'circular-motion', figure: 'orbit',
    summary: 'The rate at which an object turns through an angle.',
    formula: r`\omega = \frac{\Delta\theta}{\Delta t} = \frac{2\pi}{T}`, unit: 'rad/s', dims: 'T⁻¹',
    body: [
      { p: r`Angular velocity tells you how quickly the angle changes. For steady rotation, one full turn of $2\pi$ radians takes one time period $T$.` },
      { p: r`It is linked to speed by $v = \omega r$. Two points on the same rotating disc share one angular velocity, but the outer point moves faster.` },
      { example: 'A fan completes 5 turns every second. Find its angular velocity.', steps: [r`$\omega = 2\pi \times 5$`, r`$\omega = 10\pi \approx 31.4\ \text{rad/s}$`] },
    ],
    related: ['centripetal-acceleration', 'centripetal-force'],
  },
  {
    type: 'glossary', slug: 'centripetal-force', title: 'Centripetal force', source: 'added',
    chapter: 'motion-in-a-plane', topic: 'circular-motion', figure: 'orbit',
    summary: 'The net inward force that keeps an object moving in a circle.',
    formula: r`F = \frac{mv^2}{r} = m\omega^2 r`, unit: 'N', dims: 'MLT⁻²',
    body: [
      { p: 'Centripetal force is not a new kind of force. It is the name for the net force towards the centre, supplied by something real: tension in a string, friction on a tyre or gravity on a satellite.' },
      { note: 'Do not add it to a free body diagram as an extra arrow. Draw the real forces, then set their inward total equal to mv²/r.' },
      { example: 'A 0.5 kg stone moves at 4 m/s in a horizontal circle of radius 2 m. Find the inward force.', steps: [r`$F = \frac{mv^2}{r} = \frac{0.5 \times 4^2}{2}$`, r`$F = 4\ \text{N}$`] },
    ],
    related: ['centripetal-acceleration', 'a-pendulum-in-a-turning-car'],
  },
  {
    type: 'glossary', slug: 'normal-reaction', title: 'Normal reaction', source: 'added',
    chapter: 'laws-of-motion', topic: 'normal-reaction', figure: 'incline',
    summary: 'The force a surface exerts at right angles to the contact.',
    formula: r`N = mg\cos\theta`, formulaNote: 'on a smooth or rough incline, with no other force across the surface', unit: 'N', dims: 'MLT⁻²',
    body: [
      { p: 'A surface pushes back on whatever rests against it. The part of that push at right angles to the surface is the normal reaction. The part along the surface is friction.' },
      { p: 'Find it from the equation of motion perpendicular to the surface. It has no fixed formula of its own.' },
      { example: 'A 3 kg book rests on a level table. Take g = 10 m/s².', steps: [r`No vertical acceleration, so $N - mg = 0$`, r`$N = 30\ \text{N}$`] },
    ],
    related: ['why-normal-reaction-is-not-always-equal-to-weight', 'pseudo-force'],
  },
  {
    type: 'glossary', slug: 'pseudo-force', title: 'Pseudo force', source: 'added',
    chapter: 'laws-of-motion', topic: 'pseudo-force', figure: 'lift',
    summary: 'An extra force added when you work inside an accelerating frame.',
    formula: r`\vec{F}_{\text{pseudo}} = -m\vec{a}_{\text{frame}}`, unit: 'N', dims: 'MLT⁻²',
    body: [
      { p: 'Newton’s second law holds directly only in frames that are not accelerating. Inside an accelerating lift or car you can still use it, provided you add a force of size ma, opposite to the acceleration of the frame.' },
      { note: 'If you describe the motion from the ground, do not use a pseudo force at all.' },
      { example: 'A 2 kg block sits in a lift accelerating upwards at 3 m/s². Find the pseudo force in the frame of the lift.', steps: [r`$F = ma = 2 \times 3 = 6\ \text{N}$`, 'It acts downwards, opposite to the acceleration of the lift.'] },
    ],
    related: ['effective-gravity-in-a-moving-lift', 'pendulum-in-a-moving-lift'],
  },
  {
    type: 'glossary', slug: 'kinetic-energy', title: 'Kinetic energy', source: 'added',
    chapter: 'work-energy-and-power', topic: 'kinetic-energy', figure: 'ratio',
    summary: 'The energy an object has because it is moving.',
    formula: r`K = \frac{1}{2}mv^2 = \frac{p^2}{2m}`, unit: 'J', dims: 'ML²T⁻²',
    body: [
      { p: 'Kinetic energy depends on the square of the speed, so it is never negative and does not depend on direction.' },
      { p: r`The second form, with momentum $p$, is quicker when momentum is given or conserved.` },
      { example: 'Find the kinetic energy of a 2 kg ball moving at 3 m/s.', steps: [r`$K = \frac{1}{2} \times 2 \times 3^2$`, r`$K = 9\ \text{J}$`] },
    ],
    related: ['use-ratios-for-kinetic-energy', 'challenge-a-falling-object'],
  },
  {
    type: 'glossary', slug: 'time-period', title: 'Time period of a simple pendulum', source: 'added',
    chapter: 'oscillations', topic: 'simple-pendulum', figure: 'lift',
    summary: 'The time for one complete swing, there and back.',
    formula: r`T = 2\pi\sqrt{\frac{\ell}{g}}`, unit: 's', dims: 'T',
    body: [
      { p: 'For small swings, the period of a simple pendulum depends only on its length and on the acceleration due to gravity. The mass of the bob does not matter.' },
      { note: 'The formula assumes a small angle, a light string and a point bob.' },
      { example: 'A pendulum is made four times as long. What happens to its period?', steps: [r`$T \propto \sqrt{\ell}$`, r`$\frac{T_2}{T_1} = \sqrt{4} = 2$, so the period doubles`] },
    ],
    related: ['pendulum-in-a-moving-lift', 'pendulum-in-an-accelerating-vehicle'],
  },
  {
    type: 'glossary', slug: 'capacitance', title: 'Capacitance', source: 'added',
    chapter: 'electrostatic-potential-and-capacitance', topic: 'capacitance',
    summary: 'The charge stored for each unit of potential difference.',
    formula: r`C = \frac{Q}{V}`, unit: 'F (farad)', dims: 'M⁻¹L⁻²T⁴A²',
    body: [
      { p: r`Capacitance is fixed by the shape of the conductors and the material between them. For parallel plates with vacuum or air between them, $C = \frac{\varepsilon_0 A}{d}$.` },
      { note: 'A larger voltage stores more charge, but it does not change the capacitance.' },
      { example: 'A 4 μF capacitor is connected to a 12 V battery. Find the charge stored.', steps: [r`$Q = CV = 4 \times 12$`, r`$Q = 48\ \mu\text{C}$`] },
    ],
    related: ['electric-resistance'],
  },
  {
    type: 'glossary', slug: 'electric-resistance', title: 'Electric resistance', source: 'added',
    chapter: 'current-electricity', topic: 'resistance', figure: 'wire',
    summary: 'The ratio of the potential difference across a conductor to the current through it.',
    formula: r`R = \frac{V}{I} = \frac{\rho L}{A}`, unit: 'Ω (ohm)', dims: 'ML²T⁻³A⁻²',
    body: [
      { p: r`Resistance belongs to a particular piece of material. It rises with length $L$ and falls with cross sectional area $A$. The resistivity $\rho$ carries the effect of the material.` },
      { example: 'A current of 0.5 A flows when 6 V is applied across a resistor.', steps: [r`$R = \frac{V}{I} = \frac{6}{0.5}$`, r`$R = 12\ \Omega$`] },
    ],
    related: ['resistivity', 'a-question-on-electric-resistance', 'resistance-of-a-stretched-wire'],
  },
  {
    type: 'glossary', slug: 'resistivity', title: 'Resistivity', source: 'added',
    chapter: 'current-electricity', topic: 'resistance', figure: 'wire',
    summary: 'A property of a material that sets how strongly it opposes current.',
    formula: r`\rho = \frac{RA}{L}`, unit: 'Ω m', dims: 'ML³T⁻³A⁻²',
    body: [
      { p: 'Resistivity depends on the material and its temperature, not on the size or shape of the sample. Cutting or stretching a wire changes its resistance but leaves its resistivity the same.' },
      { example: 'A wire of length 2 m and area 1 × 10⁻⁶ m² has a resistance of 0.04 Ω.', steps: [r`$\rho = \frac{0.04 \times 10^{-6}}{2}$`, r`$\rho = 2 \times 10^{-8}\ \Omega\,\text{m}$`] },
    ],
    related: ['electric-resistance', 'resistance-of-a-stretched-wire'],
  },
  {
    type: 'glossary', slug: 'refractive-index', title: 'Refractive index', source: 'added',
    chapter: 'ray-optics', topic: 'refraction',
    summary: 'How many times slower light travels in a medium than in vacuum.',
    formula: r`n = \frac{c}{v}`, unit: 'none (a ratio)', dims: 'dimensionless',
    body: [
      { p: r`When light passes from one medium to another, Snell’s law connects the angles: $n_1 \sin\theta_1 = n_2 \sin\theta_2$. Light bends towards the normal when it enters a medium with a larger index.` },
      { note: 'The frequency of the light stays the same. The speed and the wavelength change.' },
      { example: 'Light travels at 2 × 10⁸ m/s in a certain glass. Find its refractive index.', steps: [r`$n = \frac{3 \times 10^8}{2 \times 10^8}$`, r`$n = 1.5$`] },
    ],
    related: [],
  },

  // ---------- Concepts ----------
  {
    type: 'concepts', slug: 'why-normal-reaction-is-not-always-equal-to-weight', title: 'Why normal reaction is not always equal to weight', source: 'client',
    chapter: 'laws-of-motion', topic: 'normal-reaction', figure: 'incline',
    summary: 'N = mg is one special case. On an incline, the surface carries only part of the weight.',
    body: [
      { p: r`A normal reaction acts perpendicular to a contact surface. On a horizontal surface with no other vertical forces and no vertical acceleration, $N = mg$.` },
      { p: r`On an incline of angle $\theta$, with no other perpendicular forces or acceleration, only the component of weight across the surface is balanced:` },
      { eq: r`N = mg\cos\theta` },
      { example: 'A 2 kg block rests on a 60° incline. Use g = 10 m/s².', steps: [r`$N = 2 \times 10 \times \cos 60^\circ$`, r`$N = 10\ \text{N}$, while the weight remains 20 N`] },
    ],
    related: ['normal-reaction', 'effective-gravity-in-a-moving-lift'],
  },
  {
    type: 'concepts', slug: 'effective-gravity-in-a-moving-lift', title: 'Why you feel heavier in a lift that starts upwards', source: 'added',
    chapter: 'laws-of-motion', topic: 'pseudo-force', figure: 'lift',
    summary: 'Your weight does not change. The push of the floor does.',
    body: [
      { p: r`What you feel is the normal reaction of the floor. In a lift accelerating upwards at $a$, the floor must hold you up and also accelerate you, so $N - mg = ma$.` },
      { eq: r`N = m(g + a) = m\,g_{\text{eff}}` },
      { p: r`If the acceleration is downwards, $g_{\text{eff}} = g - a$. At constant velocity $a = 0$, so $g_{\text{eff}} = g$ whether the lift is rising or falling.` },
      { note: 'Look at the direction of acceleration, not the direction of motion. A lift moving up but slowing down is accelerating downwards.' },
      { example: 'A 50 kg student stands in a lift accelerating upwards at 2 m/s². Use g = 10 m/s².', steps: [r`$N = 50 \times (10 + 2)$`, r`$N = 600\ \text{N}$, compared with 500 N at rest`] },
    ],
    related: ['pseudo-force', 'pendulum-in-a-moving-lift'],
  },

  {
    type: 'concepts', slug: 'newtons-second-law-with-friction', title: 'Newton’s second law with friction', source: 'client',
    chapter: 'laws-of-motion', topic: 'newtons-second-law',
    summary: 'Find the net force first. Only then divide by the mass.',
    body: [
      { p: 'Acceleration depends on the net force, not on any single force. Add the forces along the direction of motion with their signs.' },
      { eq: r`F_{\text{net}} = ma` },
      { example: 'A 5 kg block is pulled horizontally with 30 N. Friction of 10 N opposes the motion. Find its acceleration.', steps: [r`Net force $= 30 - 10 = 20\ \text{N}$`, r`$a = \frac{20}{5} = 4\ \text{m/s}^2$, in the direction of the applied force`] },
    ],
    related: ['when-force-doubles-and-mass-halves', 'normal-reaction'],
  },

  // ---------- Faster calculations ----------
  {
    type: 'faster-calculations', slug: 'maximum-height-of-a-vertical-launch', title: 'Maximum height of a vertical launch', source: 'client',
    chapter: 'motion-in-a-straight-line', topic: 'free-fall',
    summary: 'Skip the time and go straight from speed to height.',
    body: [
      { p: r`A ball is launched vertically at $u = 20\ \text{m/s}$. Take $g = 10\ \text{m/s}^2$. How high does it rise?` },
      { compare: [[r`At the peak $v = 0$`, r`$v = u - gt$, so $t = 2\ \text{s}$`, r`$H = ut - \frac{1}{2}gt^2$`, r`$H = 40 - 20 = 20\ \text{m}$`], [r`$H = \frac{u^2}{2g}$`, r`$H = \frac{400}{20} = 20\ \text{m}$`]] },
      { note: 'This applies to ideal vertical motion with constant g and no air resistance.' },
    ],
    related: ['challenge-a-falling-object', 'acceleration-at-the-highest-point'],
  },
  {
    type: 'faster-calculations', slug: 'maximum-range-of-a-projectile', title: 'Maximum range of a projectile', source: 'client',
    chapter: 'motion-in-a-plane', topic: 'projectile-motion',
    summary: 'On level ground the greatest range comes at 45°, so the angle drops out.',
    body: [
      { p: r`The range is $R = \frac{u^2 \sin 2\theta}{g}$. The largest value of $\sin 2\theta$ is 1, at $\theta = 45^\circ$, so:` },
      { eq: r`R_{\text{max}} = \frac{u^2}{g}` },
      { note: 'The projectile must land at the height from which it was launched, with no air resistance.' },
    ],
    related: ['maximum-height-of-a-vertical-launch', 'acceleration-at-the-highest-point'],
  },
  {
    type: 'faster-calculations', slug: 'use-ratios-for-kinetic-energy', title: 'Use ratios for kinetic energy', source: 'client',
    chapter: 'work-energy-and-power', topic: 'kinetic-energy', figure: 'ratio',
    summary: 'When the mass is unchanged, compare the squares of the speeds and skip the substitution.',
    body: [
      { p: r`For the same mass, $K = \frac{1}{2}mv^2$, so $K$ is proportional to $v^2$. The mass and the half cancel in a ratio.` },
      { example: 'The speed changes from 4 m/s to 6 m/s. Compare the kinetic energies.', steps: [r`$\frac{K_2}{K_1} = \left(\frac{6}{4}\right)^2 = \frac{9}{4}$`, 'The new kinetic energy is 2.25 times the original.'] },
      { note: 'This method is valid for classical kinetic energy with unchanged mass.' },
    ],
    related: ['kinetic-energy', 'resistance-of-a-stretched-wire'],
  },
  {
    type: 'faster-calculations', slug: 'pendulum-in-a-moving-lift', title: 'Pendulum in a moving lift', source: 'added',
    chapter: 'oscillations', topic: 'simple-pendulum', figure: 'lift',
    summary: 'Replace g with its effective value and write the answer directly.',
    body: [
      { p: r`Start with $T = 2\pi\sqrt{\ell/g}$. In an accelerating lift, a pseudo force $ma$ acts opposite to the acceleration, so only $g$ needs to change.` },
      { cases: [['Accelerating upwards', r`g_{\text{eff}} = g + a`, r`T = 2\pi\sqrt{\frac{\ell}{g + a}}`], ['Accelerating downwards', r`g_{\text{eff}} = g - a`, r`T = 2\pi\sqrt{\frac{\ell}{g - a}}`], ['Constant velocity', r`g_{\text{eff}} = g`, r`T = 2\pi\sqrt{\frac{\ell}{g}}`]] },
      { note: 'The downward case needs a smaller than g. In free fall the effective gravity is zero and the pendulum does not swing.' },
    ],
    related: ['pendulum-in-an-accelerating-vehicle', 'time-period', 'pendulum-in-a-fast-lift'],
  },
  {
    type: 'faster-calculations', slug: 'pendulum-in-an-accelerating-vehicle', title: 'Pendulum in an accelerating vehicle', source: 'added',
    chapter: 'oscillations', topic: 'simple-pendulum', figure: 'car',
    summary: 'Gravity and the pseudo force are at right angles, so combine them with Pythagoras.',
    body: [
      { p: r`In a car or train accelerating horizontally at $a$, the bob feels $mg$ downwards and a pseudo force $ma$ backwards. They are perpendicular, so:` },
      { eq: r`g_{\text{eff}} = \sqrt{g^2 + a^2} \qquad T = 2\pi\sqrt{\frac{\ell}{\sqrt{g^2 + a^2}}}` },
      { p: r`If the vehicle instead moves at steady speed $v$ around a level bend of radius $r$, use $a = v^2/r$.` },
      { example: 'A train accelerates at 7.5 m/s². Use g = 10 m/s². Find the effective gravity.', steps: [r`$g_{\text{eff}} = \sqrt{10^2 + 7.5^2}$. This is a 3, 4, 5 triangle scaled by 2.5`, r`$g_{\text{eff}} = 12.5\ \text{m/s}^2$`] },
      { note: 'The bob now swings about a tilted line, not about the vertical.' },
    ],
    related: ['pendulum-in-a-moving-lift', 'a-pendulum-in-a-turning-car'],
  },
  {
    type: 'faster-calculations', slug: 'resistance-of-a-stretched-wire', title: 'Resistance of a stretched wire', source: 'added',
    chapter: 'current-electricity', topic: 'resistance', figure: 'wire',
    summary: 'Stretch a wire to n times its length and its resistance becomes n² times.',
    body: [
      { p: r`Stretching keeps the volume $AL$ constant. If the length becomes $n$ times, the area becomes $1/n$ of its value.` },
      { eq: r`R' = \frac{\rho (nL)}{A/n} = n^2 R` },
      { example: 'A 3 Ω wire is stretched to three times its length.', steps: [r`$R' = 3^2 \times 3$`, r`$R' = 27\ \Omega$`] },
      { note: 'This applies to stretching. If you join wires or cut a wire, the area does not change and the resistance follows the length alone.' },
    ],
    related: ['a-question-on-electric-resistance', 'electric-resistance'],
  },

  // ---------- Question of the day ----------
  {
    type: 'question-of-the-day', slug: 'a-question-on-electric-resistance', title: 'A question on electric resistance', source: 'client',
    chapter: 'current-electricity', topic: 'resistance', figure: 'wire',
    summary: 'A wire is stretched to twice its length. What happens to its resistance?',
    question: 'A uniform wire has resistance $R$. It is stretched to twice its original length, with volume and resistivity unchanged. What is its new resistance?',
    options: ['$R/2$', '$R$', '$2R$', '$4R$'], answer: 3,
    solution: [r`Since volume is constant, the area halves.`, r`$R = \frac{\rho L}{A}$, so doubling $L$ and halving $A$ gives $4R$.`],
    related: ['resistance-of-a-stretched-wire', 'electric-resistance'],
  },
  {
    type: 'question-of-the-day', slug: 'pendulum-in-a-fast-lift', title: 'A pendulum in a lift', source: 'added',
    chapter: 'oscillations', topic: 'simple-pendulum',
    summary: 'A lift accelerates upwards at 3g. What is the new period?',
    question: 'A simple pendulum has period $T$ in a lift at rest. The lift then accelerates upwards with $a = 3g$. What is the new period?',
    options: ['$T/4$', '$T/2$', '$T$', '$2T$'], answer: 1,
    solution: [r`The effective gravity is $g + 3g = 4g$.`, r`$T \propto \frac{1}{\sqrt{g}}$, so the new period is $\frac{T}{\sqrt{4}} = \frac{T}{2}$.`],
    related: ['pendulum-in-a-moving-lift', 'time-period'],
  },
  {
    type: 'question-of-the-day', slug: 'doubling-speed-and-radius', title: 'Doubling speed and radius', source: 'added',
    chapter: 'motion-in-a-plane', topic: 'circular-motion', figure: 'orbit',
    summary: 'Both the speed and the radius of a circular path are doubled.',
    question: 'A particle moves in a circle with centripetal acceleration $a$. Its speed and the radius of its path are both doubled. What is its new centripetal acceleration?',
    options: ['$a/2$', '$a$', '$2a$', '$4a$'], answer: 2,
    solution: [r`$a = \frac{v^2}{r}$. Doubling $v$ multiplies $a$ by 4, and doubling $r$ divides it by 2.`, r`The new acceleration is $2a$.`],
    related: ['centripetal-acceleration', 'use-ratios-for-kinetic-energy'],
  },

  {
    type: 'question-of-the-day', slug: 'when-force-doubles-and-mass-halves', title: 'Force doubles, mass halves', source: 'client',
    chapter: 'laws-of-motion', topic: 'newtons-second-law',
    summary: 'Use proportional reasoning with Newton’s second law.',
    question: 'The net force on a body doubles and its mass halves. What happens to its acceleration?',
    options: ['It becomes half', 'It becomes twice', 'It becomes four times', 'It is unchanged'], answer: 2,
    solution: [r`$a = \frac{F}{m}$, so the new acceleration is $\frac{2F}{m/2} = 4a$.`],
    related: ['newtons-second-law-with-friction', 'use-ratios-for-kinetic-energy'],
  },
  {
    type: 'question-of-the-day', slug: 'acceleration-at-the-highest-point', title: 'Acceleration at the highest point', source: 'client',
    chapter: 'motion-in-a-straight-line', topic: 'free-fall',
    summary: 'A body is thrown straight up. What is its acceleration at the top?',
    question: 'A body is projected vertically upwards. What is its acceleration at the highest point?',
    options: ['Zero', '$g$, vertically downwards', '$g$, vertically upwards', 'It depends on the initial velocity'], answer: 1,
    solution: ['The velocity is zero for an instant at the top, but gravity still acts.', r`The acceleration is $g$, vertically downwards, throughout the flight. This ignores air resistance.`],
    related: ['zero-velocity-and-acceleration', 'maximum-height-of-a-vertical-launch'],
  },
  {
    type: 'question-of-the-day', slug: 'zero-velocity-and-acceleration', title: 'Zero velocity, nonzero acceleration', source: 'client',
    chapter: 'motion-in-a-straight-line', topic: 'free-fall',
    summary: 'Can both be true at the same instant?',
    question: 'Can a body have zero velocity and nonzero acceleration?',
    options: ['Yes', 'No'], answer: 0,
    solution: ['Acceleration is the rate of change of velocity, so it can act at the instant the velocity is zero.', 'A ball thrown straight up is an example. At its highest point it is momentarily at rest while gravity still accelerates it downwards.'],
    related: ['acceleration-at-the-highest-point', 'challenge-a-falling-object'],
  },

  // ---------- Challenges ----------
  {
    type: 'challenges', slug: 'challenge-a-falling-object', title: 'Challenge: a falling object', source: 'client',
    chapter: 'motion-in-a-straight-line', topic: 'free-fall', figure: 'fall',
    summary: 'Find the speed and the time for a 20 m drop, by two routes.',
    question: 'A ball is dropped from rest from a height of 20 m. Ignore air resistance and take g = 10 m/s². Find its speed just before impact and the time taken.',
    solution: [r`$v^2 = 2gh = 400$, so $v = 20\ \text{m/s}$`, r`$t = \frac{v}{g} = 2\ \text{s}$`, 'The same speed follows from conservation of mechanical energy.'],
    related: ['kinetic-energy', 'use-ratios-for-kinetic-energy'],
  },
  {
    type: 'challenges', slug: 'a-pendulum-in-a-turning-car', title: 'Challenge: a pendulum in a turning car', source: 'added',
    chapter: 'oscillations', topic: 'simple-pendulum', figure: 'car',
    summary: 'Circular motion and oscillation in one problem.',
    question: 'A car moves at a steady 10 m/s around a level bend of radius 10 m. A simple pendulum hangs from its ceiling. Take g = 10 m/s². Find the angle the string makes with the vertical when the bob hangs still in the car, and the ratio of the new period to the period at rest.',
    solution: [r`$a = \frac{v^2}{r} = \frac{100}{10} = 10\ \text{m/s}^2$`, r`$\tan\theta = \frac{a}{g} = 1$, so $\theta = 45^\circ$`, r`$g_{\text{eff}} = \sqrt{10^2 + 10^2} = \sqrt{2}\,g$`, r`$\frac{T'}{T} = \sqrt{\frac{g}{\sqrt{2}\,g}} = 2^{-1/4} \approx 0.84$`],
    related: ['pendulum-in-an-accelerating-vehicle', 'centripetal-acceleration'],
  },

  // ---------- Blogs ----------
  {
    type: 'blogs', slug: 'how-to-review-a-physics-mock-test', title: 'How to review a Physics mock test', source: 'client',
    summary: 'Sort every mistake into concept, method or arithmetic, then practise the one that failed.',
    body: [
      { p: 'Start with the questions you got wrong, but also review correct answers that took too long.' },
      { h: 'Divide mistakes into three categories' },
      { list: ['**Concept.** Revisit the principle and solve one new example.', '**Method.** Compare your approach with a valid shorter solution.', '**Arithmetic.** Identify the exact step and practise it separately.'] },
      { h: 'Come back to the hard ones' },
      { p: 'Repeat the difficult questions after a gap rather than immediately memorising the answer.' },
    ],
    related: ['use-ratios-for-kinetic-energy', 'a-question-on-electric-resistance'],
  },
]

const chapterLevel = Object.fromEntries(chapters.map((c) => [c.slug, c.level]))
const complete = (x) => ({
  ...x,
  id: x.slug,
  level: x.chapter ? chapterLevel[x.chapter] : null,
  path: `/physics-universe/${x.type}/${x.slug}`,
  access: 'public',
  reviewedBy: x.reviewedBy ?? null,
})
export const resources = list.map(complete)

export const getType = (id) => types.find((t) => t.id === id)
export const getResource = (slug) => resources.find((x) => x.slug === slug)
export const getChapter = (slug) => chapters.find((c) => c.slug === slug)
export const getTopic = (slug) => topics.find((t) => t.slug === slug)
export const byType = (id) => resources.filter((x) => x.type === id)
export const byLevel = (id) => (id === 'neet' ? resources : resources.filter((x) => x.level === id))

/** The question changes at midnight and works through the list in order. */
export function questionOfTheDay(now = new Date()) {
  const all = byType('question-of-the-day')
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000)
  return all[day % all.length]
}

const strip = (s) => s.replace(/\\[a-z]+|[$^_{}\\]/gi, ' ').toLowerCase()
export function searchResources(query) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return resources
    .map((x) => {
      const title = x.title.toLowerCase()
      const tags = [getTopic(x.topic)?.name, getChapter(x.chapter)?.name, getType(x.type).label].join(' ').toLowerCase()
      const text = strip([x.summary, x.question, ...(x.body || []).map((b) => b.p || b.note || '')].join(' '))
      let score = 0
      for (const w of words) {
        const s = (title.includes(w) ? 6 : 0) + (tags.includes(w) ? 3 : 0) + (text.includes(w) ? 1 : 0)
        if (!s) return null
        score += s
      }
      return { x, score }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map((h) => h.x)
}

/** Published answers. This one is an editorial sample from the client's document, not a student's question. */
export const answers = [
  {
    slug: 'why-is-acceleration-nonzero-at-constant-speed',
    title: 'Why is acceleration nonzero at constant speed?',
    level: 'xi', chapter: 'motion-in-a-plane', featured: true, sample: true, figure: 'orbit',
    short: 'Because velocity includes direction as well as magnitude, and the direction keeps changing.',
    body: [
      r`In uniform circular motion, speed is constant but direction changes continuously. Acceleration therefore points towards the centre and has magnitude $\frac{v^2}{r}$.`,
      'Example: a stone moving in a circle at constant speed.',
    ],
    related: ['centripetal-acceleration'],
  },
]

/**
 * Turns an item written in the admin area into the shape used above. The text has one paragraph for
 * each blank line; a line can start with "# " (heading), "- " (list), "! " (condition) or "> " (example).
 */
function fromEditor(type, slug, d) {
  const lines = (t) => (t || '').split('\n').map((x) => x.trim()).filter(Boolean)
  const body = (d.text || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((block) => {
    const rows = lines(block)
    if (block.startsWith('# ')) return { h: block.slice(2) }
    if (block.startsWith('! ')) return { note: block.slice(2) }
    if (block.startsWith('> ')) return { example: rows[0].slice(2), steps: rows.slice(1) }
    if (rows.every((x) => x.startsWith('- '))) return { list: rows.map((x) => x.slice(2)) }
    return { p: rows.join(' ') }
  })
  return {
    type, slug, title: d.title, summary: d.summary, chapter: d.chapter || null, topic: d.topic || null, reviewedBy: d.reviewedBy, source: 'editor', related: d.related || [], body,
    ...(d.formula && { formula: d.formula, unit: d.unit || '', dims: d.dims || '' }),
    ...(d.question && { question: d.question, solution: lines(d.solution) }),
    ...(d.options?.length && { options: d.options, answer: Number(d.answer) }),
    ...(type === 'answer' && { short: d.summary, featured: !!d.featured, level: chapterLevel[d.chapter] ?? null, body: body.map((b) => b.p || b.note || b.h || b.example || '').filter(Boolean) }),
  }
}

let originals
/** Adds items published in the admin area, or replaces the ones above that have the same address. */
export function applyContent(items, faqs) {
  originals ??= { resources: [...resources], answers: [...answers], faqs: [...faqs] }
  const merge = (target, base, mine, build) => {
    const slugs = new Set(mine.map((x) => x.slug))
    target.splice(0, target.length, ...mine.filter((x) => !x.hidden).map(build), ...base.filter((x) => !slugs.has(x.slug)))
  }
  merge(answers, originals.answers, items.filter((x) => x.type === 'answer'), (x) => fromEditor('answer', x.slug, x.data))
  merge(resources, originals.resources, items.filter((x) => getType(x.type)), (x) => complete(fromEditor(x.type, x.slug, x.data)))
  const own = items.filter((x) => x.type === 'faq' && !x.hidden)
  faqs.splice(0, faqs.length, ...originals.faqs, ...(own.length ? [{ group: 'More questions', items: own.map((x) => [x.data.title, x.data.text]) }] : []))
}
