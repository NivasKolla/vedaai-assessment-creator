import React from "react";
import clsx from "clsx";

type Difficulty = "easy" | "medium" | "hard";

const CONFIG: Record<Difficulty, { label: string; dot: string; className: string }> = {
  easy:   { label: "Easy",     dot: "🟢", className: "diff-easy"   },
  medium: { label: "Moderate", dot: "🟡", className: "diff-medium" },
  hard:   { label: "Hard",     dot: "🔴", className: "diff-hard"   },
};

interface Props {
  difficulty: Difficulty;
  showDot?: boolean;
  size?: "sm" | "md";
}

export function DifficultyBadge({ difficulty, showDot = true, size = "sm" }: Props) {
  const cfg = CONFIG[difficulty] ?? CONFIG.easy;
  return (
    <span className={clsx("diff-badge", cfg.className, size === "md" && "diff-badge-md")}>
      {showDot && <span className="diff-dot">{cfg.dot}</span>}
      {cfg.label}
    </span>
  );
}
