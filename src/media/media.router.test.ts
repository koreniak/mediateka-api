import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted by rating", () => {
  // Created in this order, so the newest is "Planned".
  async function createItems(): Promise<void> {
    const items = [
      { title: "Three old", type: "book", status: "completed", rating: 3 },
      { title: "Five", type: "book", status: "completed", rating: 5 },
      { title: "Unrated old", type: "movie", status: "completed" },
      { title: "One", type: "game", status: "completed", rating: 1 },
      { title: "Three new", type: "book", status: "completed", rating: 3 },
      { title: "Planned", type: "series", status: "planned" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  }

  function titles(res: { body: { items: { title: string }[] } }): string[] {
    return res.body.items.map((item) => item.title);
  }

  it("sorts from the highest rating by default, unrated items last", async () => {
    await createItems();

    const res = await agent.get("/media?sort=rating");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual([
      "Five",
      "Three new",
      "Three old",
      "One",
      "Planned",
      "Unrated old",
    ]);
  });

  it("sorts from the lowest rating with order=asc, unrated items last", async () => {
    await createItems();

    const res = await agent.get("/media?sort=rating&order=asc");

    expect(titles(res)).toEqual([
      "One",
      "Three new",
      "Three old",
      "Five",
      "Planned",
      "Unrated old",
    ]);
  });

  it("sorts by rating order=desc the same as without order", async () => {
    await createItems();

    const withOrder = await agent.get("/media?sort=rating&order=desc");
    const withoutOrder = await agent.get("/media?sort=rating");

    expect(titles(withOrder)).toEqual(titles(withoutOrder));
  });

  it("filters, then sorts, then pages, with the same totals", async () => {
    await createItems();

    const sorted = await agent.get(
      "/media?status=completed&sort=rating&page=2&perPage=2",
    );
    const unsorted = await agent.get(
      "/media?status=completed&page=2&perPage=2",
    );

    const totals = { page: 2, perPage: 2, totalItems: 5, totalPages: 3 };
    expect(titles(sorted)).toEqual(["Three old", "One"]);
    expect(sorted.body).toMatchObject(totals);
    expect(unsorted.body).toMatchObject(totals);
  });

  it("returns unrated statuses newest first without an error", async () => {
    await createItems();
    await agent
      .post("/media")
      .send({ title: "Planned new", type: "book", status: "planned" });

    const res = await agent.get("/media?status=planned&sort=rating");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Planned new", "Planned"]);
  });

  it.each(["title", "Rating", ""])(
    "rejects the sort field %j",
    async (sort) => {
      const res = await agent.get(`/media?sort=${sort}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.sort");
    },
  );

  it.each(["sort=rating&order=up", "sort=rating&order=DESC", "order=asc"])(
    "rejects the direction in %j",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.order");
    },
  );

  it("ignores unknown query parameters", async () => {
    await createItems();

    const res = await agent.get("/media?sort=rating&foo=bar");

    expect(res.status).toBe(200);
    expect(titles(res)[0]).toBe("Five");
  });
});

describe("GET /media filtered by type", () => {
  // Created in this order, so the newest is "Hades".
  async function createItems(): Promise<void> {
    const items = [
      { title: "Dune", type: "book", status: "completed", rating: 5 },
      { title: "Emma", type: "book", status: "planned" },
      { title: "Alien", type: "movie", status: "completed", rating: 3 },
      { title: "Dark", type: "series", status: "in_progress" },
      { title: "Hades", type: "game", status: "completed" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  }

  function titles(res: { body: { items: { title: string }[] } }): string[] {
    return res.body.items.map((item) => item.title);
  }

  it("returns only the items of one type", async () => {
    await createItems();

    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Emma", "Dune"]);
    expect(res.body).toMatchObject({
      types: ["book"],
      totalItems: 2,
      totalPages: 1,
    });
  });

  it("returns the items of any of several types", async () => {
    await createItems();

    const res = await agent.get("/media?type=movie&type=book");

    expect(titles(res)).toEqual(["Alien", "Emma", "Dune"]);
    expect(res.body).toHaveProperty("types", ["book", "movie"]);
  });

  it("counts a repeated type once", async () => {
    await createItems();

    const repeated = await agent.get("/media?type=movie&type=book&type=movie");
    const once = await agent.get("/media?type=book&type=movie");

    expect(repeated.status).toBe(200);
    expect(repeated.body).toEqual(once.body);
    expect(repeated.body).toHaveProperty("types", ["book", "movie"]);
  });

  it("returns all types with types null without the filter", async () => {
    await createItems();

    const res = await agent.get("/media");

    expect(titles(res)).toEqual(["Hades", "Dark", "Alien", "Emma", "Dune"]);
    expect(res.body).toHaveProperty("types", null);
  });

  it("returns the same items for all four types as without the filter", async () => {
    await createItems();

    const all = await agent.get(
      "/media?type=game&type=series&type=movie&type=book",
    );
    const unfiltered = await agent.get("/media");

    expect(titles(all)).toEqual(titles(unfiltered));
    expect(all.body).toHaveProperty("types", [
      "book",
      "movie",
      "series",
      "game",
    ]);
  });

  it("combines with status, sort and pages, and counts filtered items", async () => {
    await createItems();

    const res = await agent.get(
      "/media?type=book&type=movie&status=completed&sort=rating&perPage=1&page=2",
    );

    expect(titles(res)).toEqual(["Alien"]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 1,
      totalItems: 2,
      totalPages: 2,
    });
  });

  it("returns an empty page when no item matches", async () => {
    await createItems();

    const res = await agent.get("/media?type=movie&status=planned");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      types: ["movie"],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it.each([
    "type=comic",
    "type=",
    "type=Book",
    "type=book&type=comic",
    "type=book&type=",
  ])("rejects %j", async (query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });

  it("does not return another user's items", async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({ items: [], totalItems: 0 });
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
