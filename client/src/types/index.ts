export type Priority = 'LOW' | 'MEDIUM' | 'URGENT';
export type Status = 'PENDING' | 'COMPLETED';

export interface Category {
  id: string;
  name: string;
  color: string;
  _count?: { tasks: number };
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  _count?: { tasks: number };
}

export interface TaskTag {
  tag: Tag;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority: Priority;
  status: Status;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  categoryId?: string;
  category?: Category;
  tags: TaskTag[];
}

export interface DashboardStats {
  total: number;
  completedToday: number;
  overdue: number;
  urgent: number;
  completedTotal: number;
  recentTasks: Task[];
}
