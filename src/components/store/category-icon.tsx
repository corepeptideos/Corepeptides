import { Activity, Brain, FlaskConical, Hourglass, Layers, Sun, TrendingUp } from "lucide-react";
import type { Category } from "@/data/categories";

const icons = {
  activity: Activity,
  layers: Layers,
  "trending-up": TrendingUp,
  brain: Brain,
  hourglass: Hourglass,
  sun: Sun,
  flask: FlaskConical,
} as const;

export function CategoryIcon({ icon, className }: { icon: Category["icon"]; className?: string }) {
  const Icon = icons[icon];
  return <Icon className={className} aria-hidden />;
}
