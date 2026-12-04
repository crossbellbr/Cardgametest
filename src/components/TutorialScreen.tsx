import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface TutorialScreenProps {
  onBack: () => void;
}

const SECTIONS = [
  {
    title: '01. Campo em 4 Colunas e Zero Mana',
    body: 'Não existe mana nem custo de energia. Cada jogador possui 20 PV (máximo 20), compra 7 cartas iniciais (sem mulligan) e controla 4 colunas. Cada coluna tem 1 zona de monstro e 1 zona de magia permanente. Equipamentos comuns ficam anexados abaixo do monstro e não ocupam a zona de magia.',
  },
  {
    title: '02. Estrutura do Turno e Regra de Abertura',
    body: 'No início de todo turno pessoal (inclusive o primeiro), o jogador compra 1 carta. O 1º jogador não ataca no seu 1º turno. Para equilibrar a iniciativa, o 2º jogador pode realizar até 2 Invocações Normais no seu 1º turno, sendo a 2ª limitada a monstros com ATK base ≤ 5.',
  },
  {
    title: '03. Preparação Universal e Combate por Colunas',
    body: 'Todo monstro precisa permanecer em campo durante 1 turno completo do adversário antes de poder atacar ou ser sacrificado voluntariamente. Na Fase de Combate, os ataques são decididos da Coluna 1 até a Coluna 4. O monstro de menor ATK é destruído e seu controlador perde PV iguais à diferença; em empate, ambos são destruídos sem dano de diferença. Se o oponente não controlar nenhum monstro em campo, o ataque causa dano direto igual ao ATK do atacante.',
  },
  {
    title: '04. Ação Bônus: Mover vs. Sacrificar',
    body: 'Uma vez por turno na Fase de Ação, você pode escolher 1 ação bônus: (A) Mover voluntariamente um monstro aliado para outra zona vazia — operação Mover destrói todos os equipamentos anexados e remove todos os modificadores de ATK; ou (B) Sacrificar voluntariamente um monstro preparado para comprar 1 carta.',
  },
  {
    title: '05. Trocar de Posição e Modificador Persistente Único',
    body: 'Trocar de Posição (via efeitos como Vento de Brasa, Arauto Sísmico, Raposa Astuta ou Esquiva Instintiva) troca dois monstros aliados ocupados preservando equipamentos e modificadores. Além disso, cada monstro suporta apenas 1 modificador persistente de ATK por vez (bônus, penalidade ou efeito contínuo). Modificadores exclusivos de combate acumulam entre si.',
  },
  {
    title: '06. Hand Traps e Contrapartidas',
    body: 'Hand Traps (cartas 55 a 62) são Magias Instantâneas ativadas manualmente da mão quando seus gatilhos específicos ocorrem (invocação, efeito de Mover, modificador negativo ou declaração de ataque) e resolvem em ordem inversa (última ativada resolve primeiro). Monstros com ATK base superior a 7 possuem contrapartidas negativas explícitas para o invocador.',
  },
];

export const TutorialScreen: React.FC<TutorialScreenProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-[#0d1015] px-6 py-8 text-[#f3efe6]">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center gap-4 border-b border-white/10 pb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#161b23] px-3.5 py-2 text-xs font-semibold hover:bg-[#1e2530] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#f7f2e8]">
              Manual &amp; Tutorial
            </h1>
            <p className="text-xs text-slate-400">
              Regras oficiais consolidadas de combate, posicionamento e prioridades
            </p>
          </div>
        </div>

        <div className="grid gap-4">
          {SECTIONS.map((sec) => (
            <section
              key={sec.title}
              className="rounded-xl border border-white/10 bg-[#131820] p-5"
            >
              <h2 className="font-display text-base font-bold text-amber-300">
                {sec.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {sec.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
