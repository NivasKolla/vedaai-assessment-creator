import React from "react";

interface Props {
  progress: number;
  size?: number;
  stroke?: number;
}

export function ProgressRing({ progress, size = 100, stroke = 6 }: Props) {
  const r  = (size - stroke) / 2;
  const c  = 2 * Math.PI * r;
  const offset = c - (c * Math.min(progress, 100)) / 100;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Track */}
      <circle cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="#ece9f8" strokeWidth={stroke} />
      {/* Progress */}
      <circle cx={size / 2} cy={size / 2} r={r}
        fill="none"
        stroke="url(#ringGrad)"
        strokeWidth={stroke}
        strokeDasharray={c}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dashoffset 0.55s ease" }}
      />
      {/* Gradient def */}
      <defs>
        <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%"   stopColor="#5b5bd6" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      {/* Text */}
      <text
        x={size / 2} y={size / 2 + 6}
        textAnchor="middle"
        fill="#5b5bd6"
        fontFamily="DM Sans, sans-serif"
        fontSize={size * 0.18}
        fontWeight="600"
      >
        {progress}%
      </text>
    </svg>
  );
}
