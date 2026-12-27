import { Context } from "koa";
import { prisma } from './prisma';

export const getById = async (ctx: Context) => {
  const { id } = ctx.params;

  if (!id) {
    ctx.status = 400;
    ctx.body = { error: "ID parameter is required" };
    return;
  }

  try {
    const dinner = await prisma.dinner.findUnique({
      where: { id: Number(id) }
    });

    if (!dinner) {
      ctx.status = 404;
      ctx.body = { error: "Dinner not found" };
      return;
    }

    ctx.body = dinner;
  } catch (error) {
    console.error("Error fetching dinner details:", error);
    ctx.status = 500;
    ctx.body = { error: "Internal server error" };
  }
};

export const searchDinners = async (ctx: Context) => {
  const { query, maxPrepTime } = ctx.request.query;
  const title = typeof query === "string" ? query.trim() : "";
  const maxMinutes = Number(maxPrepTime);

  try {
    const dinners = await prisma.dinner.findMany({
      where: {
        ...(title && { title: { contains: title, mode: "insensitive" as const } }),
        ...(maxMinutes > 0 && { preparationTime: { lte: maxMinutes } }),
      },
      orderBy: { title: "asc" },
    });

    ctx.body = { dinners };
  } catch (error) {
    console.error("Error searching for dinners:", error);
    ctx.status = 500;
    ctx.body = { error: "Internal server error." };
  }
};

// `exclude` is a comma separated list of dinner ids the user has just seen.
const parseExcludedIds = (exclude: unknown): number[] =>
  typeof exclude === "string"
    ? exclude.split(",").filter(Boolean).map(Number).filter(Number.isInteger)
    : [];

export const getRandom = async (ctx: Context) => {
  try {
    let where = { id: { notIn: parseExcludedIds(ctx.request.query.exclude) } };
    let count = await prisma.dinner.count({ where });

    if (count === 0) {
      // Everything has been seen: start over with the full selection
      where = { id: { notIn: [] } };
      count = await prisma.dinner.count();
    }

    if (count === 0) {
      ctx.status = 404;
      ctx.body = { error: "No dinners available" };
      return;
    }

    const randomIndex = Math.floor(Math.random() * count);
    const randomDinner = await prisma.dinner.findMany({
      where,
      orderBy: { id: "asc" },
      skip: randomIndex,
      take: 1,
    });

    if (randomDinner.length > 0) {
      ctx.body = { dinner: randomDinner[0] };
    } else {
      ctx.status = 404;
      ctx.body = { error: "Random dinner not found" };
    }
  } catch (error) {
    console.error("Error fetching random dinner:", error);
    ctx.status = 500;
    ctx.body = { error: "Internal server error" };
  }
};

// Scales a quantity and formats it the Finnish way, e.g. 1.5 -> "1,5"
const formatQty = (qty: unknown, scale: number): string => {
  if (typeof qty !== "number") return qty ? String(qty) : "";
  return String(Math.round(qty * scale * 100) / 100).replace(".", ",");
};

export const addToShoppingList = async (ctx: Context) => {
  const { id } = ctx.params;
  const { user } = ctx.state;

  if (!id) {
    ctx.status = 400;
    ctx.body = { error: 'ID parameter is required' };
    return;
  }

  const idNumber = Number(id);
  if (isNaN(idNumber)) {
    ctx.status = 400;
    ctx.body = { error: 'ID must be a number' };
    return;
  }

  try {
    const dinner = await prisma.dinner.findUnique({
      where: { id: idNumber },
    });

    if (!dinner) {
      ctx.status = 404;
      ctx.body = { error: 'Dinner not found' };
      return;
    }

    if (!Array.isArray(dinner.shoppingList)) {
      ctx.status = 400;
      ctx.body = { error: 'Dinner does not contain a valid shopping list' };
      return;
    }

    const serves = Number(ctx.request.query.serves);
    const scale = serves > 0 && dinner.serves > 0 ? serves / dinner.serves : 1;
    let added = 0;

    for (const item of dinner.shoppingList as any[]) {
      if (!item || typeof item !== 'object' || !item.name) {
        continue;
      }

      const title =
        item.qty && item.unit
          ? `${formatQty(item.qty, scale)} ${item.unit} ${item.name}`
          : item.name;

      await prisma.shoppingListItem.create({
        data: {
          title,
          completed: false,
          userId: user.id,
        },
      });
      added += 1;
    }

    const shoppingList = await prisma.shoppingListItem.findMany({
      where: { userId: user.id },
      orderBy: { id: 'asc' },
    });

    ctx.status = 200;
    ctx.body = {
      message: 'Dinner added to shopping list',
      added,
      shoppingList,
    };
  } catch (error) {
    console.error('Error adding dinner to shopping list:', error);
    ctx.status = 500;
    ctx.body = { error: 'Internal server error' };
  }
};
