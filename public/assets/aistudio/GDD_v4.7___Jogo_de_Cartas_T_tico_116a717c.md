GDD v4.7 — Jogo de Cartas Tático por Colunas
Documento de referência autossuficiente — VERSÃO BALANCEADA
Versão: 4.7
Data: 03 de dezembro de 2026
Base: GDD v4.6 + integração dos buffs testados v4.4.8 + correções analíticas de balanceamento
Estado: referência oficial consolidada, com regra de compensação universal e correções de poder relativo
Formato: duelo tático de cartas, sem mana, quatro colunas por jogador

Sumário executivo das mudanças
Esta versão promove a baseline testada em laboratório (v4.4.8 + regras v4.6), que apresentou os melhores resultados nos testes heurísticos registrados, e adiciona cinco correções analíticas direcionadas a desequilíbrios estruturais que a simulação não captura bem (espelho de Colossos, alcance de Neutros, opressão de Fosso, teto de Espectro, downside do Titã).

O que muda em relação à v4.6 oficial:

#	Carta / Regra	v4.6	v4.7	Motivo
R1	2ª invocação do 2º jogador	sem limite de ATK	limitada a ATK base ≤ 5	Impede que o 2º jogador abra com dois ATK 7–8 e inverta o espelho de Colossos a seu favor. Preserva a compensação de tempo sem permitir explosão de qualidade.
C1	02. Mestre da Forja	ATK 4	ATK 5	v4.4.8 testado; melhora consistência de Forjadores sem desequilibrar.
C2	04. Sentinela de Aço	ATK 4	ATK 5	v4.4.8 testado; alternativa condicional testada foi inferior.
C3	06. Operário Fundidor	bônus +1	bônus +2	v4.4.8 testado.
C4	13. Espectro da Brasa	+1 por espaço vazio, máx +3	+1 a cada 2 espaços, máx +2	Alinha com a filosofia de contrapartida (ATK 6 sem downside impresso).
C5	25. Titã de Obsidiana	downside inclui invocação especial grátis ao oponente	downside removido: sem invocação especial	Downside acumulado (2 PV + 1 PV/turno + 2 PV ao oponente) já cumpre a regra de contrapartida; a invocação grátis é o componente mais punitivo e o que mais distorce o espelho de Colossos.
C6	47. Touro de Campo	gatilho ATK ≤ 3	gatilho ATK ≤ 4	Dá alcance mid-range a Neutros sem dar corpo extra.
C7	50. Fosso de Espinhos	trigger a cada ataque	trigger uma vez por turno	Reduz empilhamento opressivo contra decks de baixo ATK.
C8	57. Passo de Fuligem	gatilho ATK base ≥ 7	gatilho ATK base ≥ 6	v4.4.8 testado; freio direcionado contra Colossos.
Não foram alterados (mantidos da v4.6 oficial): Lâmina Rubra, Placa de Têmpera, Muralha de Pedra, Colosso da Bigorna, Mestre da Forja (efeito), Rebitagem de Emergência, Contrapeso da Forja, todos os demais monstros e magias. Os buffs experimentais rejeitados na rodada 3 (Aprendiz ATK 3, Lâmina +3, Fornalha +2, Contrapeso +3, Rastreador ATK 4, Véu -3, Placa redução 2, Rebitagem +2 combate) não foram incorporados.

Conteúdo
Identidade e princípios do jogo

Preparação, decks e zonas

Estrutura do turno

Invocação e ações

Combate e dano

Movimentação

Magias, equipamentos e descarte

Efeitos, prioridades e Hand Traps

ATK, modificadores e contrapartidas

PV, compra e condições de derrota

Catálogo oficial de 62 cartas

Regras de interpretação e casos de borda

Escopo conhecido do aplicativo

Histórico dos testes registrados

Registro da versão 4.7
A versão 4.7 consolida o estado de melhor equilíbrio identificado nos testes registrados, promovendo os buffs v4.4.8 que sobreviveram à validação e aplicando correções analíticas direcionadas. As mudanças principais estão na tabela do sumário executivo. As identidades dos arquétipos, os nomes fortes, o sistema sem mana, as quatro colunas, a economia de ações e as oito Hand Traps foram preservados. As regras da v4.6 — segundo jogador com até duas Invocações Normais no primeiro turno e preparação universal para ataque — permanecem vigentes, com o refinamento R1. Nenhuma simulação de balanceamento foi executada nesta versão; as correções são analíticas e devem ser validadas em playtest humano e no simulador local atualizado.

Resumo do projeto
O jogo é um card game tático sem mana. Cada jogador possui quatro colunas; cada coluna contém uma zona de monstro e uma zona de magia. O combate compara o ATK atual: o monstro de menor ATK é destruído e seu controlador perde PV equivalentes à diferença. Em empate, ambos são destruídos, sem dano de diferença. Não existe HP individual para monstros.

A estratégia concentra-se no posicionamento, na administração de uma invocação normal por turno (com até duas no primeiro turno do segundo jogador, a segunda limitada a ATK base ≤ 5) e uma ação bônus por turno, no sacrifício, nos equipamentos, nas magias, nas movimentações por efeitos e nas respostas voluntárias ativadas da mão (Hand Traps). Todo monstro precisa permanecer em campo durante um turno completo do adversário antes de poder atacar. Os jogadores podem misturar livremente cartas dos quatro grupos, respeitando o tamanho do deck e o limite de cópias.

O catálogo desta versão contém 62 cartas únicas: 54 cartas-base (Forjadores, Cinzas, Colossos e Neutros) e oito Hand Traps.

1. Identidade e princípios do jogo
1.1 Princípios centrais
Zero Mana: não há mana, energia nem recurso acumulativo por turno.

Quatro colunas: cada jogador controla quatro zonas de monstro e quatro zonas de magia, uma de cada por coluna.

Sem HP individual: monstros não acumulam vida; o ATK determina o resultado do combate.

Posicionamento estratégico: Mover, Mover por efeito e Trocar de Posição são operações distintas.

Agência do jogador: opções não são executadas nem recomendadas automaticamente.

Automação matemática: ATK, dano, PV, marcadores, alvos legais, duração e condições são calculados pelo motor.

Contrapartida de poder: todo monstro com ATK base superior a 7 deve conter no próprio texto uma consequência negativa explícita para o jogador que o invocou.

Liberdade de construção: qualquer combinação dos grupos de cartas é permitida.

Preparação para combate: todo monstro precisa permanecer em campo durante um turno completo do adversário antes de poder atacar.

Compensação universal de iniciativa: o segundo jogador pode fazer até duas Invocações Normais no seu primeiro turno; a segunda invocação é limitada a monstros de ATK base ≤ 5.

Redação literal: cada carta define gatilho, alvo, condição, valor, duração e exceções.

1.2 Identidade dos grupos
Grupo	Identidade
Forjadores	Forja, equipamentos, preparação, reforço e proteção de unidades.
Cinzas	Fogo, fumaça, desgaste, manipulação de posição, enfraquecimento e dano aos PV.
Colossos	Unidades pesadas, presença de campo, ATK elevado e contrapartidas relevantes.
Neutros	Feras, terrenos, utilidade e cartas de ligação entre estratégias. Pool de suporte, não arquétipo fechado.
1.3 Classes
As classes são Guerreiro, Mago, Guardião, Ladino e Monstro. As cartas da pool Neutra usam a classe Monstro. As classes são atributos verificáveis usados em condições de cartas.

2. Preparação, decks e zonas
2.1 Preparação
Cada jogador utiliza um deck de exatamente 30 cartas, com no máximo duas cópias de cada nome.

Cada jogador começa com 20 PV e compra sete cartas iniciais.

Não existe mulligan.

Um sorteio determina quem será o primeiro jogador.

Cada jogador mantém seu próprio deck, mão, campo e descarte. As cartas têm um dono permanente. O controlador é o jogador em cujo campo a carta está atualmente.

Quando um efeito coloca uma carta no campo adversário, a carta passa a ser controlada pelo adversário, mas continua pertencendo ao dono original. Quando sair do campo, vai para o descarte de seu dono, salvo texto explícito diferente.

2.2 Construção do deck
É permitido combinar livremente Forjadores, Cinzas, Colossos e Neutros.

Não existe quantidade mínima ou máxima por grupo além das 30 cartas e do máximo de duas cópias de cada nome.

Hand Traps contam para as 30 cartas e obedecem ao mesmo máximo de duas cópias por nome.

Não existe limite de tamanho da mão.

2.3 Campo e zonas
Cada jogador possui quatro colunas. Em cada coluna há:

uma zona de monstro, que comporta no máximo um monstro;

uma zona de magia, que comporta no máximo uma Magia Permanente que ocupe espaço.

Magias Instantâneas não ocupam zona permanente e vão para o descarte após a resolução. Equipamentos comuns ficam anexados abaixo do monstro e não ocupam a zona de magia. Equipamentos com o selo de permanente continuam anexados ao monstro, mas também ocupam a zona de magia da coluna correspondente.

Um monstro pode ter mais de um equipamento comum anexado, salvo se uma carta declarar limite. Todos os equipamentos anexados são visíveis. Cartas no campo nunca ficam viradas para baixo. Mãos e decks permanecem ocultos ao oponente; descartes são públicos.

2.4 Tipos de carta e descarte
Monstro: ocupa uma zona de monstro.

Magia Instantânea: é ativada, resolve e vai para o descarte.

Magia Permanente: permanece na zona de magia ou anexada como equipamento, conforme seu tipo e selo.

Hand Trap: Magia Instantânea ativada da mão apenas quando seu gatilho específico ocorrer; é descartada depois de resolver.

Destruir: remove a carta do campo e a envia ao descarte de seu dono.

Sacrificar: remove um monstro do campo por custo ou efeito e o envia ao descarte de seu dono. Sacrifício não é destruição, salvo se uma carta disser expressamente que também destrói.

3. Estrutura do turno
3.1 Início do turno e compra
No início de cada turno pessoal, inclusive o primeiro de cada jogador, o jogador ativo compra uma carta. As sete cartas iniciais não substituem essa compra. Se não houver carta para comprar, o jogador perde imediatamente. A compra ocorre antes da Fase Inicial/Manutenção.

A ordem do turno é:

Início do turno / Compra: redefinir contadores "uma vez por turno" do jogador ativo e comprar uma carta. Efeitos disparados pela compra resolvem imediatamente após a compra e antes da Manutenção.

Fase Inicial / Manutenção: resolver os efeitos com gatilho de início de turno/manutenção.

Fase de Ação: realizar invocação normal, escolher ação bônus, ativar magias permitidas e resolver efeitos de ação.

Fase de Combate: o jogador ativo escolhe quais monstros atacam; ataques escolhidos são processados da Coluna 1 à Coluna 4.

Fase Final: resolver efeitos com gatilho de Fase Final; em seguida, expirar efeitos "até o fim do turno" e encerrar contadores temporários.

3.2 Primeiro turno
O primeiro jogador não realiza ataques durante seu primeiro turno. O segundo jogador pode realizar até duas Invocações Normais durante sua primeira Fase de Ação; a segunda invocação é limitada a monstros com ATK base ≤ 5. Ambas vêm da mão, usam espaços próprios vazios, contam como Invocações Normais e resolvem seus eventos/efeitos normalmente. Invocações Especiais continuam independentes. Ambos compram uma carta no início de seu primeiro turno pessoal. Nenhum monstro recém-invocado pode atacar antes de permanecer em campo durante um turno completo do adversário.

3.3 Efeitos de fase
Um efeito "no início da Fase de Ação" resolve depois da compra e da Manutenção, antes das decisões de ação do jogador. Um efeito "ao final da Fase de Ação" resolve depois que o jogador declara encerrada sua Fase de Ação e antes da Fase de Combate. Efeitos "na Fase Final" resolvem antes da expiração dos efeitos "até o fim do turno".

4. Invocação e ações
4.1 Invocação normal
Em regra, o jogador pode realizar uma Invocação Normal por turno, durante sua Fase de Ação, colocando um monstro da própria mão em uma zona de monstro vazia do próprio lado.

Exceção universal de abertura (refinada na v4.7): o jogador que começa em segundo pode realizar até duas Invocações Normais durante sua primeira Fase de Ação. A primeira invocação não tem restrição de ATK. A segunda invocação é limitada a monstros com ATK base ≤ 5. As duas invocações usam o limite normal ampliado daquele turno; não são Invocações Especiais e não consomem nem substituem a ação bônus. Cada invocação precisa de uma zona vazia legal e resolve suas janelas de resposta, efeitos de entrada e contrapartidas normalmente. Se o jogador fizer apenas uma ou nenhuma, a oportunidade restante expira ao fim da Fase de Ação.

Não existe custo de mana, tributo ou pagamento adicional, salvo se uma carta estabelecer expressamente um custo. A invocação normal é independente da ação bônus. A partir do segundo turno pessoal de cada jogador, o limite volta a ser uma Invocação Normal por turno.

4.2 Invocação especial
Uma invocação executada por efeito é uma invocação especial e não consome a invocação normal. A carta que gera a invocação deve indicar a origem da carta, o lado do campo que recebe o monstro, o espaço/coluna ou critério de escolha e quaisquer restrições. Se não houver espaço legal, a invocação não acontece; nenhum recurso é pago, salvo custo expresso.

Efeitos podem invocar monstros no campo adversário. O dono da carta não muda, mas o controle passa ao jogador cujo campo recebeu o monstro. O jogador que iniciou a invocação é registrado como invocador para aplicar contrapartidas escritas como consequência para quem invoca.

Uma Invocação Especial não consome nenhuma das Invocações Normais disponíveis no turno. Independentemente de ser Invocação Normal ou Especial, nenhum monstro pode atacar no turno em que entra em campo; ele precisa cumprir a regra universal de preparação para combate da Seção 5.1.

4.3 Ação bônus voluntária
Uma vez por turno, durante sua Fase de Ação, o jogador pode escolher realizar uma destas ações ou não realizar nenhuma:

Mover voluntariamente um monstro aliado; ou

Sacrificar voluntariamente um monstro aliado elegível para comprar uma carta.

Mover voluntariamente impede o sacrifício voluntário naquele turno. Sacrificar voluntariamente impede o Mover voluntário naquele turno. Invocação normal e magias não são consumidas por essa escolha.

4.4 Sacrifício voluntário e por efeito
Um monstro só pode ser sacrificado voluntariamente se tiver sido invocado em um turno anterior e tiver permanecido no campo durante o turno adversário completo subsequente. Este é o mesmo marco temporal usado para liberar o monstro para atacar. Efeitos podem ignorar a espera do sacrifício se disserem expressamente; isso não libera o monstro para atacar antes do prazo universal da Seção 5.1.

O sacrifício voluntário para compra consome a ação bônus e compra uma carta. Sacrifícios provocados por efeitos não consomem a ação bônus nem exigem a espera de um turno, salvo se o efeito disser o contrário.

5. Combate e dano
5.1 Declaração de ataques
Durante a Fase de Combate, o jogador ativo decide manualmente, uma coluna por vez, se o monstro que ocupa sua zona de monstro naquela coluna atacará. Atacar é opcional; o aplicativo não sugere nem declara ataques pelo jogador. Cada monstro pode atacar no máximo uma vez por Fase de Combate. Não existe escolha livre de alvo: o alvo natural é o monstro adversário na mesma coluna.

Preparação obrigatória para atacar: um monstro só pode declarar ataque a partir de uma Fase de Combate de seu controlador que ocorra depois de ele ter permanecido em campo durante um turno completo do adversário após sua entrada. Portanto, ele nunca ataca no turno em que foi invocado. Quando é invocado durante o turno de seu próprio controlador, precisa permanecer durante o turno adversário seguinte e poderá atacar no próximo turno de seu controlador. Quando é invocado durante o turno do adversário — inclusive se um efeito o colocar no campo do outro jogador — o trecho restante daquele turno não conta; ele precisa permanecer durante o próximo turno completo do adversário e só poderá atacar no turno de seu controlador seguinte. A regra vale para todas as Invocações Normais e Especiais, independentemente do ATK, do dono original ou de quem iniciou o efeito. Se o monstro sair do campo e entrar novamente, um novo período de preparação começa. O motor não abre janela de declaração de ataque para um monstro ainda não preparado.

Um ataque pode ser declarado contra uma coluna vazia mesmo quando o adversário ainda possui monstros em outras colunas. Nesse caso, não há combate nem dano aos PV, mas o evento "declarar ataque" ocorre e pode acionar efeitos especificamente escritos para esse evento.

5.2 Resolução entre monstros
Quando há um monstro adversário na mesma coluna, comparar o ATK de combate dos dois:

Atacante com ATK maior: o defensor é destruído e seu controlador perde PV iguais à diferença.

Defensor com ATK maior: o atacante é destruído e seu controlador perde PV iguais à diferença.

ATK igual: ambos são destruídos e nenhum dano de diferença é causado aos PV.

Não existe HP individual. Efeitos, equipamentos, magias e Hand Traps podem alterar o resultado somente quando seu texto declarar a exceção de forma explícita.

5.3 Ataque direto dinâmico
Antes de cada ataque individual, o motor verifica se o adversário controla algum monstro em qualquer coluna:

Se o adversário não controlar nenhum monstro em campo, o ataque causa dano direto aos PV igual ao ATK de combate do atacante.

Se o adversário controlar pelo menos um monstro, o atacante só combate um monstro na mesma coluna. Se a coluna estiver vazia, o ataque não causa dano direto.

A verificação é repetida antes de cada ataque. Se o último monstro adversário for destruído na Coluna 1, ataques ainda não resolvidos nas Colunas 2, 3 e 4 podem atingir diretamente os PV. Ataques já resolvidos não são repetidos.

5.4 Ordem e movimentação durante combate
As janelas de ataque são abertas na ordem Coluna 1, 2, 3 e 4. Antes de cada janela, o campo é reavaliado. Um monstro que ainda não atacou e for movido para uma coluna cuja janela ainda não foi resolvida pode atacar naquela coluna. Se for movido para uma coluna cuja janela já passou, não ganha um segundo ataque. Um monstro nunca ataca mais de uma vez no mesmo turno.

Se uma Hand Trap ou efeito modificar o campo durante a resposta a um ataque, o ataque pendente é reavaliado: se o atacante deixou o campo ou não puder mais atacar, o ataque é cancelado; se o alvo mudou, o ataque atinge o monstro que ocupar a coluna atacada após a resolução das respostas; se não houver defensor e o oponente não possuir nenhum outro monstro, o ataque torna-se direto; se ainda houver outro monstro em outra coluna, não causa dano direto.

5.5 Efeitos de combate
Efeitos que dizem "quando destruído em combate" só disparam quando a destruição resultar da comparação de ATK, inclusive empate. Destruição por magia ou efeito não conta como destruição em combate. Dano adicional aos PV é aplicado além do dano normal de diferença, salvo texto que o substitua. Prevenções e reduções aos PV não impedem a destruição do monstro, salvo se o efeito disser expressamente.

6. Movimentação
Há três operações distintas:

Operação	Origem	Consome ação bônus?	Equipamentos	Modificadores de ATK
Mover voluntário	Escolha do jogador em sua Fase de Ação	Sim	Destrói e descarta	Remove todos
Mover por efeito	Carta, magia, habilidade ou Hand Trap	Não	Destrói e descarta	Remove todos
Trocar de Posição	Efeito, magia ou Hand Trap	Não	Preserva	Preserva
6.1 Mover
Mover desloca um monstro para uma zona de monstro vazia do mesmo lado. Colunas são adjacentes somente quando seus números diferem em 1. O Mover voluntário só pode ser escolhido pelo controlador durante a própria Fase de Ação e consome a ação bônus. Um Mover por efeito só pode afetar os alvos e lados expressamente indicados pela carta e não consome ação bônus.

Sempre que um monstro sofre Mover, todos os equipamentos anexados a ele são destruídos e enviados ao descarte de seus donos; todos os modificadores de ATK ativos são removidos. Restrições como a do Colosso da Bigorna e imunidades como a da Sentinela de Aço podem impedir o Mover quando o texto as tornar aplicáveis.

6.2 Trocar de Posição
Trocar de Posição troca os espaços de dois monstros aliados que já ocupam zonas de monstro. Só ocorre por efeito, magia ou Hand Trap. Não consome ação bônus, não destrói equipamentos e não remove nem recalcula modificadores por causa da troca.

6.3 Regras comuns
Se o espaço de destino não estiver vazio ou se os alvos exigidos não forem válidos, a operação não é executada. A operação não gera uma ação alternativa automática. Não existe limite numérico geral de Mover por efeitos ou Trocar de Posição.

7. Magias, equipamentos e descarte
7.1 Ativação de magias
Magias Instantâneas e Magias Permanentes comuns são ativadas durante a Fase de Ação de seu controlador. Não existe limite numérico geral de magias por turno. Hand Traps são a exceção e podem ser ativadas no turno adversário somente quando seus gatilhos específicos forem satisfeitos.

Uma magia que exige alvo só pode ser ativada quando houver pelo menos um alvo legal. O alvo é escolhido na ativação e revalidado na resolução. Se ficar inválido, a magia vai para o descarte sem executar a parte que dependia daquele alvo; efeitos independentes restantes ainda resolvem. Toda Magia Instantânea vai para o descarte após sua resolução, mesmo que seu efeito tenha sido cancelado.

7.2 Permanentes e equipamentos
Uma Magia Permanente que não seja equipamento ocupa a zona de magia da coluna indicada. Só pode existir uma carta ocupando aquela zona.

Equipamentos são ativados da mão durante a Fase de Ação, salvo se um efeito os colocar diretamente em campo. Equipamento comum vincula-se ao monstro indicado e fica visualmente abaixo dele; não ocupa zona de magia. Equipamento com o selo de permanente também fica vinculado, mas ocupa a zona de magia. Entre as cartas 01–62 desta versão, Lâmina Rubra, Placa de Têmpera e Muralha de Pedra são equipamentos comuns, sem selo de permanente.

Quando um monstro equipado é destruído, sacrificado ou removido do campo, todos os equipamentos anexados também são enviados ao descarte, salvo exceção literal. Quando o monstro sofre Mover, todos os equipamentos são destruídos e descartados. Trocar de Posição preserva equipamentos.

7.3 Visibilidade
Nenhuma carta é colocada virada para baixo. Todas as cartas no campo e no descarte são públicas. Mão e deck permanecem ocultos, exceto quando um efeito revelar cartas.

8. Efeitos, prioridades e Hand Traps
8.1 Efeitos obrigatórios e opcionais
Texto com "pode" representa uma escolha opcional do controlador.

Texto obrigatório resolve automaticamente quando o gatilho e as condições são satisfeitos.

Quando há vários alvos ou escolhas, o controlador escolhe manualmente o alvo/ordem permitido pelo texto.

O motor calcula resultados e valida legalidade, mas não toma decisões estratégicas pelo jogador.

8.2 Janelas de resposta e Hand Traps
Hand Traps são Magias Instantâneas ativadas diretamente da mão, sem serem baixadas. A carta precisa definir o gatilho exato. Uma Hand Trap não pode ser ativada apenas por estar na mão; seu evento precisa estar pendente e suas condições devem ser válidas.

Ao ocorrer um evento que abra resposta:

O evento é identificado, mas seus efeitos principais ainda não resolvem.

O jogador que não iniciou o evento tem a primeira oportunidade de ativar uma Hand Trap válida.

Em seguida, o jogador que iniciou o evento pode responder com uma Hand Trap válida.

Os jogadores alternam oportunidades até ambos passarem consecutivamente.

Hand Traps ativadas são resolvidas em ordem inversa à ativação (a última ativada resolve primeiro). Antes de cada resolução, o gatilho e o alvo são revalidados.

Depois da cadeia de respostas, o evento original continua se ainda for válido.

Uma cópia de cada nome de Hand Trap pode responder ao mesmo evento. Hand Traps de nomes diferentes podem responder ao mesmo evento se suas condições ainda forem válidas. A mesma carta física só pode ser ativada uma vez; a carta vai ao descarte após resolver. Uma Hand Trap não pode responder à própria ativação, salvo se seu texto declarar isso expressamente.

8.3 Prioridade geral de resolução
Depois das Hand Traps e de suas respostas:

Magias têm prioridade sobre efeitos de monstros quando ambos disputam resolução no mesmo evento e na mesma coluna.

Em seguida, resolvem os efeitos controlados pelo jogador da vez; depois, os efeitos do adversário.

Dentro de cada lado, a ordem é Coluna 1, 2, 3 e 4.

Efeitos sem vínculo com uma coluna resolvem depois dos efeitos vinculados às colunas.

Se o mesmo jogador tiver dois ou mais efeitos da mesma prioridade na mesma coluna e no mesmo momento, ele escolhe a ordem.

8.4 Eventos gerados por outros efeitos e ciclos
Quando um evento ocorre, o motor registra todos os efeitos que foram disparados por ele e resolve essa lista na ordem estabelecida. Eventos novos gerados por esses efeitos entram numa fila e só começam depois de terminar a lista do evento atual; cada evento novo passa por sua própria janela de Hand Traps. Um efeito resolve integralmente antes dos eventos que ele próprio gerar serem processados. Cada efeito disparado por um evento só pode resolver uma vez para aquele mesmo evento, salvo texto que declare repetição. A mesma carta não pode gerar uma cadeia infinita repetindo a si própria ou alternando efeitos sem uma nova decisão do jogador. Se uma sequência repetir exatamente o mesmo estado e a mesma cadeia de efeitos sem produzir uma nova decisão ou mudança persistente, a repetição é encerrada e o evento duplicado não é processado novamente.

9. ATK, modificadores e contrapartidas
9.1 ATK e cálculo
Cada monstro possui ATK base. ATK base permanece constante salvo texto expresso. ATK atual é calculado automaticamente. ATK nunca pode ficar abaixo de 0.

9.2 Modificador persistente único
Cada monstro pode ter apenas um modificador persistente de ATK ativo por vez, seja bônus, penalidade ou efeito contínuo. Se já houver um modificador persistente, a nova aplicação é ignorada, salvo texto expresso que diga "substitua o modificador atual".

Um modificador persistente registra sua fonte, valor, alvo e duração. Efeitos contínuos que dependem do estado do tabuleiro são recalculados automaticamente. Se a condição contínua deixar de existir, o modificador é removido; se voltar a existir, pode ser reaplicado, respeitando a regra do modificador único.

Uma remoção simples remove o modificador atual, mas não silencia sua fonte contínua; a fonte pode reaplicá-lo na próxima atualização de estado. Uma carta pode declarar que silencia ou suspende a fonte até determinado momento.

9.3 Modificadores exclusivos de combate
Efeitos expressamente descritos como "ATK de combate", "somente neste combate" ou equivalentes não ocupam o espaço do modificador persistente. Eles são aplicados apenas ao cálculo daquele confronto, podem acumular entre si e expiram ao fim do combate.

9.4 Proteção e redução de dano aos PV
Reduções de dano aos PV provenientes de efeitos diferentes são cumulativas e são aplicadas depois de calcular o dano bruto. O dano final não pode ser inferior a 0. A redução não impede a destruição do monstro derrotado.

9.5 Contrapartidas de monstros com ATK alto
Todo monstro com ATK base superior a 7 precisa declarar uma consequência negativa explícita e mensurável para o jogador que iniciou sua invocação. O invocador é o jogador que realizou a invocação normal ou controlou o efeito que realizou a invocação especial. Uma perda de PV exigida como contrapartida é aplicada ao invocador, mesmo que a carta tenha entrado no campo adversário.

As cartas com ATK base 7 ou inferior também podem ter contrapartidas, mas não são obrigadas por esta regra. Quando uma contrapartida depender do monstro permanecer em campo, ela termina assim que o monstro sair da zona de monstro, salvo texto explícito diferente.

Nota da v4.7: o Tetã de Obsidiana (ATK 8) mantém sua contrapartida de 2 PV ao entrar em campo e de 1 PV por turno ao oponente. A cláusula adicional de invocação especial gratuita ao oponente foi removida por ser redundante em relação à regra de contrapartida e excessivamente punitiva em espelhos de Colossos.

10. PV, compra e condições de derrota
Cada jogador começa com 20 PV.

PV não podem ultrapassar 20. Toda cura ou ganho de PV que ultrapassaria 20 é limitado a 20; o excesso é perdido.

PV podem chegar a valores negativos durante uma sequência. A derrota é verificada ao final do lote indivisível do evento atual: primeiro terminam a cadeia de Hand Traps, o efeito que gerou o evento e todos os efeitos obrigatórios disparados por esse evento; então, se um jogador estiver com 0 PV ou menos, perde. Se ambos estiverem com 0 PV ou menos nesse mesmo lote, há empate.

Dano de combate por diferença, dano direto por ataque, dano adicional e efeitos de cartas são perdas de PV. Cada fonte é aplicada conforme seu texto.

Um jogador não perde apenas por ter o deck vazio. Perde quando uma compra obrigatória ou escolhida for solicitada e não houver carta disponível.

Compras múltiplas são resolvidas uma a uma. Se o jogador tiver menos cartas do que o efeito pede, compra as disponíveis e perde ao tentar realizar a próxima compra sem carta.

Não existe limite máximo de cartas na mão.

Não existe limite máximo de turnos. A partida termina somente por condição de vitória/derrota ou empate simultâneo.

11. Catálogo oficial de cartas — 62 cartas
Os nomes atuais preservam os nomes fortes existentes. As cartas 01–54 formam o catálogo-base; 55–62 são Hand Traps.

Legenda de mudanças: 🟢 alterada na v4.7 · 🟡 já alterada em v4.4.8 (promovida) · ⚪ inalterada em relação à v4.6

11.1 Forjadores — cartas 01 a 12
01. Colosso da Bigorna ⚪
Arquétipo: Forjadores | Classe: Guardião | Tipo: Monstro | ATK base: 7

Efeito de entrada: quando esta carta entrar em campo, seu invocador pode procurar no próprio deck uma Magia Permanente de Forjadores que seja equipamento comum (Lâmina Rubra ou Placa de Têmpera) e anexá-la diretamente a esta carta. Revele a carta escolhida e embaralhe o deck. Se não houver equipamento válido no deck, nada acontece. Esta busca/equipagem não ocupa a zona de magia.

Contrapartida: enquanto esta carta permanecer em campo, seu controlador não pode realizar Mover voluntário nem controlar efeitos que realizem Mover em qualquer monstro aliado, inclusive nesta própria carta. Trocar de Posição continua permitido. A restrição termina quando esta carta sai do campo.

02. Mestre da Forja 🟡
Arquétipo: Forjadores | Classe: Guerreiro | Tipo: Monstro | ATK base: 5

Efeito de entrada: ao ser invocado, adiciona à mão uma Magia Permanente de Forjadores do próprio deck, se houver, e embaralha o deck.

03. Martelo de Escória ⚪
Arquétipo: Forjadores | Classe: Guerreiro | Tipo: Monstro | ATK base: 3

Efeito obrigatório: no início da Fase de Ação de seu controlador, se esta carta não tiver modificador persistente de ATK ativo, recebe +2 ATK até o fim do turno. O bônus ocupa o modificador persistente único.

04. Sentinela de Aço 🟡
Arquétipo: Forjadores | Classe: Guardião | Tipo: Monstro | ATK base: 5

Efeito contínuo: enquanto houver uma Magia Permanente aliada na mesma coluna, incluindo equipamento vinculado que seja Magia Permanente, esta carta não pode ser alvo de efeitos Mover controlados pelo oponente. A proteção não impede Trocar de Posição.

05. Aprendiz da Bigorna ⚪
Arquétipo: Forjadores | Classe: Guerreiro | Tipo: Monstro | ATK base: 2

Efeito: quando esta carta for sacrificada para a compra voluntária, seu controlador pode causar 1 PV de dano direto ao oponente.

06. Operário Fundidor 🟡
Arquétipo: Forjadores | Classe: Guardião | Tipo: Monstro | ATK base: 3

Efeito de entrada: ao entrar em campo, se seu controlador controlar outro monstro aliado de classe Guerreiro ou Guardião, recebe +2 ATK como modificador único.

07. Lâmina Rubra ⚪
Arquétipo: Forjadores | Classe: Guerreiro | Tipo: Magia Permanente / equipamento vinculado comum

Ativação: durante a Fase de Ação, pode ser ativada da mão e anexada a um monstro aliado na mesma coluna. Por ser equipamento comum, não precisa de zona de magia vazia.

Efeito: o monstro equipado deve estar sem modificador persistente de ATK ativo; recebe +2 ATK como modificador único. Não pode ser anexada a um monstro que já tenha modificador persistente ativo. É destruída quando o monstro equipado sofre Mover.

08. Placa de Têmpera ⚪
Arquétipo: Forjadores | Classe: Guardião | Tipo: Magia Permanente / equipamento vinculado comum

Ativação: durante a Fase de Ação, pode ser ativada da mão e anexada a um monstro aliado na mesma coluna. Por ser equipamento comum, não precisa de zona de magia vazia.

Efeito: quando o monstro equipado perde um combate por ter ATK menor que o oponente, reduz em 1 (mínimo 0) a perda total de PV que seu controlador sofreria naquele combate, incluindo dano adicional explicitamente ligado ao mesmo ataque. O monstro derrotado continua sendo destruído normalmente. Em empate, o efeito não se aplica. A redução acumula com outras fontes de prevenção de dano. É destruída quando o monstro equipado sofre Mover.

09. Fornalha da Linha ⚪
Arquétipo: Forjadores | Classe: Mago | Tipo: Magia Permanente que ocupa zona de magia

Efeito: ocupa a zona de magia de uma coluna. Monstros aliados invocados naquela coluna recebem +1 ATK até o fim do turno em que forem invocados. O bônus respeita o modificador único.

10. Desmontar Peça ⚪
Arquétipo: Forjadores | Classe: Ladino | Tipo: Magia Instantânea

Efeito: destrói uma Magia Permanente no campo do oponente, incluindo equipamento vinculado. Se o oponente não controlar nenhuma Magia Permanente em campo, incluindo equipamentos vinculados, seu controlador compra uma carta.

11. Reparo de Campo ⚪
Arquétipo: Forjadores | Classe: Mago | Tipo: Magia Instantânea

Condição: seu controlador deve controlar pelo menos um monstro aliado com equipamento anexado.

Efeito: restaura 2 PV de seu controlador. Se ele controlar dois ou mais monstros equipados, restaura 3 PV em vez de 2. O total nunca ultrapassa 20 PV.

12. Falha de Têmpera ⚪
Arquétipo: Forjadores | Classe: Ladino | Tipo: Magia Instantânea

Alvo: um monstro do oponente com modificador persistente de ATK ativo.

Efeito: remove o modificador persistente de ATK atual daquele monstro e suspende a fonte específica que o gerou para esse alvo até o fim do turno. A fonte não pode reaplicar o mesmo modificador ao mesmo alvo durante esse período. Não destrói equipamento, não remove modificadores exclusivos de combate e não remove outros efeitos da carta-fonte.

11.2 Cinzas — cartas 13 a 24
13. Espectro da Brasa 🟢
Arquétipo: Cinzas | Classe: Mago | Tipo: Monstro | ATK base: 3

Efeito contínuo: recebe +1 ATK a cada 2 espaços de monstro vazios nos dois campos, até o máximo de +2 ATK. O cálculo é atualizado automaticamente quando os espaços ocupados mudam e utiliza um único modificador de ATK.

14. Arauto da Cinza ⚪
Arquétipo: Cinzas | Classe: Guerreiro | Tipo: Monstro | ATK base: 7

Contrapartida: enquanto permanecer na zona de monstro, no início da Fase Final de seu controlador, destrói uma Magia Permanente que ele controla, se houver. A contrapartida termina quando esta carta sai do campo.

15. Cão de Fuligem ⚪
Arquétipo: Cinzas | Classe: Ladino | Tipo: Monstro | ATK base: 4

Efeito de entrada: ao entrar em campo, seu controlador pode realizar Mover com um monstro do oponente para uma coluna adjacente vazia do lado do oponente. A movimentação destrói equipamentos vinculados e remove modificadores de ATK do monstro movido.

16. Piromante da Fenda ⚪
Arquétipo: Cinzas | Classe: Mago | Tipo: Monstro | ATK base: 3

Efeito: no início da Fase de Ação de seu controlador, se o oponente tiver três ou mais cartas na mão, o oponente perde 1 PV.

17. Rastreador de Brasas ⚪
Arquétipo: Cinzas | Classe: Ladino | Tipo: Monstro | ATK base: 3

Efeito: depois que esta carta destruir um monstro adversário em combate, seu controlador pode realizar Mover com ela para um espaço de monstro aliado vazio. O Mover destrói equipamentos vinculados e remove modificadores de ATK.

18. Vigia das Cinzas ⚪
Arquétipo: Cinzas | Classe: Guardião | Tipo: Monstro | ATK base: 4

Efeito contínuo: enquanto seu controlador não controlar nenhuma Magia Permanente em campo, esta carta recebe +1 ATK.

19. Rajada Repulsora ⚪
Arquétipo: Cinzas | Classe: Mago | Tipo: Magia Instantânea

Efeito: escolha um monstro do oponente e realize Mover com ele para um espaço de monstro vazio do próprio lado dele. O movimento destrói equipamentos vinculados e remove modificadores de ATK.

20. Fagulha de Ruptura ⚪
Arquétipo: Cinzas | Classe: Mago | Tipo: Magia Instantânea

Efeito: se seu controlador controlar um monstro de classe Mago ou Ladino, o oponente perde 2 PV.

21. Fumaça Cegante ⚪
Arquétipo: Cinzas | Classe: Ladino | Tipo: Magia Instantânea

Alvo: um monstro do oponente sem modificador persistente de ATK ativo.

Efeito: aplica -2 ATK até o fim do turno como modificador persistente único. Se todos os monstros adversários tiverem um modificador persistente ativo, esta carta não pode ser ativada.

22. Pira de Cinzas ⚪
Arquétipo: Cinzas | Classe: Mago | Tipo: Magia Permanente que ocupa zona de magia

Efeito: toda vez que um monstro for destruído em qualquer coluna, coloque um marcador de Cinza nesta carta, até o máximo de três. Quando o total alcançar ou ultrapassar três marcadores, envie esta carta ao descarte e o oponente perde 2 PV uma única vez. Marcadores excedentes do mesmo lote não geram uma segunda ativação.

23. Vento de Brasa ⚪
Arquétipo: Cinzas | Classe: Guerreiro | Tipo: Magia Instantânea

Efeito: permite Trocar de Posição entre dois monstros aliados ocupados. Equipamentos e modificadores são preservados. Não consome a ação bônus.

24. Extinção de Chamas ⚪
Arquétipo: Cinzas | Classe: Guardião | Tipo: Magia Instantânea

Condição de ativação: deve existir pelo menos uma Magia Permanente em zona de magia ou um equipamento vinculado em alguma coluna de qualquer campo.

Efeito: escolha uma coluna que contenha pelo menos uma dessas cartas. Destrua todas as Magias Permanentes que ocupem a zona de magia dessa coluna nos dois campos e todos os equipamentos vinculados a monstros nessa mesma coluna, dos dois lados. Monstros não são afetados.

11.3 Colossos — cartas 25 a 36
25. Titã de Obsidiana 🟢
Arquétipo: Colossos | Classe: Guardião | Tipo: Monstro | ATK base: 8

Contrapartida de entrada: quando esta carta entrar em campo, seu invocador perde 2 PV. O oponente do invocador ganha 2 PV (até 20).

Contrapartida contínua: enquanto o Titã permanecer em qualquer zona de monstro, no início de cada turno pessoal do invocador, durante a Fase Inicial/Manutenção e depois da compra normal, o oponente do invocador ganha 1 PV (até 20). Esta contrapartida termina imediatamente quando o Titã sai do campo.

Nota v4.7: a cláusula de invocação especial gratuita ao oponente foi removida. O downside remanescente (2 PV de entrada + 1 PV/turno ao oponente) já cumpre a regra universal de contrapartida para ATK > 7.

26. Golias Rúnico ⚪
Arquétipo: Colossos | Classe: Guerreiro | Tipo: Monstro | ATK base: 6

Contrapartida: enquanto permanecer na zona de monstro, a Coluna 4 do lado de seu controlador não pode receber invocações normais ou especiais. A restrição termina quando esta carta sai do campo.

27. Devorador de Pedra ⚪
Arquétipo: Colossos | Classe: Monstro | Tipo: Monstro | ATK base: 7

Contrapartida de entrada: quando esta carta entrar em campo, o oponente do invocador compra uma carta imediatamente após a resolução das respostas à invocação. Se não houver carta disponível no deck desse jogador, ele perde ao tentar comprar.

Contrapartida contínua: enquanto o Devorador permanecer em qualquer zona de monstro, no início de cada turno pessoal do invocador, durante a Fase Inicial/Manutenção e depois da compra normal, o oponente do invocador ganha 1 PV (até 20). Esta contrapartida termina imediatamente quando o Devorador sai do campo.

28. Guardião do Monólito ⚪
Arquétipo: Colossos | Classe: Guardião | Tipo: Monstro | ATK base: 5

Efeito contínuo: enquanto esta carta permanecer na zona de monstro, monstros aliados em colunas imediatamente adjacentes à sua coluna recebem proteção de posição: o oponente não pode realizar Mover por efeito sobre eles. Colunas 1 e 4 não são adjacentes entre si. Trocar de Posição continua permitido.

Contrapartida: o controlador não pode ativar uma Magia Permanente que ocupe a zona de magia da mesma coluna do Guardião. Equipamentos comuns que não ocupam a zona de magia continuam permitidos.

29. Escavador de Rocha ⚪
Arquétipo: Colossos | Classe: Guerreiro | Tipo: Monstro | ATK base: 4

Efeito de entrada: ao entrar em campo, se seu controlador controlar outro monstro com ATK base 7 ou mais, compra uma carta.

30. Baluarte de Basalto ⚪
Arquétipo: Colossos | Classe: Guardião | Tipo: Monstro | ATK base: 4

Efeito contínuo: enquanto permanecer em campo, efeitos do oponente não podem reduzir o ATK atual de monstros aliados com ATK base 7 ou mais. Isso inclui aplicar modificador negativo ou remover um modificador positivo. Não impede a limpeza de modificadores causada por Mover, nem altera ATK de combate temporário.

31. Demolidor de Colunas ⚪
Arquétipo: Colossos | Classe: Guerreiro | Tipo: Monstro | ATK base: 4

Efeito: quando esta carta atacar um monstro adversário com ATK atual igual ou superior a 5, recebe +2 ATK de combate somente naquele confronto. O bônus não ocupa o modificador persistente e termina após o combate.

32. Arauto Sísmico ⚪
Arquétipo: Colossos | Classe: Mago | Tipo: Monstro | ATK base: 4

Efeito de entrada: ao ser invocado, seu controlador pode Trocar de Posição entre dois monstros aliados ocupados. A escolha é opcional, não consome ação bônus e preserva equipamentos e modificadores. Se não houver dois monstros aliados ocupados, nada acontece.

33. Tremor de Terra ⚪
Arquétipo: Colossos | Classe: Mago | Tipo: Magia Instantânea

Efeito: todos os monstros em campo com ATK atual igual ou inferior a 3 recebem -1 ATK até o fim do turno, respeitando a regra do modificador único.

34. Muralha de Pedra ⚪
Arquétipo: Colossos | Classe: Guardião | Tipo: Magia Permanente / equipamento vinculado comum

Ativação: durante a Fase de Ação, pode ser ativada da mão e anexada a um monstro aliado em qualquer coluna.

Efeito: uma única vez enquanto estiver anexada, quando o monstro equipado seria destruído pelo resultado de um combate, destrua Muralha de Pedra em vez dele; o monstro permanece em campo. Nenhuma perda de PV causada pela diferença de ATK ou por dano adicional explicitamente ligado àquele ataque é aplicada ao seu controlador. Efeitos independentes disparados pela destruição de outras cartas continuam a resolver. A Muralha é enviada ao descarte. Trocar de Posição preserva o vínculo.

35. Oferenda de Rocha ⚪
Arquétipo: Colossos | Classe: Guerreiro | Tipo: Magia Instantânea

Condição/alvo: deve existir um monstro aliado com ATK base 7 ou mais cuja contrapartida impressa tenha uma ocorrência futura que concederia PV ao oponente.

Efeito: escolha esse monstro. A próxima ocorrência dessa contrapartida que concederia PV ao oponente é cancelada por completo. A carta afeta somente uma ocorrência; não cancela compra, invocação ou outras partes independentes da contrapartida.

36. Fratura Tectônica ⚪
Arquétipo: Colossos | Classe: Ladino | Tipo: Magia Instantânea

Alvo: um monstro do oponente com modificador positivo de ATK ativo.

Efeito: escolha o monstro e suspenda todos os seus modificadores positivos de ATK somente durante seu próximo combate neste turno. Os modificadores continuam anexados/registrados e voltam a valer após esse combate. Modificadores negativos permanecem ativos. Se o monstro não participar de combate neste turno, nenhum modificador é removido; a suspensão expira no fim do turno.

11.4 Pool Neutra — cartas 37 a 54
37. Corvo Carniceiro ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 2

Efeito: sempre que esta carta for sacrificada por qualquer método, o jogador que a controlava imediatamente antes do sacrifício compra uma carta adicional. Se o sacrifício for a ação bônus voluntária de compra, ele compra primeiro a carta normal da ação e depois a carta adicional deste efeito. Se for sacrificado por outro efeito que não conceda compra, este efeito ainda concede uma compra. Comprar sem carta disponível causa derrota.

38. Lobo das Colunas ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 4

Efeito de entrada: se for invocado na Coluna 1 ou na Coluna 4, recebe +1 ATK até o fim do turno.

39. Urso de Pedra ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 5

Efeito: quando esta carta for destruída em combate, o controlador do monstro adversário que participou daquele mesmo combate perde 1 PV adicional. Em empate, ambos os monstros são destruídos e o controlador do outro monstro perde 1 PV adicional. Não ocorre se Urso de Pedra for removido por efeito fora de combate.

40. Víbora da Fenda ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 3

Efeito de entrada: ao entrar em campo, seu controlador pode escolher um monstro adversário na mesma coluna que não tenha modificador persistente de ATK ativo. O alvo recebe -1 ATK até o fim do turno como seu modificador persistente único. Se não houver alvo válido, o efeito não pode ser ativado.

41. Coruja Vigia ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 2

Efeito de entrada: ao ser invocada, olhe até duas cartas disponíveis do topo do próprio deck, devolva-as na ordem que escolher e compre uma carta. Se tentar comprar com o deck vazio, perde a partida.

42. Javali de Carga ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 4

Efeito: se seu controlador não realizou nenhuma operação Mover durante o turno atual, esta carta recebe +1 ATK como modificador exclusivo de combate durante sua Fase de Combate. Qualquer Mover, voluntário ou por efeito, desativa a condição. Trocar de Posição não conta como Mover.

43. Falcão Batedor ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 3

Efeito de entrada opcional: ao entrar em campo, seu controlador pode escolher uma das quatro colunas. Se o oponente controlar nessa coluna uma Magia Permanente na zona de magia ou equipamento vinculado a um monstro, compre uma carta.

44. Javali Escavador ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 3

Efeito: se, ao final da Fase de Ação de seu controlador, ele tiver duas ou menos cartas na mão, compra uma carta.

45. Tartaruga Couraçada ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 3

Efeito: quando esta carta é derrotada em combate por ter ATK menor que o monstro adversário, reduz em 1 (mínimo 0) a perda total de PV que seu controlador sofreria naquele combate, incluindo dano adicional explicitamente ligado ao mesmo ataque. A Tartaruga continua sendo destruída normalmente. Em empate, o efeito não se ativa. Esta redução acumula com outras fontes de prevenção de dano, sempre até o mínimo de 0.

46. Raposa Astuta ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 2

Efeito: uma vez por turno, durante a Fase de Ação, seu controlador pode Trocar de Posição entre esta carta e um monstro aliado ocupado em coluna adjacente. Não consome ação bônus e preserva equipamentos/modificadores.

47. Touro de Campo 🟢
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 5

Efeito: quando esta carta destruir em combate um monstro adversário cujo ATK atual seja igual ou inferior a 4, o oponente perde 1 PV adicional, além do dano normal de diferença. O efeito não substitui nem cancela o dano normal de combate.

48. Serpente da Cinza ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Monstro | ATK base: 4

Efeito: se o oponente não controlar nenhum monstro em campo no momento em que esta carta declarar seu ataque, ela recebe +1 ATK como modificador exclusivo daquele combate. O bônus não ocupa o modificador persistente e termina ao fim do combate.

49. Terreno Instável ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Magia Permanente que ocupa zona de magia

Efeito de entrada: ao ser ativada, escolha uma coluna. Qualquer monstro que entrar nessa coluna ou usar Mover para ela recebe -1 ATK até o fim do turno, respeitando o modificador único. Trocar de Posição não aciona Mover.

50. Fosso de Espinhos 🟢
Arquétipo: Neutro | Classe: Monstro | Tipo: Magia Permanente que ocupa zona de magia

Efeito: uma vez por turno, quando um monstro do oponente declarar um ataque na coluna desta carta e tiver ATK atual igual ou inferior a 4, o controlador do atacante perde 1 PV adicional. O efeito pode ocorrer mesmo se a coluna estiver vazia e o ataque não causar dano direto por ainda existirem outros monstros em outra coluna. O dano é adicional ao resultado normal do ataque. A segunda declaração de ataque do mesmo turno não dispara este efeito novamente.

51. Instinto de Matilha ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Magia Instantânea

Alvo: um monstro aliado de classe Monstro sem modificador persistente de ATK ativo.

Efeito: o alvo recebe +1 ATK até o fim do turno como modificador persistente único.

52. Troca de Trilha ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Magia Instantânea

Efeito: escolha um monstro aliado e realize Mover com ele para um espaço de monstro vazio do próprio lado. O Mover por efeito não consome a ação bônus, mas destrói equipamentos vinculados e remove modificadores de ATK.

53. Dissipar Encanto ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Magia Instantânea

Efeito: escolha um monstro em campo, aliado ou inimigo, com modificador persistente de ATK ativo e remova esse modificador. A fonte contínua não é silenciada e pode reaplicar o modificador na próxima atualização de estado. Ela não pode reaplicá-lo dentro da mesma resolução que Dissipar Encanto. Isso a diferencia de Falha de Têmpera, que silencia a fonte até o fim do turno.

54. Fôlego do Caçador ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Magia Instantânea

Efeito: se seu controlador não controlar nenhum monstro com ATK base 7 ou mais, ganha 2 PV, até o máximo de 20.

11.5 Pool de Hand Traps — cartas 55 a 62
Todas as cartas desta seção são Magias Instantâneas — Hand Traps, ativadas manualmente da mão. Não são baixadas, não ocupam zona de magia e são enviadas ao descarte após resolução. Todas contam para o deck de 30 cartas e obedecem ao máximo de duas cópias por nome.

55. Rebitagem de Emergência ⚪
Arquétipo: Forjadores | Classe: Guardião | Tipo: Magia Instantânea — Hand Trap

Gatilho: quando um efeito controlado pelo adversário for realizar Mover sobre um monstro aliado seu.

Efeito: cancele somente o Mover aplicado ao monstro escolhido. Ele permanece no espaço atual e conserva seus equipamentos e modificadores. Outros alvos ou efeitos independentes da mesma carta continuam a resolver.

Limite: uma cópia deste nome por evento.

56. Contrapeso da Forja ⚪
Arquétipo: Forjadores | Classe: Guerreiro | Tipo: Magia Instantânea — Hand Trap

Gatilho: quando um monstro adversário declarar ataque contra um monstro aliado seu que tenha pelo menos um equipamento vinculado.

Efeito: para aquele combate, o ATK de combate do monstro defensor recebe +2 apenas no cálculo do confronto e do dano aos PV. O bônus não se torna modificador persistente e termina imediatamente após o combate.

Limite: uma cópia deste nome por ataque.

57. Passo de Fuligem 🟡
Arquétipo: Cinzas | Classe: Ladino | Tipo: Magia Instantânea — Hand Trap

Gatilho: quando o adversário iniciar a invocação de um monstro com ATK base igual ou superior a 6, desde que exista um espaço de monstro vazio e adjacente no mesmo lado que receberá a carta.

Efeito: depois que o monstro entrar em campo, realize Mover com ele para um espaço adjacente vazio do mesmo lado. A movimentação destrói equipamentos vinculados e remove modificadores positivos e negativos. A invocação não é anulada; efeitos de entrada ainda válidos resolvem depois da janela de Hand Trap, considerando a posição final. O monstro movido não pode atacar no turno em que entrou em campo, mesmo que já estivesse preparado antes do Mover — a preparação universal para ataque é recontada a partir da nova entrada (aplicação do marco temporal da Seção 5.1).

Limite: uma cópia deste nome por invocação.

58. Véu de Cinzas ⚪
Arquétipo: Cinzas | Classe: Mago | Tipo: Magia Instantânea — Hand Trap

Gatilho: quando um monstro adversário com ATK atual igual ou superior a 6 declarar ataque contra um monstro seu naquela coluna.

Efeito: reduza em 2 o ATK de combate do atacante somente para aquele combate. Não cria nem substitui modificador persistente.

Limite: uma cópia deste nome por ataque.

59. Lastro de Basalto ⚪
Arquétipo: Colossos | Classe: Guardião | Tipo: Magia Instantânea — Hand Trap

Gatilho: quando um efeito adversário for aplicar um modificador negativo de ATK a um monstro aliado seu com ATK base igual ou superior a 7.

Efeito: cancele somente a aplicação desse modificador negativo ao monstro escolhido. Os demais efeitos da carta continuam a resolver. Como contrapartida, o adversário ganha 2 PV, sem ultrapassar 20.

Limite: uma cópia deste nome por evento.

60. Juramento do Monólito ⚪
Arquétipo: Colossos | Classe: Guardião | Tipo: Magia Instantânea — Hand Trap

Gatilho: quando um efeito adversário for realizar Mover sobre um monstro aliado seu com ATK base igual ou superior a 7, desde que exista outro monstro aliado ocupado em uma coluna adjacente.

Efeito: em vez do Mover indicado, realize Trocar de Posição entre o monstro escolhido pelo efeito adversário e o monstro aliado adjacente escolhido por você. A troca preserva equipamentos e modificadores de ambos. Outros efeitos independentes da carta original continuam a resolver.

Limite: uma cópia deste nome por evento.

61. Instinto de Sobrevivência ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Magia Instantânea — Hand Trap

Gatilho: quando um monstro adversário declarar um ataque direto contra seus PV, enquanto você não controlar nenhum monstro.

Efeito: reduza em 3 o dano aos seus PV causado por aquele ataque direto, até o mínimo de 0. Não altera o ATK do atacante nem impede ataques diretos posteriores.

Limite: uma cópia deste nome por ataque direto.

62. Esquiva Instintiva ⚪
Arquétipo: Neutro | Classe: Monstro | Tipo: Magia Instantânea — Hand Trap

Gatilho: quando o adversário declarar ataque contra um monstro seu e você controlar outro monstro aliado em uma coluna adjacente.

Efeito: realize Trocar de Posição entre o monstro atacado e o monstro aliado adjacente escolhido. Equipamentos e modificadores de ambos são preservados. O ataque continua contra o monstro que passar a ocupar a coluna atacada.

Limite: uma cópia deste nome por ataque.

12. Regras de interpretação e casos de borda
12.1 Jogador ativo, controlador, dono e invocador
Jogador ativo: jogador cujo turno está em andamento.

Dono: jogador cujo deck continha originalmente a carta. O dono não muda durante a partida.

Controlador: jogador cujo campo a carta ocupa neste momento.

Invocador: jogador que iniciou a invocação normal ou controlou o efeito que realizou a invocação especial. As contrapartidas de monstros com ATK base superior a 7 afetam o invocador, salvo se o texto da carta identificar expressamente outro jogador.

12.2 Estado dos alvos
Um alvo é legal na ativação apenas se cumprir todas as condições impressas na carta.

O motor revalida o alvo antes da resolução.

Se o alvo tiver saído do campo ou deixado de cumprir a condição, a parte do efeito que depende dele não acontece; a carta ainda vai ao descarte se for uma Magia Instantânea.

Um efeito que diga "escolha" exige escolha ativa do controlador.

12.3 Invocação e efeitos de entrada
Quando um monstro entra em campo, o evento de invocação é registrado. Hand Traps que respondam à invocação podem ser ativadas antes dos efeitos de entrada. Depois da janela de respostas, os efeitos de entrada são resolvidos na ordem geral. Se o monstro for movido durante a resposta, continua sendo a mesma carta em campo; os efeitos de entrada resolvem considerando sua posição final. Condições que mencionem uma coluna verificam a coluna em que a carta está quando o efeito resolve.

12.4 Ataque e alvos depois de respostas
Uma declaração de ataque abre janela de Hand Trap antes do combate. Após as respostas, o motor reavalia o atacante, a coluna e o defensor. O ataque não pode ser redirecionado manualmente para outra coluna. Se uma troca de posição colocar outro monstro na coluna atacada, esse novo ocupante é o defensor. Se o atacante tiver saído do campo ou não puder mais atacar, o ataque é cancelado.

12.5 Marcadores e eventos simultâneos
Cada monstro destruído é uma ocorrência individual para efeitos que contam destruições. Se dois monstros forem destruídos no mesmo combate, os efeitos de destruição recebem duas ocorrências, processadas no mesmo lote e na ordem de resolução.

12.6 Dano, prevenção e empate simultâneo
Dano de combate é calculado depois de considerar modificadores persistentes e de combate. Prevenções/reduções aos PV são somadas e aplicadas ao dano bruto, até o mínimo de 0. Se um combate destrói duas unidades em empate, não existe dano de diferença. Se duas perdas de PV levarem ambos os jogadores a 0 ou menos no mesmo lote indivisível de resolução, a partida termina empatada.

12.7 Compra e deck vazio
Todas as compras são tentativas de compra do topo do próprio deck. Um jogador perde apenas quando uma tentativa de compra ocorre sem carta disponível. Ter o deck vazio sem uma tentativa de compra não causa derrota por si só.

12.8 Limites por turno
Uma Invocação Normal por turno do jogador ativo, exceto o segundo jogador, que pode fazer até duas durante seu primeiro turno pessoal. A segunda invocação do segundo jogador é limitada a ATK base ≤ 5.

Um monstro só pode atacar depois de permanecer em campo durante um turno completo do adversário após sua entrada; isso vale para qualquer forma de invocação.

Uma ação bônus voluntária por turno: Mover ou Sacrificar, ou nenhuma.

Cada monstro pode atacar no máximo uma vez por Fase de Combate.

Efeitos que dizem "uma vez por turno" podem ser usados uma vez em cada turno do controlador; a contagem reinicia no início do próximo turno desse controlador.

Invocações especiais, magias, movimentos por efeito e sacrifícios por efeito não consomem os limites voluntários, salvo texto expresso.

Fosso de Espinhos (50) dispara no máximo uma vez por turno (ver carta).

Não existe limite geral de magias por turno, movimentos por efeito ou turnos por partida.

12.9 Cálculo final de ATK
Para fins de combate, o motor calcula: ATK base + modificador persistente válido + modificadores exclusivos daquele combate. Os modificadores exclusivos de combate são somados entre si e não ocupam o espaço do modificador persistente. ATK final nunca fica abaixo de 0.

12.10 Ciclos de efeitos
Um mesmo efeito não resolve duas vezes para a mesma ocorrência. Efeitos gerados como consequência de uma resolução são colocados em fila depois que o efeito atual termina. A fila não pode repetir indefinidamente o mesmo estado e a mesma cadeia de eventos.

12.11 Compensação universal de iniciativa e preparação para combate
Duas Invocações Normais para o segundo jogador: durante sua primeira Fase de Ação, o jogador que começou em segundo pode realizar até duas Invocações Normais da própria mão em espaços vazios legais do próprio lado. A primeira invocação não tem restrição. A segunda invocação é limitada a monstros com ATK base ≤ 5. A segunda invocação não depende do arquétipo, da distribuição, da lista ou de qualquer informação do deck adversário. A partir do próximo turno desse jogador, o limite volta a uma Invocação Normal por turno. Invocações Especiais continuam independentes desse limite.

Preparação universal para atacar: todo monstro, seja invocado normalmente ou por efeito, precisa permanecer no campo durante um turno completo do adversário após sua entrada antes de poder declarar ataque. O prazo é contado em relação ao controlador atual:

Se o monstro entra durante o próprio turno de seu controlador, o turno adversário imediatamente seguinte é o turno completo exigido. O monstro pode atacar no próximo turno de seu controlador.

Se o monstro entra durante o turno do adversário, a parte restante daquele turno não conta. O monstro precisa permanecer durante o próximo turno completo do adversário; só poderá atacar no turno de seu controlador seguinte.

Se o monstro sair do campo e depois entrar novamente, a contagem recomeça.

A regra impede a declaração de ataque; não impede defender-se de ataques, receber efeitos, ser movido, equipado, sacrificado por efeito ou participar de outras interações permitidas.

O requisito temporal é o mesmo usado para a elegibilidade do sacrifício voluntário. A diferença é que a regra de ataque é universal e não pode ser ignorada por efeito de carta, enquanto a espera para sacrifício por efeito pode ser dispensada quando o texto da carta disser expressamente.

Objetivo: compensar a desvantagem de quem começa em segundo com uma ação inicial direta, fácil de aplicar em partidas digitais e físicas, sem consultar ou revelar a composição do deck adversário. A limitação de ATK base ≤ 5 na segunda invocação impede que o segundo jogador abra com dois corpos de alta qualidade e inverta o espelho de Colossos a seu favor; o tempo de preparação dos monstros continua reduzindo o risco de explosão ofensiva imediata.

Estado de validação: regra incorporada ao GDD v4.7. Nenhuma simulação de balanceamento foi executada nesta versão. A limitação de ATK ≤ 5 é analítica e deve ser validada em playtest humano e no simulador local atualizado.

13. Escopo conhecido do aplicativo
O escopo de produto estabelecido é:

Primeira versão para computador/PC.

Modo inicial contra uma IA local capaz de avaliar o tabuleiro, planejar jogadas e explorar sinergias.

Menu inicial, seleção de decks, construtor de decks, coleção de cartas, partidas, histórico e tutorial.

Quatro decks básicos para começar a jogar; a composição desses decks é conteúdo de produto, não altera as regras gerais deste GDD.

Progressão com boosters/pacotes para liberar cartas; preços, recompensas e probabilidades pertencem ao sistema de progressão e não alteram as regras do duelo.

Salvamento inicialmente local no PC.

Multiplayer online/PvP não faz parte do escopo confirmado da primeira versão.

A identidade visual final não está especificada neste documento.

14. Histórico dos testes registrados
Os números abaixo são registros históricos de uma execução heurística v4.2, anterior à presente revisão. Não são taxas oficiais nem prova de equilíbrio da versão 4.7.

14.1 Amostra registrada
12.000 partidas temáticas: seis confrontos, 2.000 partidas por confronto.

6.000 partidas híbridas: três confrontos, 2.000 partidas por confronto.

Total registrado: 18.000 partidas.

Assentos alternados.

Decks de 30 cartas, máximo de duas cópias por nome.

14.2 Confrontos temáticos (v4.2, histórico)
Confronto	Vitória do primeiro deck	Vitória do segundo deck	Empates
Forjadores × Cinzas	45,75%	54,25%	0,00%
Forjadores × Colossos	41,35%	58,65%	0,00%
Forjadores × Neutros	79,70%	20,25%	0,05%
Cinzas × Colossos	42,90%	57,10%	0,00%
Cinzas × Neutros	84,50%	15,50%	0,00%
Colossos × Neutros	96,50%	3,50%	0,00%
14.3 Confrontos híbridos (v4.2, histórico)
Confronto	Vitória do primeiro deck	Vitória do segundo deck	Empates
Forjadores + Cinzas × Forjadores + Colossos	49,70%	50,25%	0,05%
Forjadores + Cinzas × Cinzas + Colossos	46,20%	53,65%	0,15%
Forjadores + Colossos × Cinzas + Colossos	45,85%	54,10%	0,05%
14.4 Limitações do registro
O simulador era heurístico, não uma IA estratégica completa nem teste com jogadores humanos.

As oito Hand Traps não participaram desses confrontos.

A simulação usou compra no início de cada turno pessoal, inclusive o primeiro, e impediu o primeiro jogador de atacar no seu primeiro turno.

Algumas interações de resposta e sequências complexas não estavam modeladas integralmente.

Foi usado um limite técnico de 80 meio-turnos para proteger o simulador contra ciclos; esse limite não é uma regra da partida.

O desempenho fraco de Neutros puros foi observado; a pool Neutra foi concebida principalmente para complementar decks híbridos.

14.5 Nota da v4.7 sobre estado de validação
As correções C1–C8 desta versão foram aplicadas com base em:

v4.4.8 (testado): C1, C2, C3, C8.

Análise qualitativa: C4, C5, C6, C7.

Regra sistêmica: R1.

Nenhuma simulação de balanceamento foi executada para a v4.7. As recomendações analíticas (C4–C7, R1) devem ser validadas em playtest e no simulador local atualizado antes de serem tratadas como calibradas. As cartas alteradas por análise qualitativa (Espectro, Titã, Touro, Fosso) são hipóteses de balanceamento, não resultados medidos.

Apêndice A — Guia rápido de validação
Para validar esta versão no simulador local:

Reverter o motor para os valores desta v4.7 (as cartas 02, 04, 06, 57 já estão nos valores promovidos; as cartas 13, 25, 47, 50 precisam ser ajustadas no código).

Implementar a regra R1 em normal_summon_limit: o limite é 2 para o 2º jogador no primeiro turno, mas a segunda invocação verifica CARDS[cid][3] <= 5 (adicionalmente ao teste de espaço vazio).

Rodar --games 5000 com styles=(0,0) fixo e depois com styles=(1,1) fixo, reportando first_player_win_pct e second_player_win_pct separadamente.

Verificar em particular:

Espelho de Colossos: o 1º jogador deve cair de ~58–65% para a faixa 52–56%.

Espelho de Forjadores e Cinzas: deve ficar próximo de 50%.

Forjadores × Cinzas: deve estabilizar em 48–52% (era 49–52% no motor experimental).

Colossos × Cinzas: deve subir para 46–50% para Cinzas (era 44–48%).

Rodar com perfil agressivo de IA (styles=(2,2) com summon_value recompensando Titã e Devorador) para isolar se a vantagem residual de Colossos é de timing ou de poder de carta.