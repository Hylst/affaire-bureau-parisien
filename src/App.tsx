import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

type ItemId =
  | "lantern"
  | "clock"
  | "hat"
  | "telephone"
  | "typewriter"
  | "magnifier"
  | "teacup"
  | "revolver"
  | "key"
  | "bottle";

type HiddenItem = {
  id: ItemId;
  name: string;
  clue: string;
  emoji: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

const GAME_TIME = 180;
const MAX_HINTS = 3;

// Coordonnées en % de la largeur / hauteur totale de l'image.
// Sélection limitée aux objets réellement reconnaissables dans la scène bitmap fournie.
const hiddenItems: HiddenItem[] = [
  {
    id: "lantern",
    name: "Lanterne suspendue",
    clue: "Elle pend au plafond et diffuse une lumière dorée au centre-haut.",
    emoji: "🏮",
    x: 45.8,
    y: 2.2,
    w: 9.2,
    h: 30.2,
  },
  {
    id: "clock",
    name: "Horloge comtoise",
    clue: "La grande horloge en bois se dresse à droite de la fenêtre.",
    emoji: "🕰️",
    x: 73.8,
    y: 8.8,
    w: 10.2,
    h: 38.8,
  },
  {
    id: "hat",
    name: "Chapeau feutre",
    clue: "Il est posé sur le porte-manteau entre la carte et la fenêtre.",
    emoji: "🎩",
    x: 34.3,
    y: 21.0,
    w: 5.6,
    h: 9.4,
  },
  {
    id: "telephone",
    name: "Téléphone ancien",
    clue: "Le combiné noir repose sur la partie gauche du bureau.",
    emoji: "📞",
    x: 40.9,
    y: 53.8,
    w: 8.1,
    h: 8.8,
  },
  {
    id: "typewriter",
    name: "Machine à écrire",
    clue: "Elle occupe le centre du bureau, sous la fiche marquée gare.",
    emoji: "⌨️",
    x: 46.4,
    y: 52.2,
    w: 10.3,
    h: 15.2,
  },
  {
    id: "magnifier",
    name: "Loupe",
    clue: "Elle se trouve sur la petite table ronde au premier plan.",
    emoji: "🔍",
    x: 31.2,
    y: 76.6,
    w: 7.2,
    h: 11.2,
  },
  {
    id: "teacup",
    name: "Tasse et soucoupe",
    clue: "Une tasse attend près de la loupe sur la table basse.",
    emoji: "☕",
    x: 26.1,
    y: 74.6,
    w: 5.9,
    h: 8.4,
  },
  {
    id: "revolver",
    name: "Revolver",
    clue: "L'arme est posée à droite sur le bureau, juste devant les livres.",
    emoji: "🔫",
    x: 61.9,
    y: 59.0,
    w: 8.6,
    h: 8.6,
  },
  {
    id: "key",
    name: "Clé ancienne",
    clue: "Une petite clé métallique se trouve près du revolver.",
    emoji: "🔑",
    x: 63.5,
    y: 65.7,
    w: 4.7,
    h: 6.8,
  },
  {
    id: "bottle",
    name: "Bouteille ambrée",
    clue: "Une bouteille sombre est visible sur l'étagère de gauche.",
    emoji: "🧪",
    x: 14.8,
    y: 45.2,
    w: 3.6,
    h: 10.2,
  },
];

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function itemCenter(item: HiddenItem) {
  return {
    x: item.x + item.w / 2,
    y: item.y + item.h / 2,
  };
}

function distanceToBox(px: number, py: number, item: HiddenItem) {
  const dx = Math.max(item.x - px, 0, px - (item.x + item.w));
  const dy = Math.max(item.y - py, 0, py - (item.y + item.h));
  return Math.sqrt(dx * dx + dy * dy);
}

function Scene({
  foundIds,
  activeHintId,
  nearMissId,
  debugMode,
  zoomed,
  onFind,
  onNearMiss,
}: {
  foundIds: Set<ItemId>;
  activeHintId: ItemId | null;
  nearMissId: ItemId | null;
  debugMode: boolean;
  zoomed: boolean;
  onFind: (id: ItemId) => void;
  onNearMiss: (event: MouseEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-amber-900/40 shadow-[0_0_60px_rgba(0,0,0,.6)] ${
        zoomed ? "w-[200%] max-w-none" : "w-full"
      }`}
      onClick={onNearMiss}
    >
      <img
        src="./images/scene-bg.webp"
        alt="Bureau du détective parisien, scène de jeu d'objets cachés"
        className="block w-full select-none"
        draggable={false}
      />

      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,.48) 100%)",
        }}
      />

      {hiddenItems.map((item) => {
        const found = foundIds.has(item.id);
        const hinted = activeHintId === item.id && !found;
        const near = nearMissId === item.id && !found && !hinted;
        const center = itemCenter(item);

        return (
          <div
            key={item.id}
            className="absolute"
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              width: `${item.w}%`,
              height: `${item.h}%`,
              zIndex: 5,
            }}
          >
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onFind(item.id);
              }}
              className={`absolute inset-0 transition ${found ? "cursor-default" : "cursor-crosshair"}`}
              style={{
                borderRadius: item.id === "lantern" || item.id === "clock" ? "18px" : "14px",
                ...(debugMode
                  ? {
                      background: "rgba(34,211,238,0.18)",
                      border: "2px solid rgba(34,211,238,0.7)",
                    }
                  : {}),
              }}
              aria-label={`Trouver ${item.name}`}
              title={debugMode ? `${item.name} : x:${item.x} y:${item.y} w:${item.w} h:${item.h}` : undefined}
            />

            {debugMode && (
              <div className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200 whitespace-nowrap">
                {item.name}
              </div>
            )}

            {near && (
              <div
                className="pointer-events-none absolute inset-[-16%] rounded-[1.25rem] border-2 border-dashed border-white/40 bg-white/10"
                style={{ animation: "nearMiss 0.8s ease-out forwards" }}
              />
            )}

            {found && (
              <>
                <div
                  className="pointer-events-none absolute inset-[-14%] rounded-[1.35rem] border-[3px] border-emerald-400 bg-emerald-400/15"
                  style={{
                    boxShadow: "0 0 22px rgba(52,211,153,0.55)",
                    animation: "foundPulse 1.9s ease-in-out infinite",
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-0 rounded-[1rem]"
                  style={{
                    background:
                      "radial-gradient(circle at center, rgba(52,211,153,0.18) 0%, rgba(52,211,153,0.04) 70%, transparent 100%)",
                  }}
                />
              </>
            )}

            {hinted && (
              <div
                className="pointer-events-none absolute inset-[-12%] rounded-[1.25rem] border-[3px] border-dashed border-amber-400 bg-amber-400/12"
                style={{
                  boxShadow: "0 0 24px rgba(251,191,36,0.5)",
                  animation: "hintPulse 0.7s ease-in-out infinite alternate",
                }}
              />
            )}

            {debugMode && (
              <div
                className="pointer-events-none absolute rounded-full border border-cyan-300/50"
                style={{
                  left: `${center.x < item.x ? 0 : 50}%`,
                  top: `${center.y < item.y ? 0 : 50}%`,
                  width: "2px",
                  height: "2px",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function ItemCard({
  item,
  index,
  found,
  hinted,
}: {
  item: HiddenItem;
  index: number;
  found: boolean;
  hinted: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 transition-all duration-300 ${
        found
          ? "border-emerald-500/40 bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
          : hinted
            ? "border-amber-400/50 bg-amber-400/12 shadow-lg shadow-amber-400/10"
            : "border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/[0.07]"
      }`}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl ${
          found
            ? "bg-emerald-900/40"
            : hinted
              ? "bg-amber-900/40"
              : "bg-white/5 opacity-75"
        }`}
      >
        {item.emoji}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-stone-500">
            Objet {index + 1}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              found
                ? "bg-emerald-500/20 text-emerald-300"
                : hinted
                  ? "bg-amber-400/20 text-amber-300"
                  : "bg-white/10 text-stone-400"
            }`}
          >
            {found ? "Trouvé" : hinted ? "Indice" : "Caché"}
          </span>
        </div>
        <p
          className={`mt-0.5 text-sm font-semibold ${
            found ? "text-emerald-200 line-through opacity-65" : "text-stone-100"
          }`}
        >
          {item.name}
        </p>
        <p className="mt-0.5 text-xs leading-5 text-stone-400">{item.clue}</p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
  children,
}: {
  label: string;
  value: string;
  tone: "emerald" | "sky" | "amber";
  children?: ReactNode;
}) {
  const toneClass = {
    emerald: "border-emerald-500/20 bg-emerald-500/5 text-emerald-300",
    sky: "border-sky-500/20 bg-sky-500/5 text-sky-300",
    amber: "border-amber-500/20 bg-amber-500/5 text-amber-300",
  }[tone];

  return (
    <div className={`rounded-2xl border p-4 text-center backdrop-blur-sm ${toneClass}`}>
      <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-black">{value}</p>
      {children}
    </div>
  );
}

function Header({
  timeLeft,
  foundCount,
  total,
  progress,
  hintsLeft,
}: {
  timeLeft: number;
  foundCount: number;
  total: number;
  progress: number;
  hintsLeft: number;
}) {
  const urgent = timeLeft <= 30;

  return (
    <header className="relative overflow-hidden rounded-3xl border border-amber-900/30 bg-gradient-to-br from-stone-900/95 via-stone-900/95 to-black/95 p-6 shadow-2xl backdrop-blur-md sm:p-8">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.42em] text-amber-500/70">
            🕵️ Objets reconnus dans l'image
          </p>
          <h1 className="bg-gradient-to-r from-amber-100 via-amber-200 to-amber-100 bg-clip-text text-4xl font-black tracking-tight text-transparent sm:text-5xl">
            L'Affaire du Bureau Parisien
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-400">
            La liste ci-contre ne contient que des objets visibles dans la scène dans la scène générée.
            Les zones utilisent des coordonnées en pourcentage de l'image complète.
          </p>
          <p className="mt-2 text-[11px] text-stone-500">Jeu créé par Geoffroy Streit (Hylst) avec l'aide d'une IA.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Trouvés" value={`${foundCount}/${total}`} tone="emerald" />
          <StatCard label="Progression" value={`${progress}%`} tone="sky">
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </StatCard>
          <StatCard label="Indices" value={`${hintsLeft}`} tone="amber" />
          <div
            className={`relative overflow-hidden rounded-2xl border p-4 text-center ${
              urgent
                ? "border-rose-500/40 bg-rose-500/10 shadow-lg shadow-rose-500/10"
                : "border-white/10 bg-white/5"
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-stone-500">Temps</p>
            <p className={`mt-1 text-3xl font-black tabular-nums ${urgent ? "text-rose-300 animate-pulse" : "text-amber-50"}`}>
              {formatTime(timeLeft)}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}

export default function App() {
  const [foundIds, setFoundIds] = useState<ItemId[]>([]);
  const [timeLeft, setTimeLeft] = useState(GAME_TIME);
  const [hintCount, setHintCount] = useState(0);
  const [activeHintId, setActiveHintId] = useState<ItemId | null>(null);
  const [nearMissId, setNearMissId] = useState<ItemId | null>(null);
  const [debugMode, setDebugMode] = useState(false);
  const [sceneZoomed, setSceneZoomed] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const foundSet = useMemo(() => new Set(foundIds), [foundIds]);
  const remaining = useMemo(
    () => hiddenItems.filter((item) => !foundSet.has(item.id)),
    [foundSet]
  );
  const isWin = remaining.length === 0;
  const isLoss = timeLeft === 0 && !isWin;
  const progress = Math.round((foundIds.length / hiddenItems.length) * 100);

  useEffect(() => {
    if (isGameOver) return;
    const interval = window.setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          setIsGameOver(true);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isGameOver]);

  useEffect(() => {
    if (isWin && !isGameOver) {
      setIsGameOver(true);
    }
  }, [isWin, isGameOver]);

  useEffect(() => {
    if (!activeHintId) return;
    const timeout = window.setTimeout(() => setActiveHintId(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [activeHintId]);

  const handleFind = useCallback(
    (id: ItemId) => {
      if (isGameOver || foundSet.has(id)) return;
      setFoundIds((current) => [...current, id]);
      if (activeHintId === id) {
        setActiveHintId(null);
      }
    },
    [isGameOver, foundSet, activeHintId]
  );

  const handleNearMiss = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (isGameOver) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const clickX = ((event.clientX - rect.left) / rect.width) * 100;
      const clickY = ((event.clientY - rect.top) / rect.height) * 100;

      let closest: HiddenItem | null = null;
      let smallestDistance = 5.8;

      for (const item of hiddenItems) {
        if (foundSet.has(item.id)) continue;
        const distance = distanceToBox(clickX, clickY, item);
        if (distance < smallestDistance) {
          smallestDistance = distance;
          closest = item;
        }
      }

      if (closest) {
        setNearMissId(closest.id);
        window.setTimeout(() => setNearMissId((current) => (current === closest?.id ? null : current)), 800);
      }
    },
    [isGameOver, foundSet]
  );

  const useHint = useCallback(() => {
    if (isGameOver || hintCount >= MAX_HINTS || remaining.length === 0) return;
    setHintCount((current) => current + 1);
    const nextItem = remaining[Math.floor(Math.random() * remaining.length)];
    setActiveHintId(nextItem.id);
  }, [isGameOver, hintCount, remaining]);

  const resetGame = () => {
    setFoundIds([]);
    setTimeLeft(GAME_TIME);
    setHintCount(0);
    setActiveHintId(null);
    setNearMissId(null);
    setIsGameOver(false);
  };

  return (
    <div
      className="min-h-screen text-stone-100"
      style={{
        background: "radial-gradient(ellipse at 30% 20%, #3b2a22 0%, #1a1210 50%, #0d0a08 100%)",
      }}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-30"
        style={{
          background: "radial-gradient(ellipse at 50% -10%, rgba(251,191,36,.12) 0%, transparent 60%)",
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10">
        <Header
          timeLeft={timeLeft}
          foundCount={foundIds.length}
          total={hiddenItems.length}
          progress={progress}
          hintsLeft={MAX_HINTS - hintCount}
        />

        <main className="flex flex-col gap-6 xl:flex-row xl:items-start">
          <section className="w-full flex-1">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-500/70">
                🗺️ Scène du crime : bureau du détective
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSceneZoomed((value) => !value)}
                  aria-pressed={sceneZoomed}
                  className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                >
                  {sceneZoomed ? "Réduire la scène" : "Agrandir la scène"}
                </button>
                <label className="flex cursor-pointer select-none items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-stone-400 transition hover:bg-white/10">
                  <input
                    type="checkbox"
                    checked={debugMode}
                    onChange={(event) => setDebugMode(event.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-amber-500"
                  />
                  Mode calibrage
                </label>
              </div>
            </div>

            <div className={sceneZoomed ? "max-h-[70vh] overflow-auto rounded-3xl" : ""}>
              <Scene
                foundIds={foundSet}
                activeHintId={activeHintId}
                nearMissId={nearMissId}
                debugMode={debugMode}
                zoomed={sceneZoomed}
                onFind={handleFind}
                onNearMiss={handleNearMiss}
              />
            </div>
            {sceneZoomed && (
              <p className="mt-2 text-center text-[11px] text-amber-200/70">
                Faites glisser la scène pour explorer les bords.
              </p>
            )}

            <p className="mt-2 text-center text-[11px] text-stone-500">
              Coordonnées utilisées : pourcentages relatifs aux bords de l'image complète.
            </p>
          </section>

          <aside className="w-full xl:w-80 2xl:w-96">
            <div className="sticky top-6 flex flex-col gap-5 rounded-3xl border border-amber-900/20 bg-gradient-to-b from-stone-900/95 to-black/95 p-5 shadow-2xl backdrop-blur-md">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold text-amber-50">
                  <span className="text-2xl">🔍</span> Objets reconnus
                </h2>
                <p className="mt-1 text-xs text-stone-400">
                  Liste limitée aux éléments visibles dans la scène dans la scène bitmap.
                </p>
              </div>

              <div className="flex max-h-[460px] flex-col gap-2.5 overflow-y-auto pr-1">
                {hiddenItems.map((item, index) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    index={index}
                    found={foundSet.has(item.id)}
                    hinted={activeHintId === item.id && !foundSet.has(item.id)}
                  />
                ))}
              </div>

              <div className="mt-auto space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm leading-relaxed text-stone-300">
                  {isWin
                    ? "🎉 Tous les objets reconnus ont été retrouvés."
                    : isLoss
                      ? "⏰ Le temps est écoulé."
                      : activeHintId
                        ? hiddenItems.find((item) => item.id === activeHintId)?.clue || ""
                        : "Utilisez un indice pour révéler brièvement la zone d'un objet reconnu dans l'image."}
                </p>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={useHint}
                    disabled={isGameOver || hintCount >= MAX_HINTS}
                    className="flex-1 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-4 py-3 text-sm font-bold text-stone-900 shadow-lg shadow-amber-500/20 transition hover:from-amber-400 hover:to-amber-300 disabled:cursor-not-allowed disabled:from-stone-700 disabled:to-stone-600 disabled:text-stone-400 disabled:shadow-none"
                  >
                    💡 Indice ({MAX_HINTS - hintCount})
                  </button>
                  <button
                    type="button"
                    aria-label="Rejouer l'enquête"
                    onClick={resetGame}
                    className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-bold text-stone-100 transition hover:bg-white/15"
                  >
                    🔄
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </main>
      </div>

      {isGameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-amber-900/30 bg-gradient-to-b from-stone-900 to-black p-8 text-center shadow-2xl shadow-black/60">
            <div
              className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full text-4xl"
              style={{
                background: isWin
                  ? "radial-gradient(circle, rgba(52,211,153,.25) 0%, rgba(52,211,153,.05) 100%)"
                  : "radial-gradient(circle, rgba(244,63,94,.25) 0%, rgba(244,63,94,.05) 100%)",
              }}
            >
              {isWin ? "🏆" : "⏳"}
            </div>

            <h2 className={`text-3xl font-black ${isWin ? "text-emerald-300" : "text-rose-300"}`}>
              {isWin ? "Enquête Résolue !" : "Temps Écoulé"}
            </h2>

            <p className="mt-3 text-stone-300">
              {isWin
                ? `Bravo ! Vous avez retrouvé les ${hiddenItems.length} objets reconnus avec ${formatTime(timeLeft)} restantes.`
                : `Vous avez trouvé ${foundIds.length}/${hiddenItems.length} objets avant la fin.`}
            </p>

            {!isWin && remaining.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {remaining.map((item) => (
                  <span
                    key={item.id}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-stone-400"
                  >
                    {item.emoji} {item.name}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={resetGame}
              className="mt-8 w-full rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-6 py-3.5 text-lg font-bold text-stone-900 shadow-lg shadow-amber-500/25 transition hover:from-amber-400 hover:to-amber-300"
            >
              Rejouer l'enquête
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
