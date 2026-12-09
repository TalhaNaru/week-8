import 'reflect-metadata';
import 'dotenv/config';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Project } from '../entities/Project.js';
import { Tag } from '../entities/Tag.js';
import { Task } from '../entities/Task.js';
import { User } from '../entities/User.js';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export const databaseOptions: TypeOrmModuleOptions = {
  type: 'postgres',
  host: requireEnv('DB_HOST'),
  port: Number(requireEnv('DB_PORT')),
  username: requireEnv('DB_USER'),
  password: requireEnv('DB_PASSWORD'),
  database: requireEnv('DB_NAME'),
  entities: [User, Project, Task, Tag],
  synchronize: false,
  logging: ['query', 'error'],
};
