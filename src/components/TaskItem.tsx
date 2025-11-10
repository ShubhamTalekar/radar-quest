import React from "react";
import { Task } from "@/types/task";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, RefreshCw, GripVertical, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface TaskItemProps {
  task: Task;
  onToggle: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onEdit: (taskId: string) => void;
}

// Priority colors
const priorityColors = {
  Low: "bg-secondary text-secondary-foreground",
  Medium: "bg-category-ambition/20 text-category-ambition border-category-ambition/50",
  High: "bg-destructive/20 text-destructive border-destructive/50",
};

// Category colors for the left border
const categoryBorderColors: Record<string, string> = {
  Physical: "border-l-category-physical",
  Intellect: "border-l-category-intellect",
  Discipline: "border-l-category-discipline",
  Mental: "border-l-category-mental",
  Ambition: "border-l-category-ambition",
  Social: "border-l-category-social",
};

export const TaskItem = React.memo(({ task, onToggle, onDelete, onEdit }: TaskItemProps) => {
  return (
    <BaseTaskItem task={task} onToggle={onToggle} onDelete={onDelete} onEdit={onEdit} />
  );
});

export const SortableTaskItem = React.memo(({ task, onToggle, onDelete, onEdit }: TaskItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <BaseTaskItem
        task={task}
        onToggle={onToggle}
        onDelete={onDelete}
        onEdit={onEdit}
        dragHandle={
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 text-muted-foreground cursor-grab active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </Button>
        }
      />
    </div>
  );
});

interface BaseTaskItemProps extends TaskItemProps {
  dragHandle?: React.ReactNode;
}

const BaseTaskItem = React.memo(({ task, onToggle, onDelete, onEdit, dragHandle }: BaseTaskItemProps) => {
  return (
    <Card 
      className={cn(
        "p-4 border-l-4 transition-all hover:shadow-md",
        categoryBorderColors[task.category],
        task.completed && "opacity-60"
      )}
    >
      <div className="flex items-start gap-3">
        {dragHandle}
        
        {/* Checkbox for task completion */}
        <Checkbox
          checked={task.completed}
          onCheckedChange={() => onToggle(task.id)}
          className="mt-1"
        />

        {/* Task content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 
              className={cn(
                "font-medium text-foreground break-words",
                task.completed && "line-through text-muted-foreground"
              )}
            >
              {task.title}
            </h3>
            
            <div className="flex items-center shrink-0">
              {/* Edit button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onEdit(task.id)}
                className="h-8 w-8 text-muted-foreground hover:text-primary"
              >
                <Pencil className="h-4 w-4" />
              </Button>
              
              {/* Delete button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDelete(task.id)}
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Task metadata */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <Badge variant="outline" className="text-xs">
              {task.category}
            </Badge>
            <Badge className={cn("text-xs border", priorityColors[task.priority])}>
              {task.priority}
            </Badge>
            {task.dailyRepeat && (
              <Badge variant="secondary" className="text-xs flex items-center gap-1">
                <RefreshCw className="h-3 w-3" />
                Daily
              </Badge>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
});