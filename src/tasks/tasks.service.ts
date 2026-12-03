import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateTaskInput,
  Task,
  TaskStatus,
  UpdateTaskInput,
} from './tasks.types.js';

@Injectable()
export class TasksService {
  private tasks: Task[] = [
    {
      id: 1,
      title: 'Design homepage mockup',
      description: null,
      status: 'done',
      priority: 3,
    },
    {
      id: 2,
      title: 'Build login screen',
      description: null,
      status: 'in_progress',
      priority: 2,
    },
    {
      id: 3,
      title: 'Write API docs',
      description: null,
      status: 'todo',
      priority: 4,
    },
  ];
  private nextId = 4;

  findAll(status?: string): Task[] {
    if (status === undefined) {
      return this.tasks;
    }
    return this.tasks.filter((task) => task.status === status);
  }

  summary(): Record<TaskStatus, number> {
    return {
      todo: this.tasks.filter((task) => task.status === 'todo').length,
      in_progress: this.tasks.filter((task) => task.status === 'in_progress')
        .length,
      done: this.tasks.filter((task) => task.status === 'done').length,
    };
  }

  findOne(id: number): Task {
    const task = this.tasks.find((item) => item.id === id);
    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }
    return task;
  }

  create(input: CreateTaskInput): Task {
    const task: Task = {
      id: this.nextId++,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? 'todo',
      priority: input.priority ?? null,
    };
    this.tasks = [...this.tasks, task];
    return task;
  }

  update(id: number, input: UpdateTaskInput): Task {
    const existing = this.findOne(id);
    const updated: Task = {
      ...existing,
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      status: input.status ?? existing.status,
      priority: input.priority ?? existing.priority,
    };
    this.tasks = this.tasks.map((task) => (task.id === id ? updated : task));
    return updated;
  }

  remove(id: number): void {
    this.findOne(id);
    this.tasks = this.tasks.filter((task) => task.id !== id);
  }
}
