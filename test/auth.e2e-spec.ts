import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('POST /auth/login (e2e)', () => {
  let app: INestApplication;
  const email = `e2e-${Date.now()}@example.com`;
  const password = 'throwaway123';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, name: 'E2E User', password })
      .expect(201);
  });

  afterAll(async () => {
    await app
      .get(DataSource)
      .query('DELETE FROM users WHERE email = $1', [email]);
    await app.close();
  });

  it('returns a token with the right subject and email', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    const payload = JSON.parse(
      Buffer.from(res.body.accessToken.split('.')[1], 'base64url').toString(),
    );
    expect(payload.email).toBe(email);
    expect(payload.sub).toBeDefined();
  });

  it('answers 401 for a wrong password', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'wrongpass1' })
      .expect(401);
    expect(res.body).toHaveProperty('statusCode', 401);
  });
});
