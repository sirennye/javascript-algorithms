/** Regras de "montar o código": que linhas podem vir a seguir às que já estão no sítio. */
export const ordersOf = ({ lines, also = [] }) => [lines, ...also.map((order) => order.map((index) => lines[index]))];

export const fits = (puzzle, placed, line) => ordersOf(puzzle).some((order) => (
  order[placed.length] === line && placed.every((text, index) => text === order[index])));
