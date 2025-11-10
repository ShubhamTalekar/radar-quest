import { TaskCategory } from "@/types/task";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TaskFiltersProps {
  selectedCategory: TaskCategory | "All";
  onCategoryChange: (category: TaskCategory | "All") => void;
}

const categories: Array<TaskCategory | "All"> = [
  "All",
  "Physical",
  "Intellect",
  "Discipline",
  "Mental",
  "Ambition",
  "Social",
];

export const TaskFilters = ({ selectedCategory, onCategoryChange }: TaskFiltersProps) => {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((category) => (
        <Button
          key={category}
          variant={selectedCategory === category ? "default" : "outline"}
          size="sm"
          onClick={() => onCategoryChange(category)}
          className={cn(
            "transition-all",
            selectedCategory === category && "bg-gradient-primary shadow-glow"
          )}
        >
          {category}
        </Button>
      ))}
    </div>
  );
};
