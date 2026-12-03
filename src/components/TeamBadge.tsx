import React from "react";
import { IPL_TEAM_MAP } from "@/lib/constants";
import { TeamId } from "@/types/auction";

interface TeamBadgeProps {
  teamId: TeamId;
  size?: "xs" | "sm" | "md" | "lg";
  shape?: "circle" | "rounded";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TeamBadgeProps["size"]>, string> = {
  xs: "w-5 h-5 text-[9px]",
  sm: "w-7 h-7 text-[10px]",
  md: "w-10 h-10 md:w-11 md:h-11 text-xs",
  lg: "w-12 h-12 text-sm",
};

export function TeamBadge({
  teamId,
  size = "md",
  shape = "circle",
  className = "",
}: TeamBadgeProps) {
  const team = IPL_TEAM_MAP[teamId];
  return (
    <span
      style={{
        backgroundColor: team.color,
        color: team.textColor,
      }}
      className={`inline-flex shrink-0 items-center justify-center font-display font-extrabold tracking-tight select-none shadow-sm ${
        shape === "circle" ? "rounded-full" : "rounded-lg"
      } ${SIZE_CLASSES[size]} ${className}`}
      title={team.name}
    >
      {team.shortName}
    </span>
  );
}
