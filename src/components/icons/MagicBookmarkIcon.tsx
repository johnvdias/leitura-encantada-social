import { useId } from "react";

interface MagicBookmarkIconProps {
  className?: string;
}

// Ícone da Jornada de leitura - um marcador de página dourado com um brilho
// mágico, substituindo o antigo ícone de chama (Flame do lucide-react).
export function MagicBookmarkIcon({ className = "h-5 w-5" }: MagicBookmarkIconProps) {
  const gradId = useId();

  return (
    <svg viewBox="0 0 88 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset=".55" stopColor="#f3c447" />
          <stop offset="1" stopColor="#c9881a" />
        </linearGradient>
      </defs>
      <path
        d="M20 8 H68 a8 8 0 0 1 8 8 V100 L44 78 L12 100 V16 a8 8 0 0 1 8-8 Z"
        fill={`url(#${gradId})`}
        stroke="#9c6a12"
        strokeWidth="2"
      />
      <path
        d="M20 8 H68 a8 8 0 0 1 8 8 V22 H12 V16 a8 8 0 0 1 8-8 Z"
        fill="#fff6dc"
        opacity=".5"
      />
      <path
        d="M14 6 q2 8 10 10 q-8 2 -10 10 q-2 -8 -10 -10 q8 -2 10 -10 Z"
        fill="#f5b800"
      />
    </svg>
  );
}
