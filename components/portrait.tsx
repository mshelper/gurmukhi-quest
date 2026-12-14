import { COMPANION_LABELS, HAIR_LABELS, OUTFIT_COLORS, SKIN_COLORS, type CompanionId, type HairId, type OutfitId, type SkinId } from "@/lib/names";

export function Avatar({
  hair,
  outfit,
  skin,
  size = 72,
  title,
}: {
  hair: HairId;
  outfit: OutfitId;
  skin: SkinId;
  size?: number;
  title?: string;
}) {
  const cloth = OUTFIT_COLORS[outfit];
  const tone = SKIN_COLORS[skin];
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={title ?? HAIR_LABELS[hair]}>
      <defs>
        <clipPath id={`face-${hair}-${outfit}-${skin}-${size}`}>
          <circle cx="40" cy="40" r="38" />
        </clipPath>
      </defs>
      <g clipPath={`url(#face-${hair}-${outfit}-${skin}-${size})`}>
        <rect width="80" height="80" fill="#f6f1e8" />
        <ellipse cx="40" cy="78" rx="34" ry="24" fill={cloth} />
        <rect x="34" y="48" width="12" height="12" rx="4" fill={tone} />
        <circle cx="40" cy="38" r="18" fill={tone} />
        {hair === "short" ? <path d="M22 36c2-14 12-20 18-20s16 6 18 20c-4-6-10-8-18-8s-14 2-18 8z" fill="#2b241c" /> : null}
        {hair === "bun" ? (
          <>
            <path d="M22 38c2-14 12-20 18-20s16 6 18 20c-4-6-10-8-18-8s-14 2-18 8z" fill="#2b241c" />
            <circle cx="40" cy="14" r="7" fill="#2b241c" />
          </>
        ) : null}
        {hair === "braids" ? (
          <>
            <path d="M22 36c2-14 12-20 18-20s16 6 18 20c-4-6-10-8-18-8s-14 2-18 8z" fill="#2b241c" />
            <path d="M18 40c2 8 2 16 0 24" stroke="#2b241c" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M62 40c-2 8-2 16 0 24" stroke="#2b241c" strokeWidth="4" fill="none" strokeLinecap="round" />
          </>
        ) : null}
        {hair === "patka" ? (
          <>
            <path d="M20 40c2-18 10-26 20-26s18 8 20 26c-6-8-12-10-20-10s-14 2-20 10z" fill={cloth} />
            <circle cx="40" cy="16" r="4" fill={cloth} />
            <path d="M24 34h32" stroke="rgba(255,255,255,.45)" strokeWidth="2" />
          </>
        ) : null}
        {hair === "turban" ? (
          <>
            <path d="M16 40c4-22 14-30 24-30s20 8 24 30c-8-10-16-14-24-14s-16 4-24 14z" fill={cloth} />
            <path d="M18 36c8-6 16-8 22-8" stroke="rgba(255,255,255,.4)" strokeWidth="2" fill="none" />
            <path d="M28 22c6-8 18-8 24 0" stroke={cloth} strokeWidth="4" fill="none" />
          </>
        ) : null}
        <circle cx="33" cy="38" r="1.7" fill="#1c1915" />
        <circle cx="47" cy="38" r="1.7" fill="#1c1915" />
        <path d="M34 46c3 3 9 3 12 0" stroke="#8a5a48" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </g>
      <circle cx="40" cy="40" r="37.5" fill="none" stroke="rgba(23,32,51,.12)" />
    </svg>
  );
}

export function Companion({
  kind,
  stage,
  size = 88,
}: {
  kind: CompanionId;
  stage: "egg" | "hatchling";
  size?: number;
}) {
  const shells = {
    sunny: ["#f4e4c4", "#6aaa62"],
    sky: ["#d7eef8", "#3d94cf"],
    berry: ["#f8d5e4", "#d25b8e"],
  } as const;
  const [shell, spot] = shells[kind];
  if (stage === "egg") {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={`${COMPANION_LABELS[kind]} egg`}>
        <ellipse cx="40" cy="46" rx="22" ry="26" fill={shell} />
        <ellipse cx="34" cy="34" rx="6" ry="8" fill="white" opacity="0.35" />
        <circle cx="30" cy="48" r="3.2" fill={spot} />
        <circle cx="44" cy="42" r="2.4" fill={spot} />
        <circle cx="48" cy="56" r="2.8" fill={spot} />
        <circle cx="36" cy="60" r="2" fill={spot} />
      </svg>
    );
  }
  const body = kind === "berry" ? "#2f8f9a" : kind === "sky" ? "#2f7eb8" : "#2f9d6a";
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={`${COMPANION_LABELS[kind]} hatchling`}>
      <ellipse cx="46" cy="50" rx="16" ry="14" fill={body} />
      <circle cx="30" cy="42" r="12" fill={body} />
      <path d="M22 28c2-8 8-10 10-4" stroke={spot} strokeWidth="2" fill="none" />
      <path d="M28 26c2-8 8-8 8-1" stroke={spot} strokeWidth="2" fill="none" />
      <path d="M34 28c1-6 6-6 6 0" stroke={spot} strokeWidth="2" fill="none" />
      <circle cx="26" cy="41" r="1.6" fill="#102033" />
      <path d="M16 42h8" stroke="#f0b429" strokeWidth="2" strokeLinecap="round" />
      <path d="M52 46c10 2 16 10 14 16" stroke={body} strokeWidth="3" fill="none" />
      <circle cx="66" cy="62" r="3" fill={spot} />
      <circle cx="60" cy="66" r="2.2" fill="#f0b429" />
    </svg>
  );
}
