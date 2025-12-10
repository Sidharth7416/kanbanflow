import React, { useState, useEffect } from 'react';
import { Task, TaskFormData, Priority, Status, Subtask } from '../types';
import { X, Sparkles, Loader2, Plus, Trash, Check } from 'lucide-react';
import { generateTaskDescription, suggestSubtasks } from '../services/geminiService';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: TaskFormData) => void;
  initialData?: Task;
  defaultStatus?: Status;
}

export const TaskModal: React.FC<TaskModalProps> = ({ isOpen, onClose, onSubmit, initialData, defaultStatus }) => {
  const [formData, setFormData] = useState<TaskFormData>({
    title: '',
    description: '',
    priority: Priority.MEDIUM,
    status: defaultStatus || Status.TODO,
    deadline: '',
    assignee: '',
    tags: [],
    subtasks: []
  });

  const [tagInput, setTagInput] = useState('');
  const [subtaskInput, setSubtaskInput] = useState('');
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
  const [isGeneratingSubtasks, setIsGeneratingSubtasks] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'subtasks'>('details');

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title,
        description: initialData.description,
        priority: initialData.priority,
        status: initialData.status,
        deadline: initialData.deadline || '',
        assignee: initialData.assignee || '',
        tags: initialData.tags || [],
        subtasks: initialData.subtasks || []
      });
    } else {
      setFormData({
        title: '',
        description: '',
        priority: Priority.MEDIUM,
        status: defaultStatus || Status.TODO,
        deadline: '',
        assignee: '',
        tags: [],
        subtasks: []
      });
    }
    setActiveTab('details');
  }, [initialData, defaultStatus, isOpen]);

  const handleGenerateDescription = async () => {
    if (!formData.title) return;
    setIsGeneratingDesc(true);
    const desc = await generateTaskDescription(formData.title, formData.description);
    setFormData(prev => ({ ...prev, description: desc }));
    setIsGeneratingDesc(false);
  };

  const handleGenerateSubtasks = async () => {
    if (!formData.title) return;
    setIsGeneratingSubtasks(true);
    const suggestions = await suggestSubtasks(formData.title, formData.description);
    
    const newSubtasks: Subtask[] = suggestions.map(s => ({
        id: crypto.randomUUID(),
        title: s,
        completed: false
    }));

    setFormData(prev => ({ 
        ...prev, 
        subtasks: [...prev.subtasks, ...newSubtasks] 
    }));
    setIsGeneratingSubtasks(false);
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, tagInput.trim()] }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tagToRemove) }));
  };

  const addSubtask = () => {
    if (subtaskInput.trim()) {
      setFormData(prev => ({
        ...prev,
        subtasks: [...prev.subtasks, { id: crypto.randomUUID(), title: subtaskInput.trim(), completed: false }]
      }));
      setSubtaskInput('');
    }
  };

  const toggleSubtask = (id: string) => {
      setFormData(prev => ({
          ...prev,
          subtasks: prev.subtasks.map(s => s.id === id ? { ...s, completed: !s.completed } : s)
      }));
  };

  const deleteSubtask = (id: string) => {
      setFormData(prev => ({
          ...prev,
          subtasks: prev.subtasks.filter(s => s.id !== id)
      }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
          <div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                {initialData ? 'Edit Task' : 'New Task'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {initialData ? 'Update your task details and subtasks' : 'Fill in the details to create a new task'}
              </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 dark:border-gray-700 px-6">
            <button 
                onClick={() => setActiveTab('details')}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'details' ? 'border-blue-500 text-blue-600 dark:text-blue-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
            >
                Details
            </button>
            <button 
                onClick={() => setActiveTab('subtasks')}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'subtasks' ? 'border-blue-500 text-blue-600 dark:text-blue-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
            >
                Checklist
                <span className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full text-xs">
                    {formData.subtasks.length}
                </span>
            </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          <form id="taskForm" onSubmit={(e) => { e.preventDefault(); onSubmit(formData); }} className="space-y-6">
            
            {/* Details Tab */}
            {activeTab === 'details' && (
                <div className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
                        <input
                        type="text"
                        required
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        placeholder="What needs to be done?"
                        />
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                        <button
                            type="button"
                            onClick={handleGenerateDescription}
                            disabled={!formData.title || isGeneratingDesc}
                            className="flex items-center gap-1.5 text-xs font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 bg-purple-50 dark:bg-purple-900/20 px-2 py-1 rounded-md transition-colors disabled:opacity-50"
                        >
                            {isGeneratingDesc ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                            AI Enhance
                        </button>
                        </div>
                        <textarea
                        rows={4}
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                        placeholder="Add detailed instructions..."
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                        <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
                        <select
                            value={formData.priority}
                            onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value={Priority.LOW}>Low Priority</option>
                            <option value={Priority.MEDIUM}>Medium Priority</option>
                            <option value={Priority.HIGH}>High Priority</option>
                        </select>
                        </div>
                        <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                        <select
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value as Status })}
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value={Status.TODO}>To Do</option>
                            <option value={Status.IN_PROGRESS}>In Progress</option>
                            <option value={Status.DONE}>Done</option>
                        </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Deadline</label>
                            <input
                            type="date"
                            value={formData.deadline}
                            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assignee</label>
                            <input
                            type="text"
                            value={formData.assignee}
                            onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                            placeholder="Who is doing this?"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                    </div>

                    {/* Tags */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tags</label>
                        <div className="flex gap-2 mb-2 flex-wrap">
                            {formData.tags.map(tag => (
                                <span key={tag} className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-sm text-gray-700 dark:text-gray-300">
                                    {tag}
                                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-500"><X size={12}/></button>
                                </span>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                                placeholder="Add a tag..."
                                className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700/50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button type="button" onClick={addTag} className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors">Add</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Subtasks Tab */}
            {activeTab === 'subtasks' && (
                <div className="space-y-4">
                     <div className="flex justify-between items-center bg-purple-50 dark:bg-purple-900/10 p-4 rounded-xl border border-purple-100 dark:border-purple-900/30">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-100 dark:bg-purple-900/40 rounded-lg text-purple-600 dark:text-purple-400">
                                <Sparkles size={18} />
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">AI Breakdown</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Autogenerate steps based on title</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleGenerateSubtasks}
                            disabled={!formData.title || isGeneratingSubtasks}
                            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
                        >
                            {isGeneratingSubtasks ? <Loader2 size={12} className="animate-spin" /> : 'Generate Steps'}
                        </button>
                     </div>

                    <div className="flex gap-2">
                         <input
                            type="text"
                            value={subtaskInput}
                            onChange={(e) => setSubtaskInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubtask())}
                            placeholder="Add a new subtask..."
                            className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700/50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button type="button" onClick={addSubtask} className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                            <Plus size={20} />
                        </button>
                    </div>

                    <div className="space-y-2 mt-4 max-h-[300px] overflow-y-auto pr-2">
                        {formData.subtasks.length === 0 && (
                            <div className="text-center py-8 text-gray-400 text-sm">
                                No subtasks yet. Add one manually or use AI.
                            </div>
                        )}
                        {formData.subtasks.map((subtask) => (
                            <div key={subtask.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg group border border-transparent hover:border-gray-200 dark:hover:border-gray-600 transition-all">
                                <button
                                    type="button"
                                    onClick={() => toggleSubtask(subtask.id)}
                                    className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${subtask.completed ? 'bg-green-500 border-green-500 text-white' : 'border-gray-400 text-transparent hover:border-gray-600'}`}
                                >
                                    <Check size={12} strokeWidth={3} />
                                </button>
                                <span className={`flex-1 text-sm ${subtask.completed ? 'text-gray-400 line-through' : 'text-gray-700 dark:text-gray-200'}`}>
                                    {subtask.title}
                                </span>
                                <button 
                                    type="button" 
                                    onClick={() => deleteSubtask(subtask.id)}
                                    className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-all"
                                >
                                    <Trash size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-b-2xl flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 border border-transparent hover:border-gray-200 dark:hover:border-gray-600 rounded-xl transition-all"
          >
            Cancel
          </button>
          <button
            form="taskForm"
            type="submit"
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-all shadow-lg shadow-blue-500/30 hover:shadow-blue-500/40 transform hover:-translate-y-0.5"
          >
            {initialData ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </div>
    </div>
  );
};