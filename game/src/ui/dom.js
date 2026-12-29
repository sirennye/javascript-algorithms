import { STATUS_NAMES } from '../engine/study';

/** Cria um elemento: h('button', { class: 'x', onclick }, 'texto', outroElemento). */
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  Object.entries(props).forEach(([key, value]) => {
    if (value === undefined || value === null || value === false) return;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else element.setAttribute(key, value === true ? '' : value);
  });
  element.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return element;
}

/** Repete a animação de um elemento quando chega outra mensagem do mesmo tipo. */
export function replay(element) {
  element.getAnimations().forEach((animation) => {
    animation.currentTime = 0;
    animation.play();
  });
}

/** Etiqueta com o estado de um nível: por ver, visto, praticado ou dominado. */
export const badge = (status) => h('span', { class: `badge ${status}` }, STATUS_NAMES[status]);
