import createError from "http-errors";
import { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../db/prisma.ts";
import { applyCompletionRule } from "./completion-rule.ts";
import type {
  CreateMediaInput,
  MediaSortField,
  MediaStatusValue,
  MediaTypeValue,
  SortOrder,
  UpdateMediaInput,
} from "./media.schema.ts";

const MEDIA_NOT_FOUND = "Media item not found";

const mediaSelect = {
  id: true,
  title: true,
  type: true,
  status: true,
  rating: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MediaItemSelect;

export type MediaItem = Prisma.MediaItemGetPayload<{
  select: typeof mediaSelect;
}>;

type ListParams = {
  status?: MediaStatusValue;
  types?: MediaTypeValue[];
  sort?: MediaSortField;
  order?: SortOrder;
  page: number;
  perPage: number;
};

// Ties and unrated items always go newest first, in both directions.
const NEWEST_FIRST = [
  { createdAt: "desc" },
  { id: "desc" },
] satisfies Prisma.MediaItemOrderByWithRelationInput[];

function listOrderBy(
  sort: MediaSortField | undefined,
  order: SortOrder = "desc",
): Prisma.MediaItemOrderByWithRelationInput[] {
  if (sort === "rating") {
    return [{ rating: { sort: order, nulls: "last" } }, ...NEWEST_FIRST];
  }
  return NEWEST_FIRST;
}

type MediaPage = {
  items: MediaItem[];
  types: MediaTypeValue[] | null;
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
};

export async function list(
  userId: number,
  { status, types, sort, order, page, perPage }: ListParams,
): Promise<MediaPage> {
  const where = {
    userId,
    status,
    type: types === undefined ? undefined : { in: types },
  };
  const [items, totalItems] = await Promise.all([
    prisma.mediaItem.findMany({
      where,
      select: mediaSelect,
      orderBy: listOrderBy(sort, order),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.mediaItem.count({ where }),
  ]);
  return {
    items,
    types: types ?? null,
    page,
    perPage,
    totalItems,
    totalPages: Math.ceil(totalItems / perPage),
  };
}

export async function getById(userId: number, id: number): Promise<MediaItem> {
  const item = await prisma.mediaItem.findFirst({
    where: { id, userId },
    select: mediaSelect,
  });
  if (item === null) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
  return item;
}

export async function create(
  userId: number,
  input: CreateMediaInput,
): Promise<MediaItem> {
  const now = new Date();
  const state = applyCompletionRule(null, input, now);
  return prisma.mediaItem.create({
    data: {
      title: input.title,
      type: input.type,
      ...state,
      userId,
      createdAt: now,
    },
    select: mediaSelect,
  });
}

export async function update(
  userId: number,
  id: number,
  input: UpdateMediaInput,
): Promise<MediaItem> {
  const current = await getById(userId, id);
  const state = applyCompletionRule(current, input, new Date());
  try {
    return await prisma.mediaItem.update({
      where: { id, userId },
      data: { title: input.title, type: input.type, ...state },
      select: mediaSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw createError(404, MEDIA_NOT_FOUND);
    }
    throw error;
  }
}

export async function remove(userId: number, id: number): Promise<void> {
  const { count } = await prisma.mediaItem.deleteMany({
    where: { id, userId },
  });
  if (count === 0) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
}
