/** Perguntas da fase "Explicar", no mesmo formato do banco de exame. */
const choice = (id, enunciado, opcoes, resposta, explicacao) => ({
  id, tema: 'ordenação', tipo: 'escolha', enunciado, opcoes, resposta, explicacao,
});

export const EXPLAIN = {
  partition: [
    choice('exp-part-1', 'Com o pivô sempre à direita, que array de n elementos distintos leva o quicksort ao pior caso?', [
      'Um array já ordenado', 'Um array baralhado', 'Um array em que o pivô fica sempre a meio', 'Nenhum: é sempre O(n log n)',
    ], 0, 'Num array ordenado o pivô é o maior, por isso um dos lados fica vazio. Há n − 1 partitions, cada um com menos um elemento: O(n²).'),
    choice('exp-part-2', 'Quantas vezes o partition testa S[j] ≤ x num array de n elementos?', [
      'n − 1', 'log n', 'n²', 'Depende do número de trocas',
    ], 0, 'O j passa uma vez por cada elemento, menos o pivô. Trocar ou não trocar não muda o número de testes.'),
    choice('exp-part-3', 'Acabou o primeiro partition. O que podes garantir?', [
      'O pivô está na sua posição final', 'O lado esquerdo está ordenado', 'Os dois lados têm o mesmo tamanho', 'O menor elemento está na posição 0',
    ], 0, 'À esquerda só há valores ≤ pivô e à direita só valores maiores, mas nenhum dos lados está ordenado. O pivô é o único que já não se mexe.'),
  ],
  'merge-sort': [
    choice('exp-merge-1', 'Porque é que o merge sort é O(n log n) mesmo no pior caso?', [
      'Divide sempre ao meio, e cada nível de fusões custa O(n)', 'Nunca compara dois elementos', 'Escolhe um bom pivô', 'Não usa memória extra',
    ], 0, 'Dividir ao meio dá cerca de log n níveis, seja qual for o array. Em cada nível, as fusões tocam nos n elementos.'),
    choice('exp-merge-2', 'Quanta memória extra usa este merge, para um array de n elementos?', [
      'O(n)', 'O(1)', 'O(n²)', 'Nenhuma',
    ], 0, 'As metades L e R são cópias fora do array, como viste nos blocos que subiram. Na última fusão estão lá os n elementos.'),
    choice('exp-merge-3', 'Quantos níveis de fusões há num array de 8 elementos?', [
      '3', '8', '4', '7',
    ], 0, 'De blocos de 1 passas a 2, a 4 e a 8: são log₂ 8 = 3 níveis. As fusões são 7 ao todo.'),
  ],
  corrida: [
    choice('exp-corrida-1', 'Um array está quase ordenado, só com alguns vizinhos trocados. Que algoritmo faz menos comparações?', [
      'Insertion sort', 'Selection sort', 'Quicksort com o pivô à direita', 'Todos fazem o mesmo',
    ], 0, 'O insertion sort para assim que encontra o lugar de cada elemento. Quase ordenado, isso dá pouco mais de n comparações.'),
    choice('exp-corrida-2', 'Quantas comparações faz o selection sort num array já ordenado de n elementos?', [
      'n(n − 1)/2', 'n − 1', 'n log n', '0',
    ], 0, 'Procura o mínimo do que falta em todas as passagens, sem aproveitar a ordem. O melhor caso é igual ao pior.'),
    choice('exp-corrida-3', 'Precisas da garantia de O(n log n) no pior caso. Qual escolhes?', [
      'Merge sort', 'Quicksort', 'Insertion sort', 'Selection sort',
    ], 0, 'O quicksort é O(n log n) no caso médio, mas O(n²) no pior. O insertion e o selection são O(n²) no pior caso.'),
  ],
};
