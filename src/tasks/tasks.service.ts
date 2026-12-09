import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Tag } from '../entities/Tag.js';
import { Task, TaskStatus } from '../entities/Task.js';
import { ProjectsService } from '../projects/projects.service.js';
import { UsersService } from '../users/users.service.js';
import type { CreateTaskInput, UpdateTaskInput } from './tasks.types.js';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,
    @InjectRepository(Tag)
    private readonly tagsRepository: Repository<Tag>,
    private readonly projectsService: ProjectsService,
    private readonly usersService: UsersService,
  ) {}

  findAll(status?: string): Promise<Task[]> {
    return this.tasksRepository.find({
      where: status === undefined ? {} : { status: status as TaskStatus },
      order: { id: 'ASC' },
    });
  }

  async summary(): Promise<Record<string, number>> {
    const rows = await this.tasksRepository
      .createQueryBuilder('t')
      .select('t.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('t.status')
      .getRawMany<{ status: string; count: string }>();

    return Object.fromEntries(
      rows.map((row) => [row.status, Number(row.count)]),
    );
  }

  async findOne(id: number): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: { project: true, assignee: true, tags: true },
    });
    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }
    return task;
  }

  async create(input: CreateTaskInput): Promise<Task> {
    const project = await this.projectsService.findOne(input.projectId);
    const assignee =
      input.assigneeId === undefined
        ? null
        : await this.usersService.findOne(input.assigneeId);
    const tags = await this.findTags(input.tagIds);

    const task = this.tasksRepository.create({
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? TaskStatus.TODO,
      priority: input.priority ?? null,
      project,
      assignee,
      tags,
    });
    const saved = await this.tasksRepository.save(task);
    return this.findOne(saved.id);
  }

  async update(id: number, input: UpdateTaskInput): Promise<Task> {
    const task = await this.findOne(id);

    if (input.title !== undefined) task.title = input.title;
    if (input.description !== undefined) task.description = input.description;
    if (input.status !== undefined) task.status = input.status;
    if (input.priority !== undefined) task.priority = input.priority;
    if (input.projectId !== undefined) {
      task.project = await this.projectsService.findOne(input.projectId);
    }
    if (input.assigneeId !== undefined) {
      task.assignee = await this.usersService.findOne(input.assigneeId);
    }
    if (input.tagIds !== undefined) {
      task.tags = await this.findTags(input.tagIds);
    }

    await this.tasksRepository.save(task);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const result = await this.tasksRepository.delete({ id });
    if (!result.affected) {
      throw new NotFoundException(`Task ${id} not found`);
    }
  }

  private async findTags(tagIds?: number[]): Promise<Tag[]> {
    if (tagIds === undefined || tagIds.length === 0) {
      return [];
    }
    const tags = await this.tagsRepository.findBy({ id: In(tagIds) });
    const missing = tagIds.filter((id) => !tags.some((tag) => tag.id === id));
    if (missing.length > 0) {
      throw new NotFoundException(`Tags not found: ${missing.join(', ')}`);
    }
    return tags;
  }
}
