// Kingshearth, the town in the middle of every world: the one thing that is the same in all of them. Only where things are, no drawing.

export const TOWN_FLAT = 42;
/** The streets inside the walls, from the well to each gate, in the order of the gates. */
export const STREETS = [[[9, 0], [22, 0], [37, 0]], [[5, 5], [7, 15.5], [14, 21.5], [23.3, 28.8]], [[0, 5], [-4, 22], [-6.4, 36.4]], [[-8, 5], [-31.7, 19]], [[-9, -3], [-22, -8], [-35, -12]], [[-5, -6], [-11, -17], [-12.7, -34.8]], [[7, -6], [14, -19], [20.2, -31]]];
/** Angles of its gates, in degrees from east over south. */
export const GATES = [0, 51, 100, 149, 199, 250, 303];
export const COTTAGES = [-31, 17, 34, 68, 83, 124, 174, 225];
export const STALLS = [[-8.5, -8, 0.8, 0], [-12.5, 9, 2.19, 4], [13, 16.5, -2.47, 5], [8.5, -9.5, -0.7, 1], [15.5, 7, -2.1, 2], [-16.5, 3.5, 1.7, 3]];
export const BARRELS = [[13.2, 9.8, 1], [14, 10.8, 0.8], [-17.8, 6.2, 0.9], [-11.5, -10.4, 0.9], [20.6, -9.6, 1], [21.5, -8.9, 0.75], [-29.5, -2, 0.9]];
export const LANTERNS = [[-6, 6], [6, 6], [-6, -4.5], [4.5, -9], [-19, 8], [19.5, 2], [-4.4, 21], [4.4, 21], [-20, -14], [16, -19]];
export const TREES = [[-17.5, -20, 0.7], [12.5, -17, 0.72], [-27, 9.5, 0.75], [28.5, 13.5, 0.72], [-13, 28.5, 0.7], [30, -8, 0.7]];
export const KEEPERS = ['tailor', 'trader', 'hatter'];
/** Who lives there. The first five have work to do. */
export const PEOPLE = [
  { x: 12.7, z: 14.3, yaw: 2.4, kin: 'kobold', stays: true, role: 'tailor' }, { x: -10.3, z: 8.9, yaw: -2.2, kin: 'gnome', stays: true, role: 'trader' }, { x: -9.8, z: -5.6, yaw: Math.atan2(-9.8, -5.6), kin: 'goblin', stays: true, role: 'hatter' },
  { x: 0, z: -27.6, y: 0.56, yaw: Math.PI, kin: 'gnome', stays: true, role: 'steward' }, { x: 3.4, z: 4.6, yaw: 0.6, kin: 'owl', stays: true, role: 'crier' },
  { x: 6.2, z: -3.4, kin: 'goblin', roam: 1.5 }, { x: -18.5, z: 5.5, kin: 'owl', roam: 2 }, { x: 10.6, z: -7, kin: 'gnome', roam: 1.5 }, { x: -4, z: 17, kin: 'goblin', roam: 3 }, { x: -0.3, z: 31.4, yaw: Math.PI, kin: 'human', stays: true }, { x: -10.5, z: 29.6, yaw: Math.PI, kin: 'orc', stays: true },
  { x: 24, z: -6.4, roam: 4 }, { x: -23, z: -4, kin: 'gremlin', roam: 5 }, { x: 20.5, z: 10, kin: 'owl', roam: 2 }, { x: -15.5, z: -11.5, roam: 3 }, { x: 4, z: 19, kin: 'kobold', roam: 3 }, { x: -2.7, z: -23.6, yaw: Math.PI, kin: 'owl', stays: true },
];
