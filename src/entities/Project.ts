import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Task } from './Task.js';
import { User } from './User.js';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text' })
  name!: string;

  @ManyToOne(() => User, (user) => user.projects, { nullable: false })
  @JoinColumn({ name: 'owner_id' })
  owner!: Relation<User>;

  @OneToMany(() => Task, (task) => task.project)
  tasks!: Task[];

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;
}
