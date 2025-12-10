import React, { useState, useEffect, useMemo } from 'react';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Column } from './components/Column';
import { TaskModal } from './components/TaskModal';
import { TaskCard } from './components/TaskCard';
import { Task, Status, Priority, ColumnType, TaskFormData } from './types';
import { Search, Moon, Sun, Filter, PlusCircle, Layout, PieChart, CheckCircle2, ListTodo } from 'lucide-react';

const COLUMNS: ColumnType[] = [
  { id: Status.TODO, title: 'To Do' },
  { id: Status.IN_PROGRESS, title: 'In Progress' },
  { id: Status.DONE, title: 'Done' },
];

const INITIAL_TASKS: Task[] = [
  {
    id: '1',
    title: 'Research Competitors',
    description: 'Analyze top 3 competitors features and pricing models.',
    status: Status.TODO,
    priority: Priority.HIGH,
    createdAt: Date.now(),
    deadline: new Date(Date.now() + 86400000 * 2).toISOString(),
    assignee: 'Alex',
    tags: ['Strategy', 'Market'],
    subtasks: [
        { id: 's1', title: 'List competitors', completed: true },
        { id: 's2', title: 'Analyze pricing', completed: false }
    ]
  },
  {
    id: '2',
    title: 'Design System',
    description: 'Create color palette and typography scale.',
    status: Status.IN_PROGRESS,
    priority: Priority.MEDIUM,
    createdAt: Date.now(),
    tags: ['Design', 'UI'],
    subtasks: []
  }
];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('kanban-tasks');
    return saved ? JSON.parse(saved) : INITIAL_TASKS;
  });

  const [activeId, setActiveId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>(undefined);
  const [addingToStatus, setAddingToStatus] = useState<Status>(Status.TODO);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<Priority | 'ALL'>('ALL');
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
           (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    localStorage.setItem('kanban-tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            task.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            task.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesPriority = filterPriority === 'ALL' || task.priority === filterPriority;
      return matchesSearch && matchesPriority;
    });
  }, [tasks, searchQuery, filterPriority]);

  // Statistics
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === Status.DONE).length;
    const highPriority = tasks.filter(t => t.priority === Priority.HIGH).length;
    return { total, completed, highPriority };
  }, [tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveTask = active.data.current?.type !== 'Column';
    const isOverTask = over.data.current?.task;

    if (!isActiveTask) return;

    // Dropping over a Task
    if (isActiveTask && isOverTask) {
      setTasks((tasks) => {
        const activeIndex = tasks.findIndex((t) => t.id === activeId);
        const overIndex = tasks.findIndex((t) => t.id === overId);

        if (tasks[activeIndex].status !== tasks[overIndex].status) {
          const newTasks = [...tasks];
          newTasks[activeIndex] = {
            ...newTasks[activeIndex],
            status: tasks[overIndex].status
          };
          return arrayMove(newTasks, activeIndex, overIndex);
        }

        return arrayMove(tasks, activeIndex, overIndex);
      });
    }

    // Dropping over a Column
    const isOverColumn = COLUMNS.some(col => col.id === overId);
    if (isActiveTask && isOverColumn) {
       setTasks((tasks) => {
        const activeIndex = tasks.findIndex((t) => t.id === activeId);
        const newStatus = overId as Status;
        
        if (tasks[activeIndex].status !== newStatus) {
            const newTasks = [...tasks];
            newTasks[activeIndex] = {
                ...newTasks[activeIndex],
                status: newStatus
            };
            return arrayMove(newTasks, activeIndex, activeIndex); 
        }
        return tasks;
       });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
  };

  const handleAddTask = (status: Status = Status.TODO) => {
    setEditingTask(undefined);
    setAddingToStatus(status);
    setIsModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setAddingToStatus(task.status);
    setIsModalOpen(true);
  };

  const handleDeleteTask = (id: string) => {
    if (confirm('Are you sure you want to delete this task?')) {
      setTasks(tasks.filter(t => t.id !== id));
    }
  };

  const handleModalSubmit = (data: TaskFormData) => {
    if (editingTask) {
      setTasks(tasks.map(t => t.id === editingTask.id ? { ...t, ...data } : t));
    } else {
      const newTask: Task = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        ...data,
      };
      setTasks([...tasks, newTask]);
    }
    setIsModalOpen(false);
  };

  const activeTask = tasks.find(t => t.id === activeId);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-lg shadow-lg shadow-blue-500/20">
              <Layout className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
              KanbanFlow
            </h1>
          </div>

          <div className="hidden md:flex items-center gap-6">
              {/* Analytics Pill */}
              <div className="flex items-center bg-gray-50 dark:bg-gray-700/50 rounded-full px-4 py-1.5 border border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-2 pr-4 border-r border-gray-200 dark:border-gray-600">
                      <ListTodo size={14} className="text-blue-500"/>
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-300"><strong className="text-gray-900 dark:text-white">{stats.total}</strong> Tasks</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 border-r border-gray-200 dark:border-gray-600">
                      <CheckCircle2 size={14} className="text-green-500"/>
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-300"><strong className="text-gray-900 dark:text-white">{stats.completed}</strong> Done</span>
                  </div>
                  <div className="flex items-center gap-2 pl-4">
                      <PieChart size={14} className="text-orange-500"/>
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-300"><strong className="text-gray-900 dark:text-white">{stats.highPriority}</strong> High Pri</span>
                  </div>
              </div>

            <div className="h-6 w-px bg-gray-200 dark:bg-gray-700"></div>

            <div className="flex items-center gap-3">
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 group-focus-within:text-blue-500 transition-colors" />
                    <input 
                        type="text"
                        placeholder="Search tasks or tags..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-64 pl-9 pr-4 py-2 bg-gray-100 dark:bg-gray-700/50 border border-transparent focus:bg-white dark:focus:bg-gray-700 focus:border-blue-500 rounded-lg text-sm outline-none transition-all"
                    />
                </div>
                
                <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><Filter size={14}/></div>
                    <select 
                        value={filterPriority}
                        onChange={(e) => setFilterPriority(e.target.value as Priority | 'ALL')}
                        className="pl-9 pr-8 py-2 bg-gray-100 dark:bg-gray-700/50 hover:bg-gray-200 dark:hover:bg-gray-700 border border-transparent rounded-lg text-sm appearance-none outline-none cursor-pointer transition-colors"
                    >
                        <option value="ALL">All Priorities</option>
                        <option value={Priority.HIGH}>High</option>
                        <option value={Priority.MEDIUM}>Medium</option>
                        <option value={Priority.LOW}>Low</option>
                    </select>
                </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button 
              onClick={() => handleAddTask(Status.TODO)}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-500/20 active:scale-95 transform"
            >
              <PlusCircle size={18} />
              New Task
            </button>
          </div>
        </div>
      </header>
      
      {/* Mobile Search - Visible only on small screens */}
      <div className="md:hidden p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 space-y-3">
        <input 
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm outline-none"
        />
        <div className="flex gap-2 text-xs text-gray-500 dark:text-gray-400 justify-around">
            <span><strong>{stats.total}</strong> Tasks</span>
            <span><strong>{stats.completed}</strong> Completed</span>
        </div>
      </div>

      {/* Board */}
      <main className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="h-full min-w-max p-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className="flex gap-8 h-full">
              {COLUMNS.map((col) => (
                <Column
                  key={col.id}
                  column={col}
                  tasks={filteredTasks.filter((t) => t.status === col.id)}
                  onAddTask={handleAddTask}
                  onDeleteTask={handleDeleteTask}
                  onEditTask={handleEditTask}
                />
              ))}
            </div>

            <DragOverlay>
              {activeTask ? (
                <div className="transform rotate-3 cursor-grabbing w-[320px]">
                  <TaskCard task={activeTask} onDelete={()=>{}} onEdit={()=>{}} />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      </main>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        initialData={editingTask}
        defaultStatus={addingToStatus}
      />
    </div>
  );
}