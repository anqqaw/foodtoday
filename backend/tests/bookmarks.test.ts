import request from 'supertest';
import { createApp } from '../src/app';
import * as google from '../src/middlewares/verifyToken';
import { prisma } from '../src/prisma';

jest.mock('../src/middlewares/verifyToken');

const app = createApp();
const server = request(app.callback());

describe('Bookmarks', () => {
  let user: any;
  let otherUser: any;
  let dinner: any;

  beforeEach(async () => {
    user = await prisma.user.create({ data: { email: 'bookmarks@test.com' } });
    otherUser = await prisma.user.create({ data: { email: 'bookmarks-other@test.com' } });
    dinner = await prisma.dinner.create({
      data: { title: 'Dinner', difficulty: 1, preparationTime: 10, totalTime: 20, serves: 4 },
    });

    (google.verifyToken as jest.Mock).mockImplementation(async (ctx: any, next: any) => {
      ctx.state.user = user;
      await next();
    });
  });

  afterEach(async () => {
    await prisma.bookmark.deleteMany();
    await prisma.dinner.deleteMany();
    await prisma.user.deleteMany();
  });

  it('adds a bookmark only once', async () => {
    await server.put(`/api/users/bookmarks/${dinner.id}`);
    const res = await server.put(`/api/users/bookmarks/${dinner.id}`);

    expect(res.status).toBe(200);
    expect(res.body.dinnerIds).toEqual([dinner.id]);
  });

  it('removes only the bookmark of the current user', async () => {
    await prisma.bookmark.createMany({
      data: [
        { userId: user.id, dinnerId: dinner.id },
        { userId: otherUser.id, dinnerId: dinner.id },
      ],
    });

    const res = await server.delete(`/api/users/bookmarks/${dinner.id}`);

    expect(res.status).toBe(200);
    expect(res.body.dinnerIds).toEqual([]);
    expect(await prisma.bookmark.count({ where: { userId: otherUser.id } })).toBe(1);
  });

  it('returns 404 for a missing dinner and 400 for an invalid id', async () => {
    expect((await server.put('/api/users/bookmarks/999999')).status).toBe(404);
    expect((await server.put('/api/users/bookmarks/abc')).status).toBe(400);
  });
});
