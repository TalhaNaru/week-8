import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TasksService } from '../src/tasks/tasks.service.js';
import { Task } from '../src/entities/Task.js';
import { Tag } from '../src/entities/Tag.js';
import { ProjectsService } from '../src/projects/projects.service.js';
import { UsersService } from '../src/users/users.service.js';

describe('TasksService.create', () => {
  let service: TasksService;

  const taskRepo = { create: vi.fn(), save: vi.fn(), findOne: vi.fn() };
  const tagRepo = { findBy: vi.fn() };
  const projectsService = { findOne: vi.fn() };
  const usersService = { findOne: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getRepositoryToken(Task), useValue: taskRepo },
        { provide: getRepositoryToken(Tag), useValue: tagRepo },
        { provide: ProjectsService, useValue: projectsService },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();
    service = moduleRef.get(TasksService);
  });

  it('saves the task when the project exists', async () => {
    projectsService.findOne.mockResolvedValue({ id: 1 });
    taskRepo.create.mockReturnValue({ title: 'Write report' });
    taskRepo.save.mockResolvedValue({ id: 10, title: 'Write report' });
    taskRepo.findOne.mockResolvedValue({ id: 10, title: 'Write report' });

    const result = await service.create({
      title: 'Write report',
      priority: 3,
      projectId: 1,
    });

    expect(taskRepo.save).toHaveBeenCalledOnce();
    expect(result).toMatchObject({ id: 10 });
  });

  it('throws 404 and saves nothing when the project is missing', async () => {
    projectsService.findOne.mockRejectedValue(new NotFoundException());

    await expect(
      service.create({ title: 'Write report', priority: 3, projectId: 9999 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(taskRepo.save).not.toHaveBeenCalled();
  });
});
