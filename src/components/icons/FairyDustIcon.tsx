import { useId } from "react";

interface FairyDustIconProps {
  className?: string;
}

// Ícone do "Pó de Fada" - um frasquinho com pó brilhante dourado e rosa,
// substituindo o antigo ícone de gelinho/floco de neve (Snowflake do
// lucide-react). Mesma lógica de proteção da sequência, só com cara nova.
export function FairyDustIcon({ className = "h-5 w-5" }: FairyDustIconProps) {
  const glassId = useId();
  const dustId = useId();

  return (
    <svg viewBox="0 0 88 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={glassId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe7f2" />
          <stop offset="1" stopColor="#eec8e2" />
        </linearGradient>
        <linearGradient id={dustId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset="1" stopColor="#f472b6" />
        </linearGradient>
      </defs>
      <rect x="36" y="14" width="16" height="14" rx="3" fill="#c98a3a" />
      <path
        d="M30 28 h28 l6 14 a26 26 0 0 1 2 10 v34 a10 10 0 0 1 -10 10 H32 a10 10 0 0 1 -10 -10 V52 a26 26 0 0 1 2 -10 Z"
        fill={`url(#${glassId})`}
        stroke="#c98fb8"
        strokeWidth="2"
      />
      <path
        d="M26 58 a24 24 0 0 1 36 0 v28 a10 10 0 0 1 -10 10 H36 a10 10 0 0 1 -10 -10 Z"
        fill={`url(#${dustId})`}
        opacity=".85"
      />
      <circle cx="62" cy="34" r="3" fill="#f5b800" />
      <circle cx="70" cy="46" r="2.2" fill="#f472b6" />
      <circle cx="20" cy="40" r="2.6" fill="#f5b800" />
    </svg>
  );
}
