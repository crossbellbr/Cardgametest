import { CardDef, DeckDefinition } from './types';

export const CARDS: CardDef[] = [
  // =========================================================================
  // 11.1 FORJADORES — cartas 01 a 12
  // =========================================================================
  {
    id: 1,
    code: '01',
    name: 'Colosso da Bigorna',
    archetype: 'Forjadores',
    cardClass: 'Guardião',
    kind: 'MONSTER',
    baseAtk: 7,
    summary: 'Busca Lâmina Rubra ou Placa de Têmpera ao entrar. Impede Mover aliado.',
    effectText:
      'Efeito de entrada: quando esta carta entrar em campo, seu invocador pode procurar no próprio deck uma Magia Permanente de Forjadores que seja equipamento comum (Lâmina Rubra ou Placa de Têmpera) e anexá-la diretamente a esta carta, revelando-a e embaralhando o deck.',
    counterpartText:
      'Contrapartida: enquanto permanecer em campo, seu controlador não pode realizar Mover voluntário nem controlar efeitos que realizem Mover em qualquer monstro aliado. Trocar de Posição continua permitido.',
  },
  {
    id: 2,
    code: '02',
    name: 'Mestre da Forja',
    archetype: 'Forjadores',
    cardClass: 'Guerreiro',
    kind: 'MONSTER',
    baseAtk: 5,
    summary: 'Adiciona uma Magia Permanente de Forjadores do deck à mão.',
    effectText:
      'Efeito de entrada: ao ser invocado, adiciona à mão uma Magia Permanente de Forjadores do próprio deck, se houver, e embaralha o deck.',
  },
  {
    id: 3,
    code: '03',
    name: 'Martelo de Escória',
    archetype: 'Forjadores',
    cardClass: 'Guerreiro',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: 'No início da Fase de Ação, recebe +2 ATK até o fim do turno.',
    effectText:
      'Efeito obrigatório: no início da Fase de Ação de seu controlador, se esta carta não tiver modificador persistente de ATK ativo, recebe +2 ATK até o fim do turno (ocupa o modificador único).',
  },
  {
    id: 4,
    code: '04',
    name: 'Sentinela de Aço',
    archetype: 'Forjadores',
    cardClass: 'Guardião',
    kind: 'MONSTER',
    baseAtk: 5,
    summary: 'Imune a Mover do oponente com Magia Permanente na mesma coluna.',
    effectText:
      'Efeito contínuo: enquanto houver uma Magia Permanente aliada na mesma coluna (incluindo equipamento vinculado), esta carta não pode ser alvo de efeitos Mover controlados pelo oponente. Trocar de Posição continua permitido.',
  },
  {
    id: 5,
    code: '05',
    name: 'Aprendiz da Bigorna',
    archetype: 'Forjadores',
    cardClass: 'Guerreiro',
    kind: 'MONSTER',
    baseAtk: 2,
    summary: 'Se sacrificado para compra voluntária, causa 1 PV de dano ao oponente.',
    effectText:
      'Efeito: quando esta carta for sacrificada para a compra voluntária, seu controlador pode causar 1 PV de dano direto ao oponente.',
  },
  {
    id: 6,
    code: '06',
    name: 'Operário Fundidor',
    archetype: 'Forjadores',
    cardClass: 'Guardião',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: 'Ganha +2 ATK se você controlar outro Guerreiro ou Guardião.',
    effectText:
      'Efeito de entrada: ao entrar em campo, se seu controlador controlar outro monstro aliado de classe Guerreiro ou Guardião, recebe +2 ATK como modificador único.',
  },
  {
    id: 7,
    code: '07',
    name: 'Lâmina Rubra',
    archetype: 'Forjadores',
    cardClass: 'Guerreiro',
    kind: 'EQUIPMENT',
    baseAtk: null,
    summary: 'Equipamento comum: concede +2 ATK como modificador único.',
    effectText:
      'Equipamento comum: durante a Fase de Ação, anexe a um monstro aliado sem modificador persistente de ATK ativo. Ele recebe +2 ATK como modificador único. É destruída se o monstro sofrer Mover.',
  },
  {
    id: 8,
    code: '08',
    name: 'Placa de Têmpera',
    archetype: 'Forjadores',
    cardClass: 'Guardião',
    kind: 'EQUIPMENT',
    baseAtk: null,
    summary: 'Equipamento comum: reduz em 1 a perda de PV ao perder combate.',
    effectText:
      'Equipamento comum: quando o monstro equipado perde um combate (ATK menor), reduz em 1 (mínimo 0) a perda total de PV daquele combate. O monstro ainda é destruído. Não se aplica em empate. Destruída ao sofrer Mover.',
  },
  {
    id: 9,
    code: '09',
    name: 'Fornalha da Linha',
    archetype: 'Forjadores',
    cardClass: 'Mago',
    kind: 'PERMANENT_SPELL',
    baseAtk: null,
    summary: 'Zona de magia: monstros aliados invocados nesta coluna ganham +1 ATK no turno.',
    effectText:
      'Magia Permanente: ocupa a zona de magia de uma coluna. Monstros aliados invocados naquela coluna recebem +1 ATK até o fim do turno em que forem invocados (respeita o modificador único).',
  },
  {
    id: 10,
    code: '10',
    name: 'Desmontar Peça',
    archetype: 'Forjadores',
    cardClass: 'Ladino',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Destrói Magia Permanente inimiga ou compra 1 carta se não houver.',
    effectText:
      'Magia Instantânea: destrói uma Magia Permanente no campo do oponente (incluindo equipamento vinculado). Se o oponente não controlar nenhuma Magia Permanente em campo, seu controlador compra uma carta.',
  },
  {
    id: 11,
    code: '11',
    name: 'Reparo de Campo',
    archetype: 'Forjadores',
    cardClass: 'Mago',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Restaura 2 PV (ou 3 PV com 2+ monstros equipados).',
    effectText:
      'Magia Instantânea: exige controlar pelo menos um monstro equipado. Restaura 2 PV de seu controlador, ou 3 PV se controlar dois ou mais monstros equipados (máximo 20 PV).',
  },
  {
    id: 12,
    code: '12',
    name: 'Falha de Têmpera',
    archetype: 'Forjadores',
    cardClass: 'Ladino',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Remove modificador persistente inimigo e silencia a fonte até o fim do turno.',
    effectText:
      'Magia Instantânea: alvo um monstro do oponente com modificador persistente de ATK ativo. Remove o modificador atual e suspende a fonte específica para esse alvo até o fim do turno.',
  },

  // =========================================================================
  // 11.2 CINZAS — cartas 13 a 24
  // =========================================================================
  {
    id: 13,
    code: '13',
    name: 'Espectro da Brasa',
    archetype: 'Cinzas',
    cardClass: 'Mago',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: '+1 ATK a cada 2 espaços de monstro vazios nos dois campos (máx +2).',
    effectText:
      'Efeito contínuo: recebe +1 ATK a cada 2 espaços de monstro vazios nos dois campos, até o máximo de +2 ATK. Recalculado automaticamente usando modificador único.',
  },
  {
    id: 14,
    code: '14',
    name: 'Arauto da Cinza',
    archetype: 'Cinzas',
    cardClass: 'Guerreiro',
    kind: 'MONSTER',
    baseAtk: 7,
    summary: 'Na Fase Final, destrói 1 Magia Permanente que você controla.',
    effectText:
      'Contrapartida: enquanto permanecer na zona de monstro, no início da Fase Final de seu controlador, destrói uma Magia Permanente que ele controla, se houver.',
    counterpartText: 'Destrói 1 Magia Permanente aliada no início da Fase Final.',
  },
  {
    id: 15,
    code: '15',
    name: 'Cão de Fuligem',
    archetype: 'Cinzas',
    cardClass: 'Ladino',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: 'Ao entrar, pode Mover monstro inimigo para coluna adjacente vazia.',
    effectText:
      'Efeito de entrada: ao entrar em campo, seu controlador pode realizar Mover com um monstro do oponente para uma coluna adjacente vazia do lado do oponente (destrói equipamentos e remove modificadores).',
  },
  {
    id: 16,
    code: '16',
    name: 'Piromante da Fenda',
    archetype: 'Cinzas',
    cardClass: 'Mago',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: 'No início da Fase de Ação, oponente com 3+ cartas na mão perde 1 PV.',
    effectText:
      'Efeito: no início da Fase de Ação de seu controlador, se o oponente tiver três ou mais cartas na mão, o oponente perde 1 PV.',
  },
  {
    id: 17,
    code: '17',
    name: 'Rastreador de Brasas',
    archetype: 'Cinzas',
    cardClass: 'Ladino',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: 'Após destruir monstro em combate, pode Mover para espaço aliado vazio.',
    effectText:
      'Efeito: depois que esta carta destruir um monstro adversário em combate, seu controlador pode realizar Mover com ela para um espaço de monstro aliado vazio (destrói equipamentos e remove modificadores).',
  },
  {
    id: 18,
    code: '18',
    name: 'Vigia das Cinzas',
    archetype: 'Cinzas',
    cardClass: 'Guardião',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: '+1 ATK enquanto você não controlar nenhuma Magia Permanente.',
    effectText:
      'Efeito contínuo: enquanto seu controlador não controlar nenhuma Magia Permanente em campo, esta carta recebe +1 ATK.',
  },
  {
    id: 19,
    code: '19',
    name: 'Rajada Repulsora',
    archetype: 'Cinzas',
    cardClass: 'Mago',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Realiza Mover com um monstro do oponente para espaço vazio dele.',
    effectText:
      'Magia Instantânea: escolha um monstro do oponente e realize Mover com ele para um espaço de monstro vazio do próprio lado dele (destrói equipamentos vinculados e remove modificadores de ATK).',
  },
  {
    id: 20,
    code: '20',
    name: 'Fagulha de Ruptura',
    archetype: 'Cinzas',
    cardClass: 'Mago',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Se controlar Mago ou Ladino, oponente perde 2 PV.',
    effectText:
      'Magia Instantânea: se seu controlador controlar um monstro de classe Mago ou Ladino, o oponente perde 2 PV.',
  },
  {
    id: 21,
    code: '21',
    name: 'Fumaça Cegante',
    archetype: 'Cinzas',
    cardClass: 'Ladino',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Aplica -2 ATK até o fim do turno em monstro inimigo sem modificador.',
    effectText:
      'Magia Instantânea: alvo um monstro do oponente sem modificador persistente de ATK ativo. Aplica -2 ATK até o fim do turno como modificador persistente único.',
  },
  {
    id: 22,
    code: '22',
    name: 'Pira de Cinzas',
    archetype: 'Cinzas',
    cardClass: 'Mago',
    kind: 'PERMANENT_SPELL',
    baseAtk: null,
    summary: 'Acumula 1 marcador por monstro destruído; aos 3, causa 2 PV ao oponente.',
    effectText:
      'Magia Permanente: toda vez que um monstro for destruído em qualquer coluna, ganha 1 marcador (máx 3). Ao alcançar 3 marcadores, envia esta carta ao descarte e o oponente perde 2 PV uma única vez.',
  },
  {
    id: 23,
    code: '23',
    name: 'Vento de Brasa',
    archetype: 'Cinzas',
    cardClass: 'Guerreiro',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Troca de Posição entre dois monstros aliados preservando tudo.',
    effectText:
      'Magia Instantânea: permite Trocar de Posição entre dois monstros aliados ocupados. Equipamentos e modificadores são preservados. Não consome a ação bônus.',
  },
  {
    id: 24,
    code: '24',
    name: 'Extinção de Chamas',
    archetype: 'Cinzas',
    cardClass: 'Guardião',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Destrói todas as Magias Permanentes e equipamentos de uma coluna.',
    effectText:
      'Magia Instantânea: escolha uma coluna com pelo menos uma Magia Permanente ou equipamento em qualquer lado. Destrói todas as Magias Permanentes e equipamentos vinculados nessa coluna nos dois campos.',
  },

  // =========================================================================
  // 11.3 COLOSSOS — cartas 25 a 36
  // =========================================================================
  {
    id: 25,
    code: '25',
    name: 'Titã de Obsidiana',
    archetype: 'Colossos',
    cardClass: 'Guardião',
    kind: 'MONSTER',
    baseAtk: 8,
    summary: 'Ao entrar: invocador perde 2 PV e oponente ganha 2 PV (+1 PV/turno).',
    effectText:
      'Contrapartida de entrada: seu invocador perde 2 PV e o oponente ganha 2 PV (até 20). Contrapartida contínua: na Manutenção do invocador, o oponente ganha 1 PV (até 20).',
    counterpartText: 'Entrada: -2 PV invocador, +2 PV oponente. Manutenção: +1 PV oponente.',
  },
  {
    id: 26,
    code: '26',
    name: 'Golias Rúnico',
    archetype: 'Colossos',
    cardClass: 'Guerreiro',
    kind: 'MONSTER',
    baseAtk: 6,
    summary: 'Bloqueia invocações na Coluna 4 do controlador enquanto em campo.',
    effectText:
      'Contrapartida: enquanto permanecer na zona de monstro, a Coluna 4 do lado de seu controlador não pode receber invocações normais ou especiais.',
    counterpartText: 'Bloqueia invocações na Coluna 4 aliada enquanto em campo.',
  },
  {
    id: 27,
    code: '27',
    name: 'Devorador de Pedra',
    archetype: 'Colossos',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 7,
    summary: 'Ao entrar: oponente compra 1 carta. Manutenção: oponente ganha 1 PV.',
    effectText:
      'Contrapartida de entrada: ao entrar em campo, o oponente do invocador compra 1 carta após respostas. Contrapartida contínua: na Manutenção do invocador, o oponente ganha 1 PV (até 20).',
    counterpartText: 'Entrada: oponente compra 1. Manutenção: +1 PV oponente.',
  },
  {
    id: 28,
    code: '28',
    name: 'Guardião do Monólito',
    archetype: 'Colossos',
    cardClass: 'Guardião',
    kind: 'MONSTER',
    baseAtk: 5,
    summary: 'Protege aliados adjacentes contra Mover inimigo; bloqueia sua zona de magia.',
    effectText:
      'Efeito contínuo: monstros aliados em colunas adjacentes não podem ser alvo de Mover por efeito do oponente.',
    counterpartText: 'Contrapartida: não pode ativar Magia Permanente na zona de magia da coluna deste Guardião.',
  },
  {
    id: 29,
    code: '29',
    name: 'Escavador de Rocha',
    archetype: 'Colossos',
    cardClass: 'Guerreiro',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: 'Ao entrar, se controlar outro monstro com ATK base 7+, compra 1 carta.',
    effectText:
      'Efeito de entrada: ao entrar em campo, se seu controlador controlar outro monstro com ATK base 7 ou mais, compra uma carta.',
  },
  {
    id: 30,
    code: '30',
    name: 'Baluarte de Basalto',
    archetype: 'Colossos',
    cardClass: 'Guardião',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: 'Efeitos inimigos não podem reduzir ATK de aliados com ATK base 7+.',
    effectText:
      'Efeito contínuo: efeitos do oponente não podem reduzir o ATK atual de monstros aliados com ATK base 7 ou mais (inclui modificadores negativos e remoção de positivos).',
  },
  {
    id: 31,
    code: '31',
    name: 'Demolidor de Colunas',
    archetype: 'Colossos',
    cardClass: 'Guerreiro',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: '+2 ATK de combate ao atacar monstro com ATK atual 5+.',
    effectText:
      'Efeito: quando esta carta atacar um monstro adversário com ATK atual igual ou superior a 5, recebe +2 ATK de combate somente naquele confronto.',
  },
  {
    id: 32,
    code: '32',
    name: 'Arauto Sísmico',
    archetype: 'Colossos',
    cardClass: 'Mago',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: 'Ao entrar, pode Trocar de Posição entre dois monstros aliados.',
    effectText:
      'Efeito de entrada: ao ser invocado, seu controlador pode Trocar de Posição entre dois monstros aliados ocupados (preserva equipamentos e modificadores).',
  },
  {
    id: 33,
    code: '33',
    name: 'Tremor de Terra',
    archetype: 'Colossos',
    cardClass: 'Mago',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Todos os monstros em campo com ATK atual ≤ 3 recebem -1 ATK até o fim do turno.',
    effectText:
      'Magia Instantânea: todos os monstros em campo com ATK atual igual ou inferior a 3 recebem -1 ATK até o fim do turno, respeitando o modificador único.',
  },
  {
    id: 34,
    code: '34',
    name: 'Muralha de Pedra',
    archetype: 'Colossos',
    cardClass: 'Guardião',
    kind: 'EQUIPMENT',
    baseAtk: null,
    summary: 'Equipamento comum: salva o monstro da destruição em combate 1 vez sem dano.',
    effectText:
      'Equipamento comum: anexe a um monstro aliado em qualquer coluna. Uma única vez, se o monstro equipado seria destruído em combate, destrua Muralha de Pedra em vez dele e evite toda perda de PV daquele combate.',
  },
  {
    id: 35,
    code: '35',
    name: 'Oferenda de Rocha',
    archetype: 'Colossos',
    cardClass: 'Guerreiro',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Cancela a próxima contrapartida de PV ao oponente de um monstro ATK 7+.',
    effectText:
      'Magia Instantânea: escolha um monstro aliado com ATK base 7+ cuja contrapartida concederia PV ao oponente. A próxima ocorrência dessa contrapartida de PV é cancelada.',
  },
  {
    id: 36,
    code: '36',
    name: 'Fratura Tectônica',
    archetype: 'Colossos',
    cardClass: 'Ladino',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Suspende modificadores positivos de um monstro inimigo no próximo combate.',
    effectText:
      'Magia Instantânea: escolha um monstro do oponente com modificador positivo ativo e suspenda todos os seus modificadores positivos somente durante seu próximo combate neste turno.',
  },

  // =========================================================================
  // 11.4 POOL NEUTRA — cartas 37 a 54
  // =========================================================================
  {
    id: 37,
    code: '37',
    name: 'Corvo Carniceiro',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 2,
    summary: 'Quando sacrificado por qualquer método, compra 1 carta adicional.',
    effectText:
      'Efeito: sempre que esta carta for sacrificada por qualquer método, o jogador que a controlava imediatamente antes do sacrifício compra uma carta adicional.',
  },
  {
    id: 38,
    code: '38',
    name: 'Lobo das Colunas',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: '+1 ATK até o fim do turno se invocado na Coluna 1 ou Coluna 4.',
    effectText:
      'Efeito de entrada: se for invocado na Coluna 1 ou na Coluna 4, recebe +1 ATK até o fim do turno.',
  },
  {
    id: 39,
    code: '39',
    name: 'Urso de Pedra',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 5,
    summary: 'Quando destruído em combate, oponente perde 1 PV adicional.',
    effectText:
      'Efeito: quando esta carta for destruída em combate (inclusive empate), o controlador do monstro adversário participante perde 1 PV adicional.',
  },
  {
    id: 40,
    code: '40',
    name: 'Víbora da Fenda',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: 'Ao entrar, aplica -1 ATK até o fim do turno no inimigo da mesma coluna.',
    effectText:
      'Efeito de entrada: ao entrar em campo, pode escolher o monstro adversário na mesma coluna sem modificador persistente ativo; ele recebe -1 ATK até o fim do turno.',
  },
  {
    id: 41,
    code: '41',
    name: 'Coruja Vigia',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 2,
    summary: 'Ao ser invocada, olha e reordena 2 cartas do topo do deck e compra 1.',
    effectText:
      'Efeito de entrada: ao ser invocada, olhe até duas cartas disponíveis do topo do próprio deck, devolva-as na ordem que escolher e compre uma carta.',
  },
  {
    id: 42,
    code: '42',
    name: 'Javali de Carga',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: '+1 ATK de combate se não houve operação Mover neste turno.',
    effectText:
      'Efeito: se seu controlador não realizou nenhuma operação Mover durante o turno atual, esta carta recebe +1 ATK como modificador exclusivo de combate. Trocar de Posição não conta.',
  },
  {
    id: 43,
    code: '43',
    name: 'Falcão Batedor',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: 'Ao entrar, escolhe coluna; se houver Magia Permanente/equip inimiga lá, compra 1.',
    effectText:
      'Efeito de entrada opcional: escolha uma das quatro colunas. Se o oponente controlar nessa coluna uma Magia Permanente ou equipamento vinculado, compre uma carta.',
  },
  {
    id: 44,
    code: '44',
    name: 'Javali Escavador',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: 'Ao final da Fase de Ação, se tiver 2 ou menos cartas na mão, compra 1.',
    effectText:
      'Efeito: se, ao final da Fase de Ação de seu controlador, ele tiver duas ou menos cartas na mão, compra uma carta.',
  },
  {
    id: 45,
    code: '45',
    name: 'Tartaruga Couraçada',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 3,
    summary: 'Quando derrotada em combate, reduz em 1 a perda de PV daquele combate.',
    effectText:
      'Efeito: quando esta carta é derrotada em combate (ATK menor), reduz em 1 (mínimo 0) a perda total de PV de seu controlador naquele combate. Não ativa em empate.',
  },
  {
    id: 46,
    code: '46',
    name: 'Raposa Astuta',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 2,
    summary: '1x/turno na Fase de Ação: Troca de Posição com aliado adjacente.',
    effectText:
      'Efeito: uma vez por turno, durante a Fase de Ação, pode Trocar de Posição entre esta carta e um monstro aliado ocupado em coluna adjacente. Não consome ação bônus.',
  },
  {
    id: 47,
    code: '47',
    name: 'Touro de Campo',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 5,
    summary: 'Ao destruir em combate monstro com ATK atual ≤ 4, causa 1 PV adicional.',
    effectText:
      'Efeito: quando esta carta destruir em combate um monstro adversário cujo ATK atual seja igual ou inferior a 4, o oponente perde 1 PV adicional, além do dano de diferença.',
  },
  {
    id: 48,
    code: '48',
    name: 'Serpente da Cinza',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'MONSTER',
    baseAtk: 4,
    summary: '+1 ATK de combate ao atacar se o oponente não controlar monstros.',
    effectText:
      'Efeito: se o oponente não controlar nenhum monstro em campo no momento em que esta carta declarar seu ataque, recebe +1 ATK exclusivo daquele combate.',
  },
  {
    id: 49,
    code: '49',
    name: 'Terreno Instável',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'PERMANENT_SPELL',
    baseAtk: null,
    summary: 'Zona de magia: monstros que entrarem ou usarem Mover nesta coluna recebem -1 ATK.',
    effectText:
      'Magia Permanente: ocupa a zona de magia de uma coluna. Qualquer monstro que entrar nessa coluna ou usar Mover para ela recebe -1 ATK até o fim do turno (respeita modificador único).',
  },
  {
    id: 50,
    code: '50',
    name: 'Fosso de Espinhos',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'PERMANENT_SPELL',
    baseAtk: null,
    summary: '1x/turno: atacante inimigo na coluna com ATK ≤ 4 faz oponente perder 1 PV.',
    effectText:
      'Magia Permanente: uma vez por turno, quando um monstro do oponente com ATK atual ≤ 4 declarar ataque nesta coluna, o controlador do atacante perde 1 PV adicional.',
  },
  {
    id: 51,
    code: '51',
    name: 'Instinto de Matilha',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Concede +1 ATK até o fim do turno a aliado de classe Monstro.',
    effectText:
      'Magia Instantânea: alvo um monstro aliado de classe Monstro sem modificador persistente ativo. O alvo recebe +1 ATK até o fim do turno como modificador único.',
  },
  {
    id: 52,
    code: '52',
    name: 'Troca de Trilha',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Realiza Mover por efeito em um aliado para espaço vazio.',
    effectText:
      'Magia Instantânea: escolha um monstro aliado e realize Mover com ele para um espaço de monstro vazio do próprio lado. Não consome ação bônus, mas destrói equipamentos e remove modificadores.',
  },
  {
    id: 53,
    code: '53',
    name: 'Dissipar Encanto',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Remove o modificador persistente de ATK de qualquer monstro em campo.',
    effectText:
      'Magia Instantânea: escolha um monstro em campo (aliado ou inimigo) com modificador persistente de ATK ativo e remova esse modificador (fonte contínua pode reaplicar na próxima atualização).',
  },
  {
    id: 54,
    code: '54',
    name: 'Fôlego do Caçador',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'INSTANT_SPELL',
    baseAtk: null,
    summary: 'Se não controlar monstros com ATK base 7+, ganha 2 PV.',
    effectText:
      'Magia Instantânea: se seu controlador não controlar nenhum monstro com ATK base 7 ou mais, ganha 2 PV (até o máximo de 20).',
  },

  // =========================================================================
  // 11.5 POOL DE HAND TRAPS — cartas 55 a 62
  // =========================================================================
  {
    id: 55,
    code: '55',
    name: 'Rebitagem de Emergência',
    archetype: 'Forjadores',
    cardClass: 'Guardião',
    kind: 'HAND_TRAP',
    baseAtk: null,
    summary: 'Hand Trap: cancela um efeito inimigo de Mover sobre um aliado.',
    effectText:
      'Hand Trap: quando um efeito do adversário for realizar Mover sobre um monstro aliado seu, cancele somente o Mover aplicado a ele, preservando equipamentos e modificadores.',
  },
  {
    id: 56,
    code: '56',
    name: 'Contrapeso da Forja',
    archetype: 'Forjadores',
    cardClass: 'Guerreiro',
    kind: 'HAND_TRAP',
    baseAtk: null,
    summary: 'Hand Trap: defensor aliado equipado ganha +2 ATK neste combate.',
    effectText:
      'Hand Trap: quando um monstro adversário declarar ataque contra um monstro aliado seu com pelo menos um equipamento vinculado, o defensor recebe +2 ATK de combate neste confronto.',
  },
  {
    id: 57,
    code: '57',
    name: 'Passo de Fuligem',
    archetype: 'Cinzas',
    cardClass: 'Ladino',
    kind: 'HAND_TRAP',
    baseAtk: null,
    summary: 'Hand Trap: move invocação inimiga (ATK base 6+) para coluna adjacente e reinicia preparo.',
    effectText:
      'Hand Trap: quando o adversário iniciar invocação de monstro com ATK base ≥ 6 e houver espaço adjacente vazio, após entrar ele sofre Mover para espaço adjacente vazio (limpa equips/mods e reinicia preparação).',
  },
  {
    id: 58,
    code: '58',
    name: 'Véu de Cinzas',
    archetype: 'Cinzas',
    cardClass: 'Mago',
    kind: 'HAND_TRAP',
    baseAtk: null,
    summary: 'Hand Trap: reduz em 2 o ATK de combate de atacante inimigo com ATK 6+.',
    effectText:
      'Hand Trap: quando um monstro adversário com ATK atual ≥ 6 declarar ataque contra um monstro seu, reduza em 2 o ATK de combate do atacante somente para aquele combate.',
  },
  {
    id: 59,
    code: '59',
    name: 'Lastro de Basalto',
    archetype: 'Colossos',
    cardClass: 'Guardião',
    kind: 'HAND_TRAP',
    baseAtk: null,
    summary: 'Hand Trap: cancela modificador negativo em aliado ATK 7+; oponente ganha 2 PV.',
    effectText:
      'Hand Trap: quando efeito adversário for aplicar modificador negativo de ATK a aliado com ATK base ≥ 7, cancele esse modificador negativo. Contrapartida: o adversário ganha 2 PV (até 20).',
    counterpartText: 'Adversário ganha 2 PV.',
  },
  {
    id: 60,
    code: '60',
    name: 'Juramento do Monólito',
    archetype: 'Colossos',
    cardClass: 'Guardião',
    kind: 'HAND_TRAP',
    baseAtk: null,
    summary: 'Hand Trap: substitui Mover inimigo em aliado ATK 7+ por Trocar de Posição.',
    effectText:
      'Hand Trap: quando efeito adversário for realizar Mover em aliado com ATK base ≥ 7 e houver outro aliado em coluna adjacente, troque-os de posição em vez do Mover (preserva equipamentos e modificadores).',
  },
  {
    id: 61,
    code: '61',
    name: 'Instinto de Sobrevivência',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'HAND_TRAP',
    baseAtk: null,
    summary: 'Hand Trap: reduz em 3 o dano aos PV de um ataque direto.',
    effectText:
      'Hand Trap: quando um monstro adversário declarar um ataque direto contra seus PV (sem monstros aliados em campo), reduza em 3 o dano causado por aquele ataque direto (mínimo 0).',
  },
  {
    id: 62,
    code: '62',
    name: 'Esquiva Instintiva',
    archetype: 'Neutro',
    cardClass: 'Monstro',
    kind: 'HAND_TRAP',
    baseAtk: null,
    summary: 'Hand Trap: troca defensor atacado com aliado adjacente.',
    effectText:
      'Hand Trap: quando o adversário declarar ataque contra seu monstro e você controlar outro aliado em coluna adjacente, troque-os de posição preservando equipamentos e modificadores. O ataque continua contra o novo ocupante.',
  },
];

export const CARD_MAP: Record<number, CardDef> = Object.fromEntries(
  CARDS.map((c) => [c.id, c])
);

export function getCardDef(id: number): CardDef {
  const def = CARD_MAP[id];
  if (!def) {
    throw new Error(`Carta desconhecida: ${id}`);
  }
  return def;
}

// =========================================================================
// 4 DECKS BÁSICOS OFICIAIS (30 cartas cada, máximo 2 cópias por nome)
// =========================================================================
export const STARTER_DECKS: DeckDefinition[] = [
  {
    id: 'starter_forjadores',
    name: 'Aço da Bigorna',
    description:
      'Deck básico de Forjadores focado em equipamentos, proteção de coluna e reforço contínuo.',
    primaryArchetype: 'Forjadores',
    isStarter: true,
    cardIds: [
      1, 1, // Colosso da Bigorna x2
      2, 2, // Mestre da Forja x2
      3, 3, // Martelo de Escória x2
      4, 4, // Sentinela de Aço x2
      5, 5, // Aprendiz da Bigorna x2
      6, 6, // Operário Fundidor x2
      7, 7, // Lâmina Rubra x2
      8, 8, // Placa de Têmpera x2
      9, 9, // Fornalha da Linha x2
      10, // Desmontar Peça x1
      11, 11, // Reparo de Campo x2
      12, // Falha de Têmpera x1
      45, 45, // Tartaruga Couraçada x2
      38, 38, // Lobo das Colunas x2
      55, // Rebitagem de Emergência x1
      56, 56, // Contrapeso da Forja x2
      61, // Instinto de Sobrevivência x1
    ],
  },
  {
    id: 'starter_cinzas',
    name: 'Fenda das Brasas',
    description:
      'Deck básico de Cinzas voltado para desgaste direto, manipulação de posição e controle do campo.',
    primaryArchetype: 'Cinzas',
    isStarter: true,
    cardIds: [
      13, 13, // Espectro da Brasa x2
      14, // Arauto da Cinza x1
      15, 15, // Cão de Fuligem x2
      16, 16, // Piromante da Fenda x2
      17, 17, // Rastreador de Brasas x2
      18, 18, // Vigia das Cinzas x2
      19, 19, // Rajada Repulsora x2
      20, 20, // Fagulha de Ruptura x2
      21, 21, // Fumaça Cegante x2
      22, 22, // Pira de Cinzas x2
      23, // Vento de Brasa x1
      24, // Extinção de Chamas x1
      40, 40, // Víbora da Fenda x2
      48, 48, // Serpente da Cinza x2
      57, 57, // Passo de Fuligem x2
      58, 58, // Véu de Cinzas x2
      62, // Esquiva Instintiva x1
    ],
  },
  {
    id: 'starter_colossos',
    name: 'Monólito de Basalto',
    description:
      'Deck básico de Colossos centrado em unidades pesadas, proteção de ATK alto e contrapartidas gerenciadas.',
    primaryArchetype: 'Colossos',
    isStarter: true,
    cardIds: [
      25, 25, // Titã de Obsidiana x2
      26, 26, // Golias Rúnico x2
      27, // Devorador de Pedra x1
      28, 28, // Guardião do Monólito x2
      29, 29, // Escavador de Rocha x2
      30, 30, // Baluarte de Basalto x2
      31, 31, // Demolidor de Colunas x2
      32, 32, // Arauto Sísmico x2
      33, // Tremor de Terra x1
      34, 34, // Muralha de Pedra x2
      35, 35, // Oferenda de Rocha x2
      36, // Fratura Tectônica x1
      39, 39, // Urso de Pedra x2
      47, 47, // Touro de Campo x2
      50, // Fosso de Espinhos x1
      59, 59, // Lastro de Basalto x2
      60, // Juramento do Monólito x1
      61, // Instinto de Sobrevivência x1
    ],
  },
  {
    id: 'starter_hibrido',
    name: 'Fronteira Indomada',
    description:
      'Deck básico híbrido combinando feras Neutras, utilidade de posicionamento e suporte de Forja e Cinzas.',
    primaryArchetype: 'Híbrido',
    isStarter: true,
    cardIds: [
      37, 37, // Corvo Carniceiro x2
      38, 38, // Lobo das Colunas x2
      39, 39, // Urso de Pedra x2
      41, 41, // Coruja Vigia x2
      42, 42, // Javali de Carga x2
      43, // Falcão Batedor x1
      44, 44, // Javali Escavador x2
      46, 46, // Raposa Astuta x2
      47, 47, // Touro de Campo x2
      49, // Terreno Instável x1
      50, // Fosso de Espinhos x1
      51, 51, // Instinto de Matilha x2
      52, // Troca de Trilha x1
      53, // Dissipar Encanto x1
      54, // Fôlego do Caçador x1
      3, 3, // Martelo de Escória x2
      15, // Cão de Fuligem x1
      7, // Lâmina Rubra x1
      62, 62, // Esquiva Instintiva x2
    ],
  },
];

export function validateDeck(cardIds: number[]): { valid: boolean; reason?: string } {
  if (cardIds.length !== 30) {
    return {
      valid: false,
      reason: `O deck precisa ter exatamente 30 cartas (atual: ${cardIds.length}).`,
    };
  }
  const counts: Record<number, number> = {};
  for (const id of cardIds) {
    if (!CARD_MAP[id]) {
      return { valid: false, reason: `Carta inválida #${id}.` };
    }
    counts[id] = (counts[id] ?? 0) + 1;
    if (counts[id] > 2) {
      return {
        valid: false,
        reason: `Máximo de 2 cópias por nome (${CARD_MAP[id].name} tem ${counts[id]}).`,
      };
    }
  }
  return { valid: true };
}
