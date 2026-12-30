import { h } from './dom';
import { logo } from './logo';

const ICONS = {
  treino: '<path d="M3 7h3.500c5 0 6 10 11 10H21M3 17h3.500c1.700 0 2.900-1.100 3.900-2.600M13.500 9.600C14.500 8.100 15.700 7 17.500 7H21M18.500 4.500 21 7l-2.500 2.500M18.500 14.500 21 17l-2.500 2.500"/>',
  exame: '<path d="M8 4.500H6.500A1.500 1.500 0 0 0 5 6v13a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19V6a1.500 1.500 0 0 0-1.500-1.500H16M9 3h6v3.500H9zM8.500 13.500l2.500 2.500 4.500-5"/>',
  erros: '<path d="M20 12a8 8 0 1 1-2.700-6M20 3v4.500h-4.500M9.500 9.500l5 5M14.500 9.500l-5 5"/>',
};

function tool(href, icon, name, count) {
  const art = h('i', { 'aria-hidden': 'true' });
  art.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[icon]}</svg>`;
  if (count) art.append(h('em', {}, String(count)));
  return h('li', {}, h('a', { href, 'aria-label': count ? `${name}: ${count} por corrigir` : null }, art, name));
}

/** Barra com o que já está dominado e o que já foi praticado. */
function energy(lights) {
  const amount = (state) => lights.filter((item) => item === state).length;
  const parts = ['dominado', 'praticado'];
  const lit = parts.reduce((sum, state) => sum + amount(state), 0);
  return h('div', { class: 'energy' }, [
    h('p', {}, h('b', {}, 'Energia'), h('span', {}, `${lit} de ${lights.length}`)),
    h('div', { class: 'tube', 'aria-hidden': 'true' }, parts.map((state) => h('i', { class: state, style: `width: ${(amount(state) / lights.length) * 100}%` }))),
  ]);
}

/**
 * Parte esquerda da página inicial: um só botão grande e, depois do primeiro nível praticado,
 * a revisão, os atalhos e a energia. `aim(true)` aponta no mapa para o tema do botão.
 */
export function homePanel({
  next, played, lights, due, mistakes, aim,
}) {
  let go = h('a', { class: 'main go', href: '#treino' }, h('b', {}, 'Treino misturado'), h('span', {}, 'Dominaste todos os níveis'));
  if (next) {
    go = h('a', {
      class: 'main go',
      href: `#nivel-${next.id}`,
      onpointerenter: () => aim(true),
      onpointerleave: () => aim(false),
      onfocus: () => aim(true),
      onblur: () => aim(false),
    }, h('b', {}, next.started ? 'Continuar' : 'Começar'), h('span', {}, `${next.title} · ${next.theme}`));
  }
  return h('div', { class: 'intro' }, [
    logo(),
    h('p', { class: 'story' }, 'Um ponteiro ficou nulo. Volta a ligar as estruturas.'),
    go,
    due ? h('a', { class: 'due', href: '#revisao' }, `${due} para rever hoje`) : null,
    played ? h('ul', { class: 'tools' }, [
      tool('#treino', 'treino', 'Treino'),
      tool('#exame-geral', 'exame', 'Exame'),
      tool('#erros', 'erros', 'Erros', mistakes),
    ]) : null,
    played ? energy(lights) : null,
  ]);
}
