/** Estrelas guardadas neste navegador. O jogo funciona mesmo sem armazenamento. */
const KEY = 'proximo-passo:estrelas';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

const saved = load();

export const starsOf = (id) => saved[id] || 0;

export function saveStars(id, amount) {
  if (amount <= starsOf(id)) return;
  saved[id] = amount;
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Sem armazenamento, as estrelas duram só até fechar a página.
  }
}
