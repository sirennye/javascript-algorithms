import { Vector3 } from 'three';
import { Robot } from './robot';

const SIZE = 0.52;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const glide = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * A Bina dentro de um nível. Está sempre agarrada a um bloco: de pé em cima dele, ou
 * atrás dele, com as mãos no topo, quando o leva de um sítio para outro.
 */
export class Hero {
  constructor(board, look = 'rosa') {
    this.board = board;
    this.robot = new Robot(look);
    this.group = this.robot.group;
    this.group.scale.setScalar(SIZE);
    this.group.visible = false;
    this.from = new Vector3();
    this.goal = new Vector3();
    this.part = 1;
    this.arc = 0;
    this.turn = 0;
    board.act(this);
  }

  /** Cai em cima deste bloco, depois de os blocos pousarem. */
  enter(id, after) {
    this.id = id;
    this.find();
    this.group.position.copy(this.goal).setY(this.goal.y + 5);
    this.board.wait(calm.matches ? 1 : after).then(() => {
      this.group.visible = true;
      this.hop(id, { ms: 460, arc: 0 });
    });
  }

  find() {
    const { group, height } = this.board.blocks.get(this.id);
    const { x, y, z } = group.position;
    if (this.carrying) this.goal.set(x, y + height - 0.5, z - 0.62);
    else this.goal.set(x, y + height + 0.1, z);
  }

  /** Salta para outro bloco, ou muda de posição no mesmo. */
  hop(id, { ms = 340, arc = 0.55, carrying = false } = {}) {
    if (id === this.id && carrying === Boolean(this.carrying) && this.part === 1 && arc) return Promise.resolve();
    const mine = {};
    Object.assign(this, {
      id, carrying, arc, mine, part: 0,
    });
    this.from.copy(this.group.position);
    this.find();
    this.turn = Math.max(-0.7, Math.min(0.7, (this.goal.x - this.from.x) * 0.5));
    return this.board.tween(calm.matches ? 1 : ms, (t) => {
      if (this.mine === mine) this.part = t;
    });
  }

  /** Leva um bloco enquanto `journey` o move, e volta a subir para cima dele. */
  async carry(id, journey) {
    await this.hop(id, { ms: 240, arc: 0.25, carrying: true });
    this.feel('levar');
    await journey();
    this.feel('calma');
    this.hop(id, { ms: 260, arc: 0.3 });
  }

  /** Mostra uma expressão. Com `ms`, volta a ficar calma depois. */
  feel(mood, ms) {
    this.robot.feel(mood);
    const { robot } = this;
    if (ms) {
      const mark = robot.mood;
      const turn = (this.feeling || 0) + 1;
      this.feeling = turn;
      this.board.wait(ms).then(() => {
        if (this.feeling === turn && robot.mood === mark) this.feel('calma');
      });
    }
    this.board.draw();
  }

  /** Chamado pela cena em cada imagem. */
  update(seconds, still) {
    if (!this.board.blocks.has(this.id)) return;
    this.find();
    const { group, part } = this;
    group.position.lerpVectors(this.from, this.goal, glide(part));
    group.position.y += 4 * part * (1 - part) * this.arc;
    group.rotation.y = Math.sin(part * Math.PI) * this.turn;
    this.robot.update(seconds, still);
  }
}
