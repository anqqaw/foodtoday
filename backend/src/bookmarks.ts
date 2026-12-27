import { Context } from 'koa';
import { prisma } from './prisma';

const parseDinnerId = (ctx: Context): number | null => {
  const dinnerId = Number(ctx.params.dinnerId);
  if (!Number.isInteger(dinnerId)) {
    ctx.status = 400;
    ctx.body = { error: 'Dinner ID must be a number' };
    return null;
  }
  return dinnerId;
};

const respondWithBookmarks = async (ctx: Context) => {
  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: ctx.state.user.id, dinnerId: { not: null } },
    orderBy: { createdAt: 'asc' },
  });

  ctx.status = 200;
  ctx.body = { dinnerIds: bookmarks.map((bookmark) => bookmark.dinnerId) };
};

export const getBookmarks = async (ctx: Context) => {
  try {
    await respondWithBookmarks(ctx);
  } catch (error) {
    console.error('Error fetching bookmarks:', error);
    ctx.status = 500;
    ctx.body = { error: 'Internal server error' };
  }
};

export const addBookmark = async (ctx: Context) => {
  const userId = ctx.state.user.id;
  const dinnerId = parseDinnerId(ctx);
  if (dinnerId === null) return;

  try {
    const dinner = await prisma.dinner.findUnique({ where: { id: dinnerId } });
    if (!dinner) {
      ctx.status = 404;
      ctx.body = { error: 'Dinner not found' };
      return;
    }

    const existing = await prisma.bookmark.findFirst({ where: { userId, dinnerId } });
    if (!existing) {
      await prisma.bookmark.create({ data: { userId, dinnerId } });
    }

    await respondWithBookmarks(ctx);
  } catch (error) {
    console.error('Error adding bookmark:', error);
    ctx.status = 500;
    ctx.body = { error: 'Internal server error' };
  }
};

export const removeBookmark = async (ctx: Context) => {
  const userId = ctx.state.user.id;
  const dinnerId = parseDinnerId(ctx);
  if (dinnerId === null) return;

  try {
    await prisma.bookmark.deleteMany({ where: { userId, dinnerId } });
    await respondWithBookmarks(ctx);
  } catch (error) {
    console.error('Error removing bookmark:', error);
    ctx.status = 500;
    ctx.body = { error: 'Internal server error' };
  }
};
