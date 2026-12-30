import { makeFilm } from '../film';
import basics from './basics';
import structures from './structures';
import graphs from './graphs';
import trees from './trees';
import memory from './memory';
import recursion from './recursion';

/** Uma cena por pergunta, pelo id da pergunta. */
export const SCENES = {
  ...basics, ...structures, ...graphs, ...memory, ...trees, ...recursion,
};

export const filmOf = (id) => makeFilm(SCENES[id]);
