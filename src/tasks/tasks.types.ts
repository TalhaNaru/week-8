import type { TaskStatus } from '../entities/Task.js';

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: number;
  projectId: number;
  assigneeId?: number;
  tagIds?: number[];
}

export type UpdateTaskInput = Partial<CreateTaskInput>;
