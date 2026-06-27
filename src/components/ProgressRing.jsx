import React from 'react';

export default function ProgressRing({ value = 0, size = 52, stroke = 4 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  const isComplete = value >= 100;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Track */}
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke}
      />
      {/* Progress */}
      <circle
        className="progress-ring-circle"
        cx={size / 2} cy={size / 2} r={r}
        fill="none"
        stroke={isComplete ? '#00E5A0' : 'url(#ringGrad)'}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
      />
      {/* Gradient def */}
      <defs>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7B61FF" />
          <stop offset="100%" stopColor="#00C2FF" />
        </linearGradient>
      </defs>
      {/* Center text */}
      <text
        x={size / 2} y={size / 2 + 1}
        textAnchor="middle" dominantBaseline="central"
        fill={isComplete ? '#00E5A0' : 'rgba(255,255,255,0.75)'}
        fontSize={size < 48 ? 9 : 11}
        fontWeight="600"
        fontFamily="Space Grotesk, sans-serif"
      >
        {value}%
      </text>
    </svg>
  );
}
