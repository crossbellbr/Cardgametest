import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { MatchRecord } from '../game/types';

interface HistoryScreenProps {
  history: MatchRecord[];
  onBack: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ history, onBack }) => {
  const wins = history.filter((h) => h.result === 'WIN').length;
  const losses = history.filter((h) => h.result === 'LOSS').length;
  const draws = history.filter((h) => h.result === 'DRAW').length;

  return (
    <div className="min-h-screen bg-[#0d1015] px-6 py-8 text-[#f3efe6]">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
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
                Histórico de Partidas
              </h1>
              <p className="text-xs text-slate-400">
                Registro salvo localmente no computador
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 font-mono-num text-sm">
            <span className="text-emerald-400">Vitórias: {wins}</span>
            <span className="text-slate-600">·</span>
            <span className="text-rose-400">Derrotas: {losses}</span>
            <span className="text-slate-600">·</span>
            <span className="text-amber-300">Empates: {draws}</span>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#131820] p-10 text-center text-sm text-slate-400">
            Nenhuma partida concluída ainda. Inicie um duelo contra a IA local para registrar
            seus resultados.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#131820]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-[#171d27] text-slate-300">
                <tr>
                  <th className="px-4 py-3 font-semibold">Resultado</th>
                  <th className="px-4 py-3 font-semibold">Seu Deck</th>
                  <th className="px-4 py-3 font-semibold">Deck IA</th>
                  <th className="px-4 py-3 font-semibold">Placar PV</th>
                  <th className="px-4 py-3 font-semibold">Turnos</th>
                  <th className="px-4 py-3 font-semibold">Motivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-bold">
                      {item.result === 'WIN' ? (
                        <span className="text-emerald-400">Vitória</span>
                      ) : item.result === 'LOSS' ? (
                        <span className="text-rose-400">Derrota</span>
                      ) : (
                        <span className="text-amber-300">Empate</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-200">{item.playerDeckName}</td>
                    <td className="px-4 py-3 text-slate-300">{item.aiDeckName}</td>
                    <td className="px-4 py-3 font-mono-num text-slate-200">
                      {item.playerPv} × {item.aiPv}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-slate-300">
                      {item.turns}
                    </td>
                    <td className="px-4 py-3 text-slate-400">{item.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
