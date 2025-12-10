export enum Status {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  deadline?: string; // ISO Date string
  createdAt: number;
  assignee?: string;
  tags: string[];
  subtasks: Subtask[];
}

export type TaskFormData = Omit<Task, 'id' | 'createdAt'>;

export interface ColumnType {
  id: Status;
  title: string;
}