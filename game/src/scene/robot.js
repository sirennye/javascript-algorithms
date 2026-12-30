import {
  CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry,
  MathUtils, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry,
  Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * A personagem: uma pequena IA em corpo de robô. O corpo é feito de estruturas de dados:
 * tranças em lista ligada, saia em array, árvore binária ao peito e antena a apontar.
 */
export const LOOKS = {
  rosa: {
    hair: '#ff8fbd', trim: '#8df0d2', eyes: '#a9fff0', blush: '#ff7fae', light: '#7dffe0',
  },
  menta: {
    hair: '#6fdfbd', trim: '#ff9ec7', eyes: '#c4fff0', blush: '#ff8fb5', light: '#ffa9cf',
  },
  lilas: {
    hair: '#ab93ff', trim: '#ffd977', eyes: '#c6ecff', blush: '#ff9ad2', light: '#ffe08a',
  },
};

/** Pose por estado. Ângulos dos braços: `out` abre para o lado, `front` leva para a frente. */
export const MOODS = {
  calma: {
    face: 'aberta', right: [0.35, 0], left: [0.35, 0], tilt: 0.05,
  },
  levar: {
    face: 'aberta', right: [0.12, -1.35], left: [0.12, -1.35], nod: 0.08,
  },
  ola: {
    face: 'aberta', right: [1.95, -0.35], left: [0.4, 0], tilt: 0.1, wave: true,
  },
  pensar: {
    face: 'pensar', right: [-0.3, -1.75], left: [0.55, 0], tilt: -0.14, nod: -0.1, scan: true,
  },
  feliz: {
    face: 'feliz', right: [1.95, -0.35], left: [1.95, -0.35], hop: 0.32, beat: 7,
  },
  ups: {
    face: 'ups', right: [0.75, -0.5], left: [0.75, -0.5], tilt: 0.2, nod: 0.12, shake: true,
  },
  dominou: {
    face: 'estrela', right: [2, -0.35], left: [1.1, -0.3], hop: 0.42, beat: 5, spin: true,
  },
  pausa: {
    face: 'dormir', right: [0.18, 0], left: [0.18, 0], tilt: 0.16, nod: 0.24, slow: true,
  },
};

const WIDE = 768;
const TALL = 512;
const smooth = (value, from, to) => MathUtils.smoothstep(value, from, to);

function star(pen, x, y, size) {
  pen.beginPath();
  for (let tip = 0; tip < 10; tip += 1) {
    const reach = tip % 2 ? size * 0.5 : size;
    const angle = -Math.PI / 2 + (tip * Math.PI) / 5;
    pen.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  pen.closePath();
  pen.lineWidth = size * 0.3;
  pen.stroke();
  pen.fill();
}

function openEye(pen, x, y, side, { look, lid = 1, size = 1 }) {
  const [wide, tall] = [62 * size, 88 * size * lid];
  pen.beginPath();
  pen.ellipse(x, y, wide, Math.max(tall, 6), 0, 0, Math.PI * 2);
  pen.fill();
  if (lid > 0.5) {
    const [px, py] = [x + look.x * 16, y - look.y * 18];
    pen.save();
    pen.clip();
    pen.fillStyle = '#17233f';
    pen.beginPath();
    pen.ellipse(px, py + 6, wide * 0.74, tall * 0.78, 0, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.ellipse(px - 17 * size, py - 28 * size, 20 * size, 25 * size, 0, 0, Math.PI * 2);
    pen.ellipse(px + 20 * size, py + 30 * size, 10 * size, 12 * size, 0, 0, Math.PI * 2);
    pen.fill();
    pen.restore();
  }
  // Pestanas, do lado de fora.
  pen.lineWidth = 11;
  [[0.5, -0.8, 26], [0.86, -0.48, 30]].forEach(([dx, dy, reach]) => {
    const [ax, ay] = [x + side * wide * dx, y + Math.max(tall, 6) * dy];
    pen.beginPath();
    pen.moveTo(ax, ay);
    pen.quadraticCurveTo(ax + side * reach * 0.8, ay - 2, ax + side * reach, ay - reach * 0.7);
    pen.stroke();
  });
}

const arc = (pen, x, y, radius, from, to) => {
  pen.beginPath();
  pen.arc(x, y, radius, from, to);
  pen.stroke();
};

function paintFace(pen, { face, look, lid }, colors) {
  pen.clearRect(0, 0, WIDE, TALL);
  pen.fillStyle = '#121a33';
  pen.beginPath();
  pen.roundRect(10, 10, WIDE - 20, TALL - 20, 190);
  pen.fill();
  const [left, right, eye] = [WIDE * 0.29, WIDE * 0.71, TALL * 0.5];
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  // Bochechas
  pen.fillStyle = colors.blush;
  pen.globalAlpha = 0.85;
  [WIDE * 0.17, WIDE * 0.83].forEach((x) => {
    pen.beginPath();
    pen.ellipse(x, TALL * 0.74, 46, 24, 0, 0, Math.PI * 2);
    pen.fill();
  });
  pen.globalAlpha = 1;
  pen.fillStyle = colors.eyes;
  pen.strokeStyle = colors.eyes;
  const mouth = TALL * 0.75;
  const middle = WIDE / 2;
  pen.lineWidth = 16;
  if (face === 'feliz') {
    [left, right].forEach((x) => arc(pen, x, eye + 28, 56, Math.PI * 1.08, Math.PI * 1.92));
  } else if (face === 'dormir') {
    [left, right].forEach((x) => arc(pen, x, eye - 14, 52, Math.PI * 0.12, Math.PI * 0.88));
  } else if (face === 'ups') {
    [[left, 1], [right, -1]].forEach(([x, side]) => {
      pen.beginPath();
      pen.moveTo(x - side * 42, eye - 40);
      pen.lineTo(x + side * 34, eye);
      pen.lineTo(x - side * 42, eye + 40);
      pen.stroke();
    });
  } else if (face === 'estrela') {
    pen.fillStyle = '#ffe27a';
    pen.strokeStyle = '#ffe27a';
    [left, right].forEach((x) => star(pen, x, eye, 66));
    pen.fillStyle = colors.eyes;
    pen.strokeStyle = colors.eyes;
  } else {
    [[left, -1], [right, 1]].forEach(([x, side]) => {
      pen.fillStyle = colors.eyes;
      openEye(pen, x, eye, side, { look, lid });
    });
  }
  pen.lineWidth = 11;
  if (face === 'feliz' || face === 'estrela') {
    pen.fillStyle = '#ff6f9f';
    pen.beginPath();
    pen.moveTo(middle - 46, mouth - 14);
    pen.quadraticCurveTo(middle, mouth - 2, middle + 46, mouth - 14);
    pen.quadraticCurveTo(middle + 34, mouth + 52, middle, mouth + 52);
    pen.quadraticCurveTo(middle - 34, mouth + 52, middle - 46, mouth - 14);
    pen.fill();
    pen.stroke();
  } else if (face === 'pensar') {
    arc(pen, middle + 12, mouth + 12, 13, 0, Math.PI * 2);
  } else if (face === 'ups') {
    pen.beginPath();
    pen.moveTo(middle - 48, mouth + 18);
    [-16, 16, 48].forEach((x, at) => {
      pen.quadraticCurveTo(middle + x - 16, mouth + (at % 2 ? 40 : -10), middle + x, mouth + 18);
    });
    pen.stroke();
  } else if (face === 'dormir') {
    arc(pen, middle, mouth + 8, 12, 0, Math.PI * 2);
  } else {
    [-19, 19].forEach((x) => arc(pen, middle + x, mouth, 19, 0.05 * Math.PI, 0.95 * Math.PI));
  }
}

/** Cabelo liso: uma casca que desce mais ou menos conforme o ângulo, com franja à frente. */
function hairGeometry() {
  const [around, down] = [128, 36];
  const geometry = new SphereGeometry(1, around, down);
  const place = geometry.attributes.position;
  for (let row = 0; row <= down; row += 1) {
    for (let column = 0; column <= around; column += 1) {
      const phi = (column / around) * Math.PI * 2;
      const signed = Math.atan2(-Math.cos(phi), Math.sin(phi));
      const turn = Math.abs(signed);
      const fringe = 0.86 + 0.1 * Math.abs(Math.sin(signed * 3.2 + 0.5)) + 0.1 * signed;
      const lock = 1.98 + 0.08 * Math.cos(turn * 7);
      const reach = MathUtils.lerp(fringe, lock, smooth(turn, 0.72, 1.12));
      const v = row / down;
      const theta = v * reach;
      const radius = 1.09 - 0.1 * smooth(v, 0.88, 1);
      place.setXYZ(
        row * (around + 1) + column,
        -Math.cos(phi) * Math.sin(theta) * radius,
        Math.cos(theta) * radius,
        Math.sin(phi) * Math.sin(theta) * radius,
      );
    }
  }
  geometry.computeVertexNormals();
  const { normal } = geometry.attributes;
  const [one, two] = [new Vector3(), new Vector3()];
  for (let row = 0; row <= down; row += 1) {
    const [first, last] = [row * (around + 1), row * (around + 1) + around];
    one.fromBufferAttribute(normal, first).add(two.fromBufferAttribute(normal, last)).normalize();
    [first, last].forEach((at) => normal.setXYZ(at, one.x, one.y, one.z));
  }
  return geometry;
}

function heartGeometry() {
  const shape = new Shape();
  shape.moveTo(0, -0.9);
  shape.bezierCurveTo(-1.5, 0.1, -0.9, 1.1, 0, 0.45);
  shape.bezierCurveTo(0.9, 1.1, 1.5, 0.1, 0, -0.9);
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.3, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 5, curveSegments: 20,
  });
  geometry.center();
  geometry.scale(0.13, 0.13, 0.13);
  return geometry;
}

export class Robot {
  constructor(look = 'rosa') {
    const glossy = (color) => new MeshPhysicalMaterial({
      color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18,
    });
    this.paint = {
      shell: glossy('#fff6fa'),
      hair: glossy('#fff'),
      trim: glossy('#fff'),
      metal: new MeshStandardMaterial({ color: '#dfe3f2', metalness: 0.9, roughness: 0.25 }),
      light: new MeshStandardMaterial({ color: '#fff', emissiveIntensity: 1.1, roughness: 0.4 }),
    };
    this.paint.hair.side = DoubleSide;
    this.group = new Group();
    this.body = new Group();
    this.group.add(this.body);
    this.look = new Vector2();
    this.pose = {
      right: [0, 0], left: [0, 0], tilt: 0, nod: 0,
    };
    this.clock = 0;
    this.since = 0;
    this.buildFace();
    this.buildBody();
    this.buildHead();
    this.wear(look);
    this.feel('ola');
    this.update(0);
  }

  part(parent, geometry, paint, place = [0, 0, 0], scale = [1, 1, 1]) {
    const mesh = new Mesh(geometry, this.paint[paint] ?? paint);
    mesh.position.set(...place);
    mesh.scale.set(...scale);
    mesh.castShadow = paint !== 'light';
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  buildFace() {
    const canvas = document.createElement('canvas');
    canvas.width = WIDE;
    canvas.height = TALL;
    this.pen = canvas.getContext('2d');
    this.screen = new CanvasTexture(canvas);
    this.screen.colorSpace = SRGBColorSpace;
    this.screen.anisotropy = 8;
    this.paint.face = new MeshPhysicalMaterial({
      map: this.screen,
      emissiveMap: this.screen,
      emissive: '#fff',
      emissiveIntensity: 0.75,
      transparent: true,
      roughness: 0.5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.35,
      envMapIntensity: 0.5,
    });
  }

  buildBody() {
    const { body } = this;
    const profile = [
      [0, 1.36], [0.2, 1.34], [0.3, 1.24], [0.34, 1.08], [0.34, 0.94],
      [0.42, 0.8], [0.56, 0.62], [0.6, 0.55], [0.5, 0.5], [0, 0.5],
    ];
    this.part(body, new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)).reverse(), 48), 'shell');
    this.part(body, new TorusGeometry(0.36, 0.045, 12, 48), 'hair', [0, 0.93, 0]).rotation.x = Math.PI / 2;
    // Saia: um array de dez casas à volta da cintura. Cada casa acende por sua vez.
    this.cells = Array.from({ length: 10 }, (_, index) => {
      const holder = new Group();
      holder.rotation.y = (index / 10) * Math.PI * 2;
      body.add(holder);
      const plate = new RoundedBoxGeometry(0.33, 0.42, 0.09, 4, 0.045);
      const cell = this.part(holder, plate, this.paint.trim.clone(), [0, 0.7, 0.53]);
      cell.rotation.x = -0.5;
      return cell;
    });
    // Árvore binária ao peito.
    const nodes = [[0, 1.19, 0.335], [-0.11, 1.03, 0.355], [0.11, 1.03, 0.355]];
    nodes.forEach((place) => this.part(body, new SphereGeometry(0.046, 20, 16), 'light', place));
    [-1, 1].forEach((side) => {
      const link = this.part(body, new CylinderGeometry(0.014, 0.014, 0.19, 8), 'light', [side * 0.055, 1.11, 0.345]);
      link.rotation.z = side * 0.6;
    });
    [-1, 1].forEach((side) => {
      this.part(body, new CapsuleGeometry(0.1, 0.24, 6, 20), 'shell', [side * 0.2, 0.36, 0]);
      this.part(body, new SphereGeometry(0.2, 28, 20), 'hair', [side * 0.21, 0.13, 0.05], [0.95, 0.68, 1.3]);
    });
    this.arms = [-1, 1].map((side) => {
      const arm = new Group();
      arm.position.set(side * 0.33, 1.16, 0.06);
      arm.scale.setScalar(1.3);
      body.add(arm);
      this.part(arm, new CapsuleGeometry(0.082, 0.3, 6, 20), 'shell', [0, -0.2, 0]);
      this.part(arm, new TorusGeometry(0.085, 0.032, 10, 28), 'hair', [0, -0.36, 0]).rotation.x = Math.PI / 2;
      this.part(arm, new SphereGeometry(0.125, 24, 18), 'shell', [0, -0.46, 0]);
      return { arm, side };
    });
  }

  buildHead() {
    this.head = new Group();
    this.head.position.y = 1.3;
    this.body.add(this.head);
    const skull = new Group();
    skull.position.y = 0.9;
    skull.scale.set(1.12, 0.94, 1);
    this.head.add(skull);
    this.part(skull, new SphereGeometry(1, 64, 48), 'shell');
    const half = 0.98;
    const face = this.part(skull, new SphereGeometry(1.012, 48, 32, Math.PI / 2 - half, half * 2, 0.98, 1.2), 'face');
    face.castShadow = false;
    this.part(skull, hairGeometry(), 'hair');
    // Tranças: listas ligadas. Cada nó pende do anterior.
    this.tails = [-1, 1].map((side) => {
      const root = new Group();
      root.position.set(side * 1.17, 1.12, -0.12);
      this.head.add(root);
      const socket = this.part(root, new CylinderGeometry(0.24, 0.24, 0.14, 36), 'trim');
      socket.rotation.z = Math.PI / 2;
      let parent = root;
      const joints = [0.27, 0.24, 0.2, 0.15].map((radius, index, all) => {
        const joint = new Group();
        joint.position.set(index ? 0 : side * 0.1, index ? -all[index - 1] - 0.04 : 0, 0);
        parent.add(joint);
        this.part(joint, new CylinderGeometry(0.035, 0.035, 0.14, 12), 'metal', [0, -0.03, 0]);
        const node = new Group();
        node.position.y = -radius - 0.05;
        joint.add(node);
        this.part(node, new SphereGeometry(radius, 32, 24), 'hair');
        this.part(node, new TorusGeometry(radius * 0.99, 0.022, 10, 40), 'light').rotation.x = Math.PI / 2;
        parent = node;
        return joint;
      });
      return { side, joints };
    });
    // Laço
    const bow = new Group();
    bow.position.set(0.52, 1.78, 0.42);
    bow.rotation.set(0.35, 0.2, -0.42);
    this.head.add(bow);
    [-1, 1].forEach((side) => {
      const wing = this.part(bow, new SphereGeometry(0.2, 28, 20), 'trim', [side * 0.2, 0, 0], [1.05, 0.82, 0.5]);
      wing.rotation.z = side * 0.3;
    });
    this.part(bow, new SphereGeometry(0.1, 24, 18), 'light', [0, 0, 0.06]);
    // Antena
    this.antenna = new Group();
    this.antenna.position.set(-0.12, 1.88, 0);
    this.head.add(this.antenna);
    this.part(this.antenna, new CylinderGeometry(0.022, 0.03, 0.36, 12), 'metal', [0, 0.16, 0]);
    this.heart = this.part(this.antenna, heartGeometry(), 'light', [0, 0.46, 0]);
  }

  dispose() {
    this.screen.dispose();
  }

  wear(look) {
    this.colors = LOOKS[look];
    this.paint.hair.color.set(this.colors.hair);
    this.paint.trim.color.set(this.colors.trim);
    this.paint.light.color.set(this.colors.light);
    this.paint.light.emissive.set(this.colors.light);
    this.cells.forEach((cell) => {
      cell.material.color.set(this.colors.trim);
      cell.material.emissive.set(new Color(this.colors.light));
    });
    this.drawn = '';
  }

  feel(mood) {
    this.mood = mood;
    this.since = 0;
  }

  /** Avança `seconds`. Com `still`, põe logo a pose final, sem movimento. */
  update(seconds, still = false) {
    this.clock += seconds;
    this.since += seconds;
    const pose = MOODS[this.mood];
    const time = still ? 0 : this.clock;
    const near = still ? 1 : 1 - Math.exp(-seconds * 9);
    ['right', 'left'].forEach((arm) => {
      this.pose[arm] = this.pose[arm].map((value, axis) => MathUtils.lerp(value, pose[arm][axis], near));
    });
    this.pose.tilt = MathUtils.lerp(this.pose.tilt, pose.tilt ?? 0, near);
    this.pose.nod = MathUtils.lerp(this.pose.nod, pose.nod ?? 0, near);
    const pace = pose.slow ? 1.1 : 2.2;
    const breath = Math.sin(time * pace);
    const beat = pose.hop && !still ? Math.sin(this.since * pose.beat) : 0;
    const jump = Math.max(beat, 0) * (pose.hop ?? 0);
    const squash = beat < 0 ? -beat * 0.07 : 0;
    this.body.position.y = jump;
    this.body.scale.set(1 + squash * 0.7, 1 + breath * 0.008 - squash, 1 + squash * 0.7);
    this.body.rotation.y = pose.spin && !still ? smooth(this.since, 0, 1.25) * Math.PI * 2 : 0;
    this.arms.forEach(({ arm, side }) => {
      const [out, front] = this.pose[side > 0 ? 'right' : 'left'];
      const wave = pose.wave && side > 0 && !still ? Math.sin(time * 8) * 0.24 : breath * 0.03;
      arm.rotation.set(front, 0, side * (out + wave));
    });
    const shake = pose.shake && !still ? Math.sin(this.since * 18) * 0.12 * Math.exp(-this.since * 3) : 0;
    this.head.rotation.set(
      this.pose.nod - this.look.y * 0.12 + breath * 0.015,
      this.look.x * 0.28 + shake,
      this.pose.tilt + Math.sin(time * 0.9) * 0.025,
    );
    this.tails.forEach(({ side, joints }) => joints.forEach((joint, index) => {
      const sway = still ? 0 : Math.sin(time * pace - index * 0.7 + side) * 0.05;
      const lift = pose.hop && !still ? Math.sin(this.since * pose.beat - 0.8 - index * 0.5) * 0.14 : 0;
      joint.rotation.set(sway * 0.8, 0, side * ((index ? -0.06 : 0.42) + lift) + sway);
    }));
    this.antenna.rotation.z = 0.1 + (still ? 0 : Math.sin(time * 3) * 0.06);
    const pulse = 1 + (still ? 0 : Math.max(Math.sin(time * 4), 0) * 0.14);
    this.heart.scale.setScalar(pulse);
    this.cells.forEach((cell, index) => {
      const at = (time * 7) % 10;
      const gap = Math.min(Math.abs(index - at), 10 - Math.abs(index - at));
      cell.material.emissiveIntensity = pose.scan && !still ? Math.max(1 - gap, 0) * 1.4 : 0;
    });
    this.blink(time, pose, still);
  }

  blink(time, pose, still) {
    const phase = time % 3.8;
    const lid = still || phase > 0.16 ? 1 : Math.abs(phase - 0.08) / 0.08;
    const look = pose.face === 'pensar' ? { x: 0.8, y: 0.9 } : this.look;
    const key = [pose.face, lid.toFixed(1), look.x.toFixed(2), look.y.toFixed(2)].join();
    if (key === this.drawn) return;
    this.drawn = key;
    paintFace(this.pen, { face: pose.face, lid, look }, this.colors);
    this.screen.needsUpdate = true;
  }
}
