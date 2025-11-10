import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
} from "recharts";
import { CategoryProgress } from "@/types/task";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp, Target } from "lucide-react";

interface ProgressRadarChartProps {
  progress: CategoryProgress[];
}

// Color mapping
const categoryColors: Record<string, string> = {
  Physical: "hsl(var(--category-physical))",
  Intellect: "hsl(var(--category-intellect))",
  Discipline: "hsl(var(--category-discipline))",
  Mental: "hsl(var(--category-mental))",
  Ambition: "hsl(var(--category-ambition))",
  Social: "hsl(var(--category-social))",
};

// Calculate level from highest points achieved
const getLevel = (progress: CategoryProgress): number =>
  progress.highestPoints === 0 ? 1 : Math.floor(progress.highestPoints / 10) + 1;

// Achievements
const achievements = [
  // Total points
  { type: "total", points: 10, label: "Getting Started", icon: "🌱" },
  { type: "total", points: 25, label: "On Track", icon: "🚀" },
  { type: "total", points: 50, label: "Committed", icon: "💪" },
  { type: "total", points: 100, label: "Dedicated", icon: "⭐" },
  { type: "total", points: 200, label: "Master", icon: "👑" },

  // Category milestones
  { type: "category", points: 50, label: "Physical Power", icon: "🏋️" },
  { type: "category", points: 50, label: "Mind Sharp", icon: "🧠" },
  { type: "category", points: 50, label: "Social Butterfly", icon: "🫂" },
  { type: "category", points: 50, label: "Ambitious Spirit", icon: "🔥" },
  { type: "category", points: 50, label: "Disciplined Path", icon: "📘" },
];

export const ProgressRadarChart = ({ progress }: ProgressRadarChartProps) => {
  if (!progress || progress.length === 0) {
    return (
      <Card className="p-6 bg-gradient-card border-border/50 shadow-elevated">
        <div className="text-center">
          <p className="text-muted-foreground">
            Complete tasks to see your progress!
          </p>
        </div>
      </Card>
    );
  }

  // Chart data
  const chartData = progress.map((p) => ({
    category: p.category,
    points: p.points,
  }));

  const maxPoints = Math.max(...progress.map((p) => p.points), 10);
  const totalPoints = progress.reduce((sum, p) => sum + p.points, 0);
  // Calculate level based on total XP: 10 XP per level
  const displayLevel = Math.max(1, Math.floor(totalPoints / 10) + 1);
  const topCategory = progress.reduce(
    (top, p) => (p.points > top.points ? p : top),
    progress[0]
  );

  // Determine unlocked achievements
  let unlockedAchievements = achievements.filter((a) => {
    if (a.type === "total") return totalPoints >= a.points;
    if (a.type === "category") {
      const cat = progress.find((p) =>
        p.category.toLowerCase().includes(a.label.split(" ")[0].toLowerCase())
      );
      return cat ? cat.points >= a.points : false;
    }
    return false;
  });

  // Dynamic badges
  const allAbove50 = progress.every((p) => p.points >= 50);
  const topAbove100 = topCategory.points > 100;

  if (allAbove50) {
    unlockedAchievements.push({
      type: "dynamic",
      points: 50, // Example value, adjust as needed
      label: "Balanced Achiever",
      icon: "⚖️",
    });
  }
  if (topAbove100) {
    unlockedAchievements.push({
      type: "dynamic",
      points: 100, // Example value, adjust as needed
      label: "Top Performer",
      icon: "🏆",
    });
  }

  // Next achievement
  const nextAchievement = achievements.find((a) => {
    if (a.type === "total") return totalPoints < a.points;
    if (a.type === "category") {
      const cat = progress.find((p) =>
        p.category.toLowerCase().includes(a.label.split(" ")[0].toLowerCase())
      );
      return cat ? cat.points < a.points : false;
    }
    return false;
  });

  const baseColor =
    categoryColors[topCategory.category] || "hsl(var(--primary))";

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 bg-gradient-card border-border/50 shadow-elevated">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Trophy className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total XP</p>
              <p className="text-2xl font-bold text-foreground">{totalPoints}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-card border-border/50 shadow-elevated">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-category-ambition/10">
              <TrendingUp
                className="h-5 w-5"
                style={{ color: categoryColors.Ambition }}
              />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Top Category</p>
              <p className="text-lg font-bold text-foreground">
                {topCategory.category}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-card border-border/50 shadow-elevated">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-category-mental/10">
              <Target
                className="h-5 w-5"
                style={{ color: categoryColors.Mental }}
              />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Level</p>
              <p className="text-2xl font-bold text-foreground">{displayLevel}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Achievement Badges */}
      {unlockedAchievements.length > 0 && (
        <Card className="p-4 bg-gradient-card border-border/50 shadow-elevated">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            Achievements Unlocked
          </h3>
          <div className="flex flex-wrap gap-2">
            {unlockedAchievements.map((achievement) => (
              <Badge
                key={achievement.label}
                variant="secondary"
                className="px-3 py-1 bg-primary/10 border-primary/20 text-foreground"
              >
                {achievement.icon} {achievement.label}
              </Badge>
            ))}
          </div>
          {nextAchievement && (
            <p className="text-xs text-muted-foreground mt-3">
              Next: {nextAchievement.icon} {nextAchievement.label} (
              {nextAchievement.type === "total"
                ? nextAchievement.points - totalPoints
                : progress.find((p) =>
                    p.category
                      .toLowerCase()
                      .includes(nextAchievement.label.split(" ")[0].toLowerCase())
                  )!.points - nextAchievement.points}{" "}
              XP to go)
            </p>
          )}
        </Card>
      )}

      {/* Radar Chart */}
      <Card className="p-6 bg-gradient-card border-border/50 shadow-elevated">
        <div className="text-center mb-4">
          <h2 className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Your Life Stats
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Complete tasks to level up each dimension
          </p>
        </div>

        <ResponsiveContainer width="100%" height={400}>
          <RadarChart data={chartData}>
            <defs>
              <radialGradient id="radarGradient" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor={baseColor} stopOpacity={0.1} />
                <stop offset="70%" stopColor={baseColor} stopOpacity={0.4} />
                <stop offset="100%" stopColor={baseColor} stopOpacity={0.8} />
              </radialGradient>
            </defs>
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis
              dataKey="category"
              tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
            />
            <PolarRadiusAxis angle={90} domain={[0, maxPoints]} tick={false} />
            <Radar
              name="Progress"
              dataKey="points"
              stroke={baseColor}
              fill="url(#radarGradient)"
              fillOpacity={1}
              strokeWidth={2}
              isAnimationActive={true}
              animationDuration={900}
              animationEasing="ease-out"
            />
          </RadarChart>
        </ResponsiveContainer>

        {/* Legend */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
          {progress.map((p) => (
            <div
              key={p.category}
              className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card/50"
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full animate-pulse"
                  style={{ backgroundColor: categoryColors[p.category] }}
                />
                <span className="text-xs text-foreground font-medium">
                  {p.category}
                </span>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-foreground">
                  {p.points} XP
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Level {getLevel(p)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
