# Sort by rating

## Goal

A user sorts their media list by rating, to see their best-rated (or worst-rated) items first. The list without a sort request keeps its current order: newest first.

## Behaviour

Done when every item below holds.

### Sort request

- `GET /media` accepts a sort field `sort` and a sort direction `order`. The only allowed sort field is `rating`. The request names the field, so more sort fields can be added later without a new kind of request.
- `order=desc` is highest rating first (5 to 1). `order=asc` is lowest rating first (1 to 5).
- `sort=rating` without `order` is highest rating first.
- Values are case-sensitive: `sort=Rating` and `order=DESC` are unknown values.
- The list response keeps its current shape. It does not report the sort it applied.
- A request without a sort field returns the list in the current order: newest first.

### Order

- Items without a rating always come after all rated items, in both directions.
- Items with the same rating are ordered newest first. Items without a rating are ordered newest first too. This order does not depend on the sort direction.
- The order is fixed for the same data, so paging through the list never skips an item or shows it twice.

### With the filter and pagination

- The sort works together with the `status` filter and with `page` and `perPage` in one request. The server filters first, then sorts, then cuts the page.
- `totalItems` and `totalPages` do not depend on the sort.

### Errors

- An unknown sort field gives `400`, with the error on `sort`.
- An unknown direction gives `400`, with the error on `order`.
- `order` without `sort` gives `400`, with the error on `order`.
- Unknown query parameters are ignored, as now.

### Docs

- `PRD.md` lists the sort by rating under Features. The default order stays newest first.
- `docs/openapi.yaml` describes the sort field, the direction, their allowed values, the default direction, the place of items without a rating and the new `400` cases.

## Edge cases

- Status `planned` or `in_progress` with a sort by rating: none of these items has a rating, so the list comes back newest first. This is not an error.
- A completed item without a rating sorts with the other items without a rating, after all rated items.
- All items on the requested page lack a rating: the page shows them newest first.
- A page past the end returns an empty `items`, as now.
- An empty value for the sort field or the direction is an unknown value and gives `400`.

## Out of scope

- Sorting by any other field: title, type, status, completion date, or creation date oldest first.
- Sorting by several fields chosen by the client.
- A filter by rating, such as "4 and higher".
- A filter by type. It is a separate task in `ROADMAP.md`.
- A change to the default order.
- A change to the rating rules in the open questions of `PRD.md` (questions 1 to 4).

## Open questions

None.
