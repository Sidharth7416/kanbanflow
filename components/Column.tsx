import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ColumnType, Task } from '../types';
import { TaskCard } from './TaskCard';
import { Plus } from 'lucide-react';

interface ColumnProps {
  column: ColumnType;
  tasks: Task[];
  onAddTask: (status: ColumnType['id']) => void;
  onDeleteTask: (id: string) => void;
  onEditTask: (task: Task) => void;
}

export const Column: React.FC<ColumnProps> = ({ column, tasks, onAddTask, onDeleteTask, onEditTask }) => {
  const { setNodeRef } = useDroppable({
    id: column.id,
  });

  return (
    <div className="flex flex-col h-full w-full min-w-[300px] max-w-sm bg-gray-50 dark:bg-gray-900/50 rounded-xl">
      <div className="flex items-center justify-between p-4 mb-2">
        <div className="flex items-center gap-2">
          <h2 className="font-bold text-gray-700 dark:text-gray-200">{column.title}</h2>
          <span className="bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs px-2 py-1 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={() => onAddTask(column.id)}
          className="p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-lg text-gray-500 transition-colors"
        >
          <Plus size={20} />
        </button>
      </div>

      <div
        ref={setNodeRef}
        className="flex-1 px-4 pb-4 overflow-y-auto overflow-x-hidden no-scrollbar min-h-[150px]"
      >
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard 
              key={task.id} 
              task={task} 
              onDelete={onDeleteTask} 
              onEdit={onEditTask} 
            />
          ))}
        </SortableContext>
        
        {tasks.length === 0 && (
          <div className="h-24 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-xl flex items-center justify-center text-gray-400 text-sm">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
};
