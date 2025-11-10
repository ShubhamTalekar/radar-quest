
import { useState, useEffect } from "react";
import { Task, TaskCategory, TaskPriority } from "@/types/task";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

interface AddTaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTask: (task: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt" | "points" | "position">) => void;
  onUpdateTask?: (task: Task) => void;
  taskToEdit?: Task | null;
}

const categories: TaskCategory[] = [
  "Physical",
  "Intellect",
  "Discipline",
  "Mental",
  "Ambition",
  "Social",
];

const priorities: TaskPriority[] = ["Low", "Medium", "High"];

export const AddTaskDialog = ({ isOpen, onClose, onAddTask, onUpdateTask, taskToEdit }: AddTaskDialogProps) => {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<TaskCategory>("Physical");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [dailyRepeat, setDailyRepeat] = useState(false);

  const isEditMode = !!taskToEdit;

  useEffect(() => {
    if (isEditMode && taskToEdit) {
      setTitle(taskToEdit.title);
      setCategory(taskToEdit.category);
      setPriority(taskToEdit.priority);
      setDailyRepeat(taskToEdit.dailyRepeat || false);
    } else {
      // Reset form when opening for a new task or when dialog closes
      setTitle("");
      setCategory("Physical");
      setPriority("Medium");
      setDailyRepeat(false);
    }
  }, [taskToEdit, isEditMode, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (isEditMode && taskToEdit && onUpdateTask) {
      onUpdateTask({
        ...taskToEdit,
        title: title.trim(),
        category,
        priority,
        dailyRepeat,
      });
    } else {
      onAddTask({
        title: title.trim(),
        category,
        priority,
        completed: false,
        dailyRepeat,
      });
    }
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">{isEditMode ? "Edit Task" : "Create New Task"}</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {isEditMode ? "Update the details of your task." : "Add a task to track your progress across life dimensions"}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {/* Task title input */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-foreground">Task Title</Label>
            <Input
              id="title"
              placeholder="e.g., Morning workout, Read 20 pages..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-secondary border-border text-foreground"
              required
            />
          </div>

          {/* Category selection */}
          <div className="space-y-2">
            <Label htmlFor="category" className="text-foreground">Category</Label>
            <Select value={category} onValueChange={(value) => setCategory(value as TaskCategory)}>
              <SelectTrigger className="bg-secondary border-border text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-foreground">
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Priority selection */}
          <div className="space-y-2">
            <Label htmlFor="priority" className="text-foreground">Priority</Label>
            <Select value={priority} onValueChange={(value) => setPriority(value as TaskPriority)}>
              <SelectTrigger className="bg-secondary border-border text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {priorities.map((p) => (
                  <SelectItem key={p} value={p} className="text-foreground">
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Daily repeat toggle */}
          <div className="flex items-center justify-between py-2">
            <div className="space-y-0.5">
              <Label htmlFor="daily-repeat" className="text-foreground">Daily Repeat</Label>
              <p className="text-sm text-muted-foreground">
                Task resets every day at midnight
              </p>
            </div>
            <Switch
              id="daily-repeat"
              checked={dailyRepeat}
              onCheckedChange={setDailyRepeat}
            />
          </div>

          {/* Submit button */}
          <Button type="submit" className="w-full bg-gradient-primary shadow-glow">
            {isEditMode ? "Save Changes" : "Create Task"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
