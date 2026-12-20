# Sort by rating

## Goal

A user sorts their media list by rating, to see their best-rated (or worst-rated) items first. The list without a sort request keeps its current order: newest first.

## Behaviour

Done when every item below holds.

### Sort request

- `GET /media` accepts a sort field and a sort direction. The only allowed sort field is rating. The request names the field, so more sort fields can be added later without a new kind of request.
- The direction is either highest rating first (5 to 1) or lowest rating first (1 to 5).
- A sort by rating without a direction is highest rating first.
- A request without a sort field returns the list in the current order: newest first.

### Order

- Items without a rating always come after all rated items, in both directions.
- Items with the same rating are ordered newest first. Items without a rating are ordered newest first too. This order does not depend on the sort direction.
- The order is fixed for the same data, so paging through the list never skips an item or shows it twice.

### With the filter and pagination

- The sort works together with the `status` filter and with `page` and `perPage` in one request. The server filters first, then sorts, then cuts the page.
- `totalItems` and `totalPages` do not depend on the sort.

### Errors

- An unknown sort field gives `400`, with the error on the sort field.
- An unknown direction gives `400`, with the error on the direction.
- A direction without a sort field gives `400`, with the error on the direction.
- Unknown query parameters are ignored, as now.

### Docs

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

1. What are the names and values of the query parameters for the sort field and the direction? Proposal: `sort=rating`, `order=desc|asc`.
2. Does the list response stay the same, or does it also report the sort it applied? Proposal: it stays the same.
3. Are the sort field and direction values case-sensitive, so `sort=Rating` gives `400`? Proposal: yes, the same as `status` now.
4. `PRD.md` says the list is "newest first" and "There are no other features". Does `PRD.md` get the sort by rating as a feature in this task? Proposal: yes.
