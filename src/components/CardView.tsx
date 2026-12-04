import React, { useRef, useState } from 'react';
import { getCardDef } from '../game/cards';
import { Archetype, CardClass, CardDef, CardKind } from '../game/types';

export const ARCHETYPE_ASSETS: Record<
  Archetype,
  {
    crestImg: string;
    accentHex: string;
    borderClass: string;
    bgTint: string;
    textAccent: string;
    glowRgb: string;
  }
> = {
  Forjadores: {
    crestImg: '/src/assets/images/crest_forjadores_1796349611927.jpg',
    accentHex: '#d98a2b',
    borderClass: 'border-amber-500/45',
    bgTint: 'from-[#221a12] via-[#17181d] to-[#111318]',
    textAccent: 'text-amber-300',
    glowRgb: '217, 138, 43',
  },
  Cinzas: {
    crestImg: '/src/assets/images/crest_cinzas_1796349612646.jpg',
    accentHex: '#d6453a',
    borderClass: 'border-rose-500/45',
    bgTint: 'from-[#241315] via-[#17161a] to-[#111216]',
    textAccent: 'text-rose-300',
    glowRgb: '214, 69, 58',
  },
  Colossos: {
    crestImg: '/src/assets/images/crest_colossos_1796349613157.jpg',
    accentHex: '#3e8e9e',
    borderClass: 'border-cyan-500/45',
    bgTint: 'from-[#112026] via-[#151a1f] to-[#101318]',
    textAccent: 'text-cyan-300',
    glowRgb: '62, 142, 158',
  },
  Neutro: {
    crestImg: '/src/assets/images/crest_neutros_1796349614199.jpg',
    accentHex: '#8b9d6b',
    borderClass: 'border-lime-600/40',
    bgTint: 'from-[#192016] via-[#171a18] to-[#111312]',
    textAccent: 'text-lime-300',
    glowRgb: '139, 157, 107',
  },
};

export const CARD_BACK_IMG = '/src/assets/images/card_back_art_1796349614472.jpg';

export function ClassGlyph({
  cardClass,
  className = 'w-4 h-4',
}: {
  cardClass: CardClass;
  className?: string;
}) {
  switch (cardClass) {
    case 'Guerreiro':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M14.5 4.5L19.5 9.5L8.5 20.5H3.5V15.5L14.5 4.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 7L17 12" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'Guardião':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3L19 6V11.5C19 16 15.8 19.6 12 21C8.2 19.6 5 16 5 11.5V6L12 3Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 7V17" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'Mago':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="10" r="5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 2V5M12 15V22M8.5 18.5H15.5" stroke="currentColor" strokeWidth="1.7" />
        </svg>
      );
    case 'Ladino':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 18L18 6M18 6H12M18 6V12"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M5 13L11 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'Monstro':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 7C5 13 8 19 12 20C16 19 19 13 19 7L16 10L12 4L8 10L5 7Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function kindShortLabel(kind: CardKind): string {
  switch (kind) {
    case 'MONSTER':
      return 'Monstro';
    case 'INSTANT_SPELL':
      return 'Instantânea';
    case 'PERMANENT_SPELL':
      return 'Permanente';
    case 'EQUIPMENT':
      return 'Equipamento';
    case 'HAND_TRAP':
      return 'Hand Trap';
  }
}

interface CardViewProps {
  defId: number;
  currentAtk?: number;
  persistentModValue?: number;
  combatModSum?: number;
  prepared?: boolean;
  showPrepStatus?: boolean;
  equippedCount?: number;
  markers?: number;
  compact?: boolean;
  selected?: boolean;
  disabled?: boolean;
  highlight?: 'emerald' | 'amber' | 'rose' | 'cyan' | null;
  onClick?: () => void;
  onInspect?: (def: CardDef) => void;
  className?: string;
}

export const CardView: React.FC<CardViewProps> = ({
  defId,
  currentAtk,
  persistentModValue = 0,
  combatModSum = 0,
  prepared,
  showPrepStatus = false,
  equippedCount = 0,
  markers,
  compact = false,
  selected = false,
  disabled = false,
  highlight = null,
  onClick,
  onInspect,
  className = '',
}) => {
  const def = getCardDef(defId);
  const styleCfg = ARCHETYPE_ASSETS[def.archetype];
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const displayAtk =
    def.baseAtk !== null ? (currentAtk !== undefined ? currentAtk : def.baseAtk) : null;
  const totalDelta = persistentModValue + combatModSum;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = cardRef.current;
    if (!el || disabled) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: -ny * 14,
      ry: nx * 16,
      gx: (nx + 0.5) * 100,
      gy: (ny + 0.5) * 100,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const ringHighlight =
    selected
      ? 'ring-2 ring-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.35)]'
      : highlight === 'emerald'
        ? 'ring-2 ring-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.3)]'
        : highlight === 'rose'
          ? 'ring-2 ring-rose-400 shadow-[0_0_18px_rgba(244,63,94,0.3)]'
          : highlight === 'cyan'
            ? 'ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.3)]'
            : highlight === 'amber'
              ? 'ring-2 ring-amber-400'
              : '';

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onClick}
      onContextMenu={(e) => {
        if (onInspect) {
          e.preventDefault();
          onInspect(def);
        }
      }}
      onMouseEnter={() => onInspect?.(def)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      disabled={disabled && !onClick}
      aria-label={`${def.name} (${def.archetype}, ${kindShortLabel(def.kind)}${displayAtk !== null ? `, ATK ${displayAtk}` : ''})`}
      style={{
        transform: `perspective(700px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
        transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-lg border text-left select-none focus-visible:outline-2 focus-visible:outline-amber-400 bg-gradient-to-b ${styleCfg.bgTint} ${styleCfg.borderClass} ${ringHighlight} ${
        disabled ? 'opacity-55 grayscale-[30%]' : 'cursor-pointer hover:brightness-110'
      } ${compact ? 'h-[126px] w-[104px] p-1.5' : 'h-[178px] w-[132px] p-2'} ${className}`}
    >
      {/* Dynamic cursor specular light sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(${styleCfg.glowRgb}, 0.22), transparent 62%)`,
        }}
      />

      {/* Top row: Card Title + Class */}
      <div className="relative z-10 flex items-start justify-between gap-1">
        <div className="min-w-0 flex-1">
          <div
            className={`font-display font-bold leading-[1.08] tracking-tight text-[#f5efe4] ${
              compact ? 'line-clamp-2 text-[9.5px]' : 'line-clamp-2 text-[10.5px]'
            }`}
          >
            {def.name}
          </div>
          <div
            className={`flex items-center gap-1 text-[8.5px] text-slate-300/80 ${
              compact ? 'mt-0.5' : 'mt-0.5'
            }`}
          >
            <span className={styleCfg.textAccent}>{def.archetype}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{def.cardClass}</span>
          </div>
        </div>
        <span className={`shrink-0 ${styleCfg.textAccent}`} title={def.cardClass}>
          <ClassGlyph cardClass={def.cardClass} className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        </span>
      </div>

      {/* Artwork Medallion */}
      <div
        className={`relative z-10 my-1 overflow-hidden rounded border border-white/10 bg-[#0d1015] ${
          compact ? 'h-[38px]' : 'h-[58px]'
        }`}
      >
        <img
          src={styleCfg.crestImg}
          alt={def.archetype}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d1015]/85 via-transparent to-transparent" />
        <div className="absolute bottom-0.5 left-1 right-1 flex items-center justify-between text-[9px] font-medium text-slate-200/90">
          <span>{kindShortLabel(def.kind)}</span>
          {markers !== undefined && markers > 0 && (
            <span className="font-mono-num text-rose-300">{markers}/3</span>
          )}
        </div>
      </div>

      {/* Summary or Status */}
      {!compact && (
        <p className="relative z-10 line-clamp-2 text-[9.5px] leading-snug text-slate-300/90">
          {def.summary}
        </p>
      )}

      {/* Bottom Stats Bar */}
      <div className="relative z-10 mt-auto flex items-center justify-between border-t border-white/10 pt-1">
        {displayAtk !== null ? (
          <div className="flex items-baseline gap-1 font-mono-num">
            <span className="text-[9px] uppercase tracking-wider text-slate-400">ATK</span>
            <span
              className={`font-bold ${compact ? 'text-sm' : 'text-base'} ${
                totalDelta > 0
                  ? 'text-emerald-300'
                  : totalDelta < 0
                    ? 'text-rose-300'
                    : 'text-[#f8f4ea]'
              }`}
            >
              {displayAtk}
            </span>
            {totalDelta !== 0 && (
              <span
                className={`text-[9.5px] font-semibold ${
                  totalDelta > 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                ({totalDelta > 0 ? `+${totalDelta}` : totalDelta})
              </span>
            )}
          </div>
        ) : (
          <span className="text-[9.5px] font-medium text-slate-300/80">
            #{def.code}
          </span>
        )}

        <div className="flex items-center gap-1.5 text-[9px] font-medium">
          {equippedCount > 0 && (
            <span className="font-mono-num text-amber-300" title="Equipamentos vinculados">
              +{equippedCount} Eq
            </span>
          )}
          {showPrepStatus && (
            <span className={prepared ? 'text-emerald-300' : 'text-slate-400'}>
              {prepared ? 'Pronto' : 'Prep.'}
            </span>
          )}
        </div>
      </div>
    </button>
  );
};
