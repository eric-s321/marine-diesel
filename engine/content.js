// What the page says: the lines, every stop on them, and the things you can break.
// A stop: name, line, anchor on the engine [x,y,z mm], view [az, el, radius, target, half-width?], with: other parts
// left solid beside it, drive, what, quit, video [n, time].
const LINES = {
  air: { name: 'Air', col: '#a5dcff', stops: ['airf', 'intake', 'cyl', 'exman', 'elbow', 'muff'], view: [26, 32, 430, [220, 120, -50], 520], vid: [1, '1:19'],
    what: 'Fire needs oxygen. Fresh air comes in on one side of the engine, and what’s left after the burn goes out on the other.',
    four: ['outside', 'the pistons', 'the air filter', 'out with the exhaust'] },
  fuel: { name: 'Fuel', col: '#ff7d97', stops: ['tank', 'pf', 'lift', 'ff', 'ipump', 'inj', 'cyl'], view: [-52, 20, 440, [290, 150, 170], 640], vid: [3, '0:00'],
    what: 'Fuel has to arrive clean, with no air in it, and at a huge pressure. Every stop on this line is there for one of those three.',
    four: ['the tank', 'the lift and injection pumps', 'two filters', 'burned in the cylinders'] },
  oil: { name: 'Oil', col: '#ffb347', stops: ['sump', 'opump', 'of', 'gal', 'brg'], loop: true, view: [-46, 8, 290, [0, 70, 0]], vid: [4, '2:37'],
    what: 'Oil keeps metal from touching metal. It goes round and round and is never supposed to leave the engine.',
    four: ['the sump', 'the oil pump', 'the oil filter', 'back to the sump'] },
  cool: { name: 'Coolant', col: '#6fe39a', stops: ['wpump', 'block', 'head', 'thst', 'hx'], loop: true, view: [30, 24, 300, [-10, 190, -20]], vid: [5, '1:40'],
    what: 'Clean coolant picks up heat from the hot metal and hands it to the seawater. It’s a sealed loop, so the same coolant keeps going round.',
    four: ['the engine', 'the coolant pump', 'nothing, it’s sealed', 'round again'] },
  sea: { name: 'Sea', col: '#5fb0ff', stops: ['seacock', 'strain', 'rwp', 'hx', 'elbow'], view: [-14, 26, 540, [-170, 60, 70], 420], vid: [5, '4:03'],
    what: 'Seawater only passes through. It takes the heat from the coolant, then cools the exhaust on its way out of the boat.',
    four: ['the seacock', 'the raw water pump', 'the strainer', 'overboard with the exhaust'] },
  power: { name: 'Power', col: '#ffe27a', stops: ['cyl', 'piston', 'crank', 'fly', 'gbox', 'prop'], view: [-58, 12, 480, [330, 70, 0], 640], vid: [1, '0:50'],
    what: 'The burn shoves the pistons, the pistons turn the crankshaft, and the crankshaft turns the propeller. It also turns everything that keeps the burn going.',
    four: ['the burn', 'the pistons and crankshaft', null, 'the propeller'] }
};

const STOPS = {
  // ---- air
  airf: { name: 'air filter', line: ['air'], at: [195, 300, 112], view: [-62, 20, 230, [120, 230, 60]], vid: [2, '7:01'],
    what: 'Catches dust and grit before they get to the pistons.',
    quit: 'Clogged, it strangles the engine. There is more fuel than the air can burn, and the leftover comes out as black smoke.' },
  intake: { name: 'intake manifold', line: ['air'], at: [-60, 262, 126], view: [-56, 24, 230, [0, 220, 60]], vid: [1, '1:19'],
    what: 'A pipe with a branch for each cylinder. The pistons pull the air through it as they go down.',
    quit: 'There isn’t much here to go wrong. A gap in it lets in air that never went through the filter.' },
  cyl: { name: 'cylinder', with: ['piston', 'valve', 'inj'], line: ['air', 'fuel', 'power'], at: [-88, 205, 34], view: [-40, 16, 185, [-20, 175, 0]], see: .5, vid: [2, '0:20'], strokes: true,
    what: 'Where the fuel burns. The piston squeezes the air until it’s so hot that the fuel lights itself the moment it is sprayed in. There is no spark plug.',
    quit: 'Worn rings or a leaky valve let the squeeze escape. The air never gets hot enough, so the engine is hard to start.' },
  exman: { name: 'exhaust manifold', line: ['air'], at: [20, 250, -148], view: [46, 16, 230, [20, 220, -60]], vid: [1, '1:19'],
    what: 'Collects the burnt gas from all three cylinders into one pipe.',
    quit: 'A leak here lets hot exhaust into the boat, and exhaust has carbon monoxide in it. You can’t smell carbon monoxide.' },
  elbow: { name: 'mixing elbow', line: ['air', 'sea'], at: [206, 382, -122], view: [56, 16, 230, [150, 270, -100]], vid: [5, '4:56'],
    what: 'Seawater gets sprayed into the hot exhaust here, which cools it enough for a rubber hose. From here on they leave the boat together.',
    quit: 'Carbon slowly chokes it. The engine can’t breathe out, so you get black smoke and it won’t reach full speed.' },
  muff: { name: 'muffler', line: ['air'], at: [420, -60, -250], view: [58, 14, 350, [330, 80, -150]], vid: [5, '5:39'],
    what: 'Sits low, so the water drains into it and not back into the engine. The exhaust blows the water out over the side.',
    quit: 'Crank for too long without starting and it fills, because there is no exhaust to blow it out. Then seawater backs up into the engine. After a few tries, close the seacock while you crank, and open it the second it starts.' },
  // ---- fuel
  tank: { name: 'tank', line: ['fuel'], at: [560, 230, 500], view: [-52, 18, 430, [430, 150, 280]], vid: [3, '8:15'],
    what: 'Holds the diesel. A half-empty tank breathes in damp air, so water and sludge collect at the bottom.',
    quit: 'Rough water stirs the sludge up and sends it straight to the first filter. That’s why engines tend to quit in rough water.' },
  pf: { name: 'first filter', line: ['fuel'], at: [330, 222, 368], view: [-62, 12, 290, [250, 130, 220]], vid: [3, '1:58'],
    what: 'Water and the bigger bits of dirt sink into the clear bowl, and you let them out through the drain at the bottom.',
    quit: 'Clogged, everything after it starves. The engine fades and dies, then may restart after a rest.' },
  lift: { name: 'lift pump', line: ['fuel'], at: [50, 108, 138], view: [-74, 10, 185, [40, 110, 60]], drive: 'gears', vid: [3, '1:17'],
    what: 'Sucks fuel from the tank and pushes it on to the fine filter. Everything before it is being sucked, everything after it is being pushed. On some engines it’s electric.',
    quit: 'A leak after it drips fuel. A leak before it stays dry and sucks in air, so if the engine stumbles and nothing is dripping, look there.' },
  ff: { name: 'fine filter', line: ['fuel'], at: [98, 180, 134], view: [-74, 12, 185, [70, 150, 60]], vid: [3, '2:42'],
    what: 'The last filter before the tight parts. It stops specks down to about the size of a red blood cell.',
    quit: 'Clogged, it starves the injection pump. Change it, and you have let air in, so bleed the line afterward.' },
  ipump: { name: 'injection pump', with: ['gears'], line: ['fuel'], at: [-85, 112, 136], view: [-62, 12, 195, [-50, 110, 60]], drive: 'gears', vid: [3, '3:13'],
    what: 'Measures out less than half a drop for each cylinder and squeezes it hard enough to open the injector. The governor on it decides how much.',
    quit: 'Give it one bubble of air and it squashes the bubble instead of opening the injector. The parts inside fit so closely that a speck of grit or a drop of water ruins them.' },
  inj: { name: 'injectors', with: ['piston'], line: ['fuel'], at: [0, 306, 58], view: [-58, 24, 195, [-30, 240, 50]], vid: [3, '6:01'],
    what: 'A needle held shut by a spring. When the pressure is high enough it lifts, and fuel sprays out as mist. On many small sailboat diesels it sprays into a little side chamber first.',
    quit: 'If one dribbles, you get drops instead of mist. Drops don’t burn well, so you get smoke and carbon.' },
  // ---- oil
  sump: { name: 'sump', line: ['oil'], at: [44, -100, 60], view: [-44, 4, 250, [0, 10, 0]], shellish: true, vid: [4, '6:13'],
    what: 'The pan at the bottom where the oil sits. The dipstick reads its level.',
    quit: 'Dropping level: oil is leaking or burning. Rising level is worse, because nothing on this line adds oil. Fuel, coolant or seawater is getting in. Milky oil means water.' },
  opump: { name: 'oil pump', with: ['gears'], line: ['oil'], at: [-162, -52, 60], view: [-30, 4, 200, [-80, 10, 20]], see: .5, drive: 'gears', vid: [4, '3:26'],
    what: 'Pulls oil from the sump and keeps the bearings fed. It makes flow. The pressure on your gauge comes from pushing that flow through small gaps.',
    quit: 'The oil film squeezes out in seconds. If the oil alarm goes off, shut the engine down right away.' },
  of: { name: 'oil filter', line: ['oil'], at: [62, 30, 156], view: [-70, 2, 190, [40, 50, 60]], vid: [4, '4:34'],
    what: 'Catches the grit before it gets to the bearings.',
    quit: 'Clogged, a bypass opens and dirty oil goes around the filter. You won’t notice a thing, so change it by the hours.' },
  gal: { name: 'main gallery', with: ['crank'], line: ['oil'], at: [-10, 40, 70], view: [-60, 8, 210, [0, 60, 20]], see: .5, vid: [4, '2:37'],
    what: 'A long passage drilled through the block. Small holes branch off it to every main bearing, the camshaft and the rockers.',
    quit: 'Low pressure here when the engine is hot and cruising means too little oil, thin oil, or worn bearings.' },
  brg: { name: 'bearings', with: ['crank', 'piston'], line: ['oil'], at: [-44, 0, 30], view: [-52, 4, 200, [0, 30, 0]], see: .5, vid: [4, '0:48'],
    what: 'Plain metal sleeves. The spinning shaft drags oil into the gap and floats on it, so metal never touches metal. The crankshaft is drilled so the oil gets to the rods too.',
    quit: 'Stop the oil and the shaft drops onto bare metal in seconds. As they wear, the gaps grow and the oil pressure falls.' },
  // ---- coolant
  wpump: { name: 'coolant pump', with: ['belt'], line: ['cool'], at: [-186, 222, 40], view: [-28, 14, 210, [-110, 170, 0]], drive: 'belt', vid: [5, '1:40'],
    what: 'Pushes coolant into the block and around the loop.',
    quit: 'If the belt goes, this stops. The temperature climbs even though water is still coming out with the exhaust.' },
  block: { name: 'block', line: ['cool'], at: [-20, 160, 62], view: [-52, 12, 230, [0, 120, 0]], shellish: true, see: .5, vid: [5, '1:40'],
    what: 'Coolant runs around the outside of each cylinder and picks up heat.',
    quit: 'Low coolant leaves the hottest metal dry. If the level keeps dropping, find out where it goes, and check that the oil hasn’t turned milky.' },
  head: { name: 'cylinder head', line: ['cool'], at: [-60, 266, 62], view: [-50, 24, 220, [0, 210, 0]], shellish: true, see: .5, vid: [5, '1:40'],
    what: 'The roof of the cylinders, and the hottest part of all. Coolant runs through it, around the valves and injectors.',
    quit: 'A gasket seals it to the block. If that fails, coolant, oil and burnt gas can get into each other.' },
  thst: { name: 'thermostat', line: ['cool'], at: [-112, 324, 46], view: [-30, 22, 195, [-60, 260, 0]], vid: [5, '1:57'],
    what: 'A valve worked by wax. Cold, it stays shut and the coolant takes a shortcut back to the pump, so the engine warms up fast. Hot, it opens and lets coolant out to the heat exchanger.',
    quit: 'Stuck shut, the engine overheats. Stuck open, it never warms up.' },
  hx: { name: 'heat exchanger', line: ['cool', 'sea'], at: [-30, 356, -140], view: [42, 24, 230, [0, 260, -70]], shellish: true, vid: [5, '2:54'],
    what: 'A bundle of small tubes. Seawater runs inside them and coolant runs around them. The heat crosses over. The water never does.',
    quit: 'With some tubes blocked it only overheats when you work the engine hard. The zinc anode gets eaten in its place, so change it before it’s used up.' },
  // ---- sea
  seacock: { name: 'seacock', line: ['sea'], at: [-560, -175, 340], view: [-34, 14, 330, [-400, -30, 200]], vid: [5, '4:03'],
    what: 'The valve in the hull where seawater comes in.',
    quit: 'Leave it shut and the raw water pump runs dry, which can ruin it in about a minute.' },
  strain: { name: 'strainer', line: ['sea'], at: [-420, 96, 286], view: [-40, 14, 290, [-320, 50, 170]], vid: [5, '4:03'],
    what: 'A basket that catches weed before it gets to the pump.',
    quit: 'Packed with weed, it chokes the flow. Less water comes out with the exhaust, and the engine runs hot.' },
  rwp: { name: 'raw water pump', with: ['gears'], line: ['sea'], at: [-218, 78, 122], view: [-6, 14, 205, [-150, 70, 60]], drive: 'gears', vid: [5, '4:03'],
    what: 'A rubber wheel with floppy blades. They fold at a bump in the housing and squeeze the water out, then spring back and suck in more. Here it runs off the gears. On plenty of engines it has a belt instead, often the same one as the alternator, so find out which yours has.',
    quit: 'Run dry, the blades tear off. Count the pieces when you change it. A missing blade is downstream, blocking something.' },
  // ---- power
  piston: { name: 'pistons', with: ['crank'], line: ['power'], at: [-88, 150, 38], view: [-54, 8, 195, [0, 110, 0]], see: .5, vid: [2, '3:59'],
    what: 'Each burn shoves one down with thousands of pounds of force. The connecting rod turns that shove into a turn of the crankshaft.',
    quit: 'Worn rings let oil get up into the burn. Burning oil makes blue smoke.' },
  crank: { name: 'crankshaft', with: ['piston', 'gears', 'fly'], line: ['power'], at: [0, -24, 34], view: [-50, 6, 220, [0, 40, 0]], see: .5, vid: [1, '4:00'], turns: ['fly', 'gears', 'belt'],
    what: 'The one shaft that runs everything. The pistons turn it, and it turns the propeller, the gears and the belt.',
    quit: 'When this stops, all five streams stop with it.' },
  fly: { name: 'flywheel', with: ['crank'], line: ['power'], at: [152, 130, 100], view: [-118, 12, 250, [80, 50, 0]], see: .5, vid: [2, '5:21'],
    what: 'A heavy disc. It soaks up a little of each push and gives it back in between, which carries the pistons through.',
    quit: 'The starter motor grabs the teeth on its rim. If those teeth are chewed up, the starter grinds instead of cranking.' },
  gbox: { name: 'gearbox', line: ['power'], at: [250, 30, 66], view: [-104, 14, 290, [170, 30, 0]], vid: [1, '0:50'],
    what: 'Gives you forward, neutral and reverse, and slows the spin down to suit the propeller.',
    quit: 'Most have their own oil, separate from the engine. It needs checking and changing too.' },
  prop: { name: 'propeller', line: ['power'], at: [900, 70, 40], view: [-112, 10, 420, [560, 20, 0], 520], vid: [3, '4:52'],
    what: 'Where the push finally reaches the water.',
    quit: 'Weed or a rope on it loads the engine down. The governor keeps adding fuel, and the extra comes out as black smoke.' },
  gears: { name: 'timing gears', with: ['crank', 'cam'], line: ['power'], at: [-158, 96, 150], view: [-24, 8, 210, [-90, 60, 20]], see: .5, vid: [2, '6:02'], turns: ['cam', 'ipump', 'rwp', 'opump'],
    what: 'Keep the valves and the fuel spray locked to the crankshaft. The big gears go around once for every two turns of the crank.',
    quit: 'Put one back a single tooth off, and every valve or every spray shows up at the wrong time.' },
  cam: { name: 'camshaft', with: ['valve', 'gears'], line: ['power'], at: [-40, 104, -84], view: [40, 10, 210, [0, 110, -20]], see: .5, vid: [2, '6:02'],
    what: 'A rod with egg-shaped lumps on it. When a lump comes around it lifts a push rod, which tips a rocker, which opens a valve.',
    quit: 'It has to stay in step with the crankshaft. That’s what the marks on the timing gears are for.' },
  valve: { name: 'valves', with: ['cam'], line: ['power'], at: [-105, 304, -30], view: [-46, 28, 190, [-20, 250, 0]], see: .5, vid: [2, '0:20'],
    what: 'Two doors in the roof of each cylinder. One lets fresh air in, and one lets the used-up gas out.',
    quit: 'If one doesn’t shut all the way, the squeeze leaks out and that cylinder is slow to light.' },
  belt: { name: 'belt', with: ['wpump', 'alt'], line: ['power'], at: [-206, 110, 44], view: [22, 10, 250, [-120, 120, -50]], vid: [6, '2:03'], turns: ['wpump', 'alt'],
    what: 'Carries the turn of the crankshaft to the coolant pump and the alternator.',
    quit: 'If it snaps, both stop. The charge light comes on, and then the temperature climbs. On some engines the raw water pump is on a belt too.' },
  alt: { name: 'alternator', with: ['belt'], line: ['power'], at: [-140, 196, -226], view: [34, 14, 230, [-80, 140, -110]], drive: 'belt', vid: [1, '4:00'],
    what: 'Charges the battery while the engine runs.',
    quit: 'The charge light comes on. If the belt is gone too, the coolant pump has stopped as well.' },
  bat: { name: 'battery', line: ['power'], at: [-120, 30, -455], view: [52, 16, 380, [-60, 40, -300]], vid: [2, '3:16'],
    what: 'Runs the starter motor and the glow plugs.',
    quit: 'Weak, it cranks the engine slowly. The squeezed air has time to lose its heat, and the fuel won’t light.' },
  start: { name: 'starter', with: ['fly'], line: ['power'], at: [70, 26, -156], view: [66, 6, 230, [50, 50, -50]], vid: [6, '0:08'],
    what: 'Spins the flywheel for a few seconds, until the engine can keep itself going.',
    quit: 'With no starter, nothing turns, so there is no squeeze and no heat to light the fuel.' },
  // ---- not on the map, but you can tap them
  gov: { name: 'throttle lever', line: ['fuel'], near: 'ipump', at: [44, 100, 104], view: [-74, 10, 185, [0, 100, 60]], vid: [3, '4:52'],
    what: 'It squeezes the governor’s spring. You’re not asking for fuel, you’re asking for a speed, and the governor adds or cuts fuel to hold it.',
    quit: 'Black smoke at full throttle is often the governor doing its job, pouring in fuel for an engine that can’t reach the speed you asked for.' },
  dip: { name: 'dipstick', line: ['oil'], near: 'sump', at: [118, 196, 100], view: [-70, 10, 210, [60, 80, 40]], vid: [4, '6:13'],
    what: 'Reads the oil level in the sump, and shows you the oil itself.',
    quit: 'Black oil is normal, because oil holds soot. Milky oil has water in it. Thin oil that smells of diesel has fuel in it.' },
  ocap: { name: 'oil filler cap', line: ['oil'], near: 'sump', at: [-70, 350, -30], view: [-40, 28, 220, [-20, 240, 0]], vid: [4, '6:13'],
    what: 'New oil goes in here and drains down to the sump.', quit: null },
  pcap: { name: 'coolant filler cap', line: ['cool'], near: 'hx', at: [-40, 378, -122], view: [38, 26, 220, [-10, 270, -60]], vid: [5, '6:46'],
    what: 'Where you top up the coolant.',
    quit: 'Never open it when the engine is hot. The loop is under pressure, and hot coolant can flash into steam.' },
  feet: { name: 'engine mounts', line: ['power'], near: null, at: [-104, -44, 132], view: [-48, 6, 260, [0, 40, 0]], vid: null,
    what: 'Rubber feet that hold the engine up and soak up its shaking.', quit: null }
};

// Break something. steps: [seconds after it breaks, what you notice]
const FAULTS = [
  { id: 'shut', name: 'Seacock left shut', at: 'seacock', line: 'sea',
    steps: [[.4, 'No water comes out with the exhaust.'], [3.5, 'The raw water pump is running dry. Its rubber impeller can be ruined in about a minute.'], [7, 'The coolant has nowhere to leave its heat, so the temperature climbs.']],
    rule: 'No water over the side points at the blue line. Start at the seacock and walk along it.' },
  { id: 'belt', name: 'Belt snaps', at: 'belt', line: 'power',
    steps: [[.4, 'The charge light comes on. The alternator has stopped.'], [4, 'The coolant pump has stopped too, so the temperature climbs.'], [7.5, 'Water still comes out with the exhaust, because this raw water pump runs off the gears. If yours is on the belt, the water stops too.']],
    rule: 'Two problems at once? Ask what the two parts have in common.' },
  { id: 'clog', name: 'First filter clogs', at: 'pf', line: 'fuel', throttle: .75,
    steps: [[.4, 'Everything after the filter starts to starve.'], [3, 'The engine slowly loses power.'], [9, 'It dies. Wait ten minutes and it may start right up, then fade again.']],
    rule: 'A slow fade is a line running dry. Start at the first filter, then look for gunk in the tank.' },
  { id: 'air', name: 'Air gets in the fuel', at: 'pf', tag: 'loose joint', tagAt: [262, 230, 338], line: 'fuel', throttle: .5,
    steps: [[.4, 'A loose hose joint at the first filter sucks in air. Nothing drips, because this side of the lift pump is suction.'], [2.5, 'The injection pump squashes the bubbles, so the injectors stop opening. The engine stumbles.'], [6.5, 'It stops.']],
    rule: 'Look before the lift pump. Fix the joint, then bleed the line in the order the fuel flows: filters, pump, injectors.' },
  { id: 'oil', name: 'Oil runs out', at: 'sump', line: 'oil',
    steps: [[.4, 'The oil pump has nothing to pick up. The pressure drops and the alarm goes off.'], [3, 'The film between the crankshaft and its bearings squeezes out.'], [5.5, 'Metal meets metal. You have seconds, not minutes.']],
    rule: 'Don’t motor home on this one. Shut the engine down right away.' },
  { id: 'stat', name: 'Thermostat sticks shut', at: 'thst', line: 'cool',
    steps: [[.4, 'Plenty of water comes out with the exhaust, so the blue line is fine.'], [3, 'Coolant goes round inside the engine but can’t get out to the heat exchanger.'], [6, 'The temperature climbs.']],
    rule: 'Hot, with water still coming out over the side, points at the green line: low coolant, a slipping belt, or a stuck thermostat.' },
  { id: 'choke', name: 'Mixing elbow clogs up', at: 'elbow', line: 'air', throttle: .9,
    steps: [[.4, 'Burnt gas can’t get out, so less fresh air can get in.'], [2.5, 'The engine won’t reach full speed.'], [5, 'The governor keeps adding fuel that can’t burn. It comes out as black smoke.']],
    rule: 'Black smoke means too much fuel for the air. Check the air filter and the elbow, then the propeller and the bottom of the boat.' }
];

// The map. Same picture as the one in the videos, plus the power line. Units are the SVG's own.
const MAP = {
  w: 2000, h: 1046,
  lines: [
    { l: 'air', col: 'air', pts: [[215, 96], [745, 96], [890, 206]], stops: ['airf', 'intake'] },
    { l: 'air', col: 'exh', pts: [[1030, 206], [1175, 96], [1965, 96]], stops: ['exman', 'elbow', 'muff'], arrow: true },
    { l: 'fuel', col: 'fuel', pts: [[215, 430], [960, 430], [960, 348]], stops: ['tank', 'pf', 'lift', 'ff', 'ipump', 'inj'] },
    { l: 'oil', col: 'oil', pts: [[262, 614], [1085, 614], [1085, 690], [262, 690], [262, 614]], stops: ['sump', 'opump', 'of', 'gal', 'brg'] },
    { l: 'cool', col: 'cool', pts: [[420, 846], [1330, 846], [1330, 772], [420, 772], [420, 846]], stops: ['wpump', 'block', 'head', 'thst', 'hx'] },
    { l: 'sea', col: 'sea', pts: [[215, 972], [1762, 972], [1762, 112]], stops: ['seacock', 'strain', 'rwp', 'hx', 'elbow'] },
    { l: 'power', col: 'power', pts: [[1046, 262], [1660, 262]], stops: ['piston', 'crank', 'fly', 'gbox', 'prop'] },
    { l: 'power', col: 'power', pts: [[1290, 280], [1290, 430], [1640, 430]], stops: ['gears', 'cam', 'valve'] },
    { l: 'power', col: 'power', pts: [[1234, 280], [1234, 600], [1660, 600]], stops: ['belt', 'alt', 'bat', 'start'] }
  ],
  // stop: [x, y, label dx, label dy, anchor]
  at: {
    airf: [330, 96, 0, -34, 'middle'], intake: [610, 96, 0, -34, 'middle'], exman: [1330, 96, 0, -34, 'middle'], elbow: [1762, 96, 10, -34, 'end'], muff: [1890, 96, 0, 60, 'middle'],
    tank: [262, 430, 0, 60, 'middle'], pf: [410, 430, 0, -34, 'middle'], lift: [560, 430, 0, 66, 'middle'], ff: [706, 430, 0, -34, 'middle'], ipump: [846, 430, 0, 66, 'middle'], inj: [960, 430, 32, 14, 'start'],
    sump: [262, 614, 0, -34, 'middle'], opump: [446, 614, 0, -42, 'middle'], of: [645, 614, 0, -34, 'middle'], gal: [866, 614, 0, -34, 'middle'], brg: [1085, 614, 0, -34, 'middle'],
    wpump: [420, 846, 0, 66, 'middle'], block: [630, 846, 0, 60, 'middle'], head: [838, 846, 0, 60, 'middle'], thst: [1108, 846, 0, 60, 'middle'],
    seacock: [275, 972, 0, 60, 'middle'], strain: [500, 972, 0, 60, 'middle'], rwp: [770, 972, 0, 66, 'middle'],
    piston: [1130, 262, 0, 60, 'middle'], fly: [1420, 262, 0, 60, 'middle'], gbox: [1548, 262, 0, -34, 'middle'], prop: [1642, 262, 0, 60, 'middle'],
    gears: [1386, 430, 0, 60, 'middle'], cam: [1504, 430, 0, -34, 'middle'], valve: [1626, 430, 0, 60, 'middle'],
    belt: [1312, 600, 0, 60, 'middle'], alt: [1412, 600, 0, -34, 'middle'], bat: [1534, 600, 0, 60, 'middle'], start: [1646, 600, 0, -34, 'middle']
  },
  names: { air: [36, 112], fuel: [36, 446], oil: [36, 630], cool: [36, 826], sea: [36, 988], power: [1192, 168] },
  curls: ['lift', 'ipump', 'opump', 'wpump', 'rwp']
};

// How to put each one right. Hidden until asked for, then shown one step at a time.
// h: what to do or watch. w: why. at: the stop it happens at. set: what changes in the simulation. fx: [animation, to, seconds, delay].
// inset: which see-inside view to open. go: the engine is started in this step. cured: the fault is gone after this step.
const FIXES = {
  shut: {
    steps: [
      { h: 'Shut the engine down.', w: 'The pump is running dry, and so is the exhaust. The rubber hose after the mixing elbow counts on that water to keep it cool.', at: 'rwp', set: { eng: 0 }, view: 'engine' },
      { h: 'Check the impeller.', w: 'The seacock is already shut, so you can open the pump without letting the sea in. Look for torn, melted or missing blades, and fit your spare if you find any. A missing piece went somewhere, most likely up the hose to the heat exchanger. Hang a note on the key while the pump’s open.', at: 'rwp', set: { cool: .8 }, inset: 'imp', fx: [['torn', 0, .1, 2.6]] },
      { h: 'Open the seacock.', w: 'On most of them, the handle in line with the hose is open, and across it is shut.', at: 'seacock', fx: [['handle', 0, 1.3, .9]], set: { sea: 1 }, cured: 1 },
      { h: 'Start it, and look over the side.', w: 'The pump pulls water up through the strainer, pushes it through the heat exchanger, and out it comes with the exhaust. If you don’t see any within about half a minute, shut down again.', at: 'elbow', line: 'sea', go: 1, set: { eng: 1, hx: .12 }, inset: 'imp' },
      { h: 'The heat starts to leave.', w: 'Coolant goes into the heat exchanger hot, hands its heat to the cold seawater, and comes back cooler.', at: 'hx', set: { hx: .55 } },
      { h: 'The thermostat takes over.', w: 'As the coolant cools, the wax in the thermostat shrinks and the valve eases shut. If the engine warms up, it opens again. Push the throttle and watch it hold the needle still.', at: 'thst', set: { hx: 1 }, inset: 'thermo' }
    ], from: 3 },
  belt: {
    steps: [
      { h: 'Shut the engine down.', w: 'The coolant is standing still, so the metal around the cylinders gets hotter every second.', at: 'belt', set: { eng: 0 }, view: 'engine' },
      { h: 'Let it cool, and make sure nobody can start it.', w: 'Take the key out and switch off the start battery. Your fingers are about to be between the pulleys.', at: 'bat', set: { cool: .22 } },
      { h: 'Loosen the alternator and slip on the new belt.', w: 'The alternator swings on its mount. Push it in toward the engine, and the belt goes over all three pulleys.', at: 'belt', fx: [['alt', 1, .8, .5], ['belt', 1, 1.6, 1.5]] },
      { h: 'Swing the alternator out until the belt is tight.', w: 'Press the longest stretch with your thumb. It should give about half an inch (10 mm). Too loose and it slips. Too tight and it wears out the bearings in the pump and alternator.', at: 'alt', fx: [['alt', 0, 1.2, .6]], set: { belt: 1 }, cured: 1 },
      { h: 'Start it. The charge light goes out.', w: 'One belt, so both parts come back together: the alternator charges, and the coolant pump turns.', at: 'belt', go: 1, set: { eng: 1, warm: .1 } },
      { h: 'The coolant goes the short way round.', w: 'The engine’s cold, so the thermostat is still shut. Coolant only circles inside the engine, and that’s how it warms up fast.', at: 'block', line: 'cool', set: { warm: 1.5, hold: .37 }, inset: 'thermo' },
      { h: 'The thermostat opens and holds it there.', w: 'Warm enough now, so the valve opens just far enough to let the extra heat out to the heat exchanger. Push the throttle and watch it adjust.', at: 'thst', line: 'cool', set: { hold: 0, warm: 1.1, floor: .46 }, inset: 'thermo' }
    ], from: 4, after: 'New belts stretch, so check it again after a few hours of running.' },
  clog: {
    steps: [
      { h: 'Shut the fuel valve at the tank.', w: 'Otherwise fuel can keep siphoning out while the filter is open.', at: 'tank', set: { eng: 0 } },
      { h: 'Drain the bowl and change the filter.', w: 'Look at what comes out. Water, black specks or slime tell you what’s in your tank.', at: 'pf', raw: 1, fx: [['pf', 1, 1.1, .6], ['dirt', 0, .1, 1.8], ['pf', 0, 1.1, 2.1]] },
      { h: 'Fill it with clean diesel and open the valve.', w: 'The less air you leave in there, the less you have to chase out. Have the new element in place first, so nothing gets past it unfiltered.', at: 'pf', raw: 1, set: { supply: 1 }, cured: 1 },
      { h: 'Bleed out the air.', w: 'Opening the filter let some in. Loosen the bleed screw on the fine filter, work the little lever on the lift pump, and close the screw when the fuel runs with no bubbles.', at: 'ff', fx: [['bubbles', 1, .2, 0], ['bleed', 1, .2, .2], ['bubbles', 0, 5, 1.2]] },
      { h: 'Start it. Fuel reaches the injectors.', w: 'It’s solid fuel all the way now, so every push from the injection pump gets through. One cylinder fires, then the next.', at: 'inj', line: 'fuel', go: 1, set: { eng: 1, air: 0, lim: .5 }, fx: [['bleed', 0, .1, 0]] },
      { h: 'The governor catches the speed.', w: 'The engine jumps past the speed you asked for. The weights swing out and pull the fuel back. It slows, they drop in, and the fuel comes up again, until the two agree. Push the throttle and watch it hunt.', at: 'ipump', set: { lim: 1 }, inset: 'gov' }
    ], from: 4, after: 'If it fades again soon, dirt is still coming. That means cleaning the tank, not just another filter.' },
  air: {
    steps: [
      { h: 'Check every joint between the tank and the lift pump.', w: 'The pump is sucking on this side, so a leak lets air in and no fuel drips out. Look for a loose clamp, a cracked hose, or a filter seal that isn’t sitting flat.', at: 'pf', set: { eng: 0 } },
      { h: 'Tighten the joint, or replace the hose or seal.', w: 'Do this before you bleed. If the leak is still there, the air comes straight back.', at: 'pf', fx: [['joint', 1, 1.2, .8]], set: { leak: 0 }, cured: 1 },
      { h: 'Bleed the fine filter.', w: 'Loosen the screw on top about half a turn, work the lever on the lift pump, and close it when the bubbles stop.', at: 'ff', fx: [['bleed', 1, .2, 0], ['bubbles', .25, 4.5, 1]] },
      { h: 'Then the injection pump, then the injectors.', w: 'Work in the order the fuel flows, so you push the air ahead of you and out. Keep your hands and eyes clear at the injectors. That fuel comes out under pressure.', at: 'ipump', fx: [['bubbles', 0, 2.5, .6]], set: { air: 0 } },
      { h: 'Start it.', w: 'With no bubble to squash, the pump’s push goes straight through, and the injectors pop open.', at: 'inj', line: 'fuel', go: 1, set: { eng: 1, lim: .5 }, fx: [['bleed', 0, .1, 0]] },
      { h: 'The governor catches the speed.', w: 'The engine jumps past the speed you asked for. The weights swing out and pull the fuel back. It slows, they drop in, and the fuel comes up again, until the two agree. Push the throttle and watch it hunt.', at: 'ipump', set: { lim: 1 }, inset: 'gov' }
    ], from: 4 },
  oil: {
    steps: [
      { h: 'Shut it down right away.', w: 'The film of oil is all that keeps the metal apart, and it’s gone in seconds. The only reason to wait is if stopping would put the boat in danger.', at: 'brg', set: { eng: 0 }, inset: 'film' },
      { h: 'Give it a few minutes, then read the dipstick.', w: 'The oil needs time to run back down to the sump. If it’s low, that’s your answer. If it’s full, the trouble is the pump, its pickup or the bearings, so leave the engine off and get help.', at: 'dip' },
      { h: 'Find out where the oil went.', w: 'Look under the engine, around the filter, and along any oil hoses. No leak, and blue smoke lately? It’s been burning it.', at: 'of' },
      { h: 'Fix the leak, then fill to the mark.', w: 'Use the grade in your manual and stop at the top mark. Too much oil gets whipped into foam, and foam can’t hold metal apart.', at: 'sump', fx: [['pool', 1, 2.6, .8]], set: { oil: 1 }, cured: 1 },
      { h: 'Start it and watch the pressure.', w: 'The pump fills the filter, then the main gallery, then every bearing. The alarm should go quiet within a few seconds. If it doesn’t, shut it down.', at: 'gal', line: 'oil', go: 1, set: { eng: 1 } },
      { h: 'The shaft floats again.', w: 'The spinning crankshaft drags oil into the narrow side of the gap, and that lifts it off the metal. The pump only has to keep the gap full. The spin does the lifting.', at: 'brg', inset: 'film' }
    ], from: 4, after: 'If the pressure stays low once it’s warm, or you hear knocking, the bearings got hurt. Don’t run it until someone has looked at them.' },
  stat: {
    steps: [
      { h: 'Shut it down and let it cool all the way.', w: 'The coolant is hot and under pressure. Open it now and it flashes into steam.', at: 'thst', set: { eng: 0, cool: .16 }, view: 'engine' },
      { h: 'Take the thermostat out.', w: 'Drain a little coolant, undo the housing, and lift it out.', at: 'thst', fx: [['th', 1, 1.6, .7]] },
      { h: 'Test it in a pan of hot water.', w: 'A good one opens as the water heats up, close to the temperature stamped on it. If the wax is hot and the valve is still shut, it’s finished.', at: 'thst', inset: 'thermo', set: { pan: 1 } },
      { h: 'Fit a new one with a new gasket, and top up the coolant.', w: 'Don’t just leave it out. Without one, coolant can miss the hottest spots, and the engine may still overheat.', at: 'thst', fx: [['th', 0, 1.6, .7]], set: { stat: 1, pan: 0 }, cured: 1 },
      { h: 'Start it. The new valve is shut too, for now.', w: 'Coolant takes the shortcut back to the pump and circles inside the engine, so it warms up fast. This is what a cold start should look like.', at: 'thst', line: 'cool', go: 1, set: { eng: 1, warm: 1.5, hold: .37 }, inset: 'thermo' },
      { h: 'It opens.', w: 'The wax melts, swells, and pushes the valve open. The green line runs all the way out to the heat exchanger.', at: 'thst', line: 'cool', set: { hold: 0, warm: 1.2, floor: .46 }, inset: 'thermo' },
      { h: 'It holds itself there.', w: 'Too hot, and it opens more. Too cool, and it closes a little. Push the throttle and watch it adjust while the needle stays put.', at: 'hx', line: 'cool', set: { warm: 1 }, inset: 'thermo' }
    ], from: 4 },
  choke: {
    steps: [
      { h: 'Shut down, let it cool, and close the seacock.', w: 'You’re about to open the pipe that seawater runs through.', at: 'seacock', set: { eng: 0, cool: .3 }, fx: [['handle', 1, 1.2, 1]] },
      { h: 'Take the elbow off and look inside.', w: 'You’ll find hard black carbon closing up the exhaust passage.', at: 'elbow', raw: 1, fx: [['el', 1, 1.6, .6]] },
      { h: 'Clean it out, or fit a new one.', w: 'If the metal has rusted thin, replace it. A hole here lets exhaust into the boat. Use a new gasket either way.', at: 'elbow', raw: 1, fx: [['soot', 0, 1.2, .5], ['el', 0, 1.5, 2]], set: { breathe: 1 }, cured: 1 },
      { h: 'Open the seacock again.', w: 'Easy to forget, and then you’ve traded one problem for another.', at: 'seacock', fx: [['handle', 0, 1.2, .8]] },
      { h: 'Start it. The engine can breathe.', w: 'Burnt gas gets out, so a full gulp of fresh air gets in. Now there’s enough air for all of the fuel, and the smoke clears.', at: 'exman', line: 'air', go: 1, set: { eng: 1, puff: 3, lim: .6 } },
      { h: 'The governor eases off.', w: 'It had been pouring in fuel to reach a speed the engine couldn’t make. Now the engine gets there, the weights swing out, and the extra fuel is pulled back.', at: 'ipump', set: { lim: 1 }, inset: 'gov' }
    ], from: 4, after: 'Carbon builds up faster in an engine that mostly idles or runs gently, so give yours a regular run at working speed.' }
};
