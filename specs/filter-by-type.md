# Filter by type

## Goal

A user filters their media list by type, to see only their books, only their games, or any mix of types they name in one request.

## Behaviour

Done when every item below holds.

### Filter request

- `GET /media` accepts a type filter `type`. Its values are the media types: `book`, `movie`, `series`, `game`.
- A request names several types by repeating the parameter: `?type=book&type=movie`. A request with one type names it once: `?type=book`.
- The list holds every item whose type is any of the named types, and no other item.
- A type named more than once counts once: `?type=book&type=book` returns the same list as `?type=book`.
- A request without `type` returns the list as now: all types.

### With the other list parameters

- The type filter works together with the `status` filter, the sort (`sort`, `order`) and pagination (`page`, `perPage`) in one request. An item is in the list only when it matches both filters.
- `totalItems` and `totalPages` count only the items that match the filters.

### Errors

- Every value of `type` must be a known type. Values are case-sensitive.
- One unknown value fails the whole request with `400`, with the error on `type`. This covers an unknown word (`comic`), an empty value (`?type=`) and another case (`Book`), also when the other values are known.

### Docs

- `docs/openapi.yaml` describes `type`: its allowed values, the repeated-parameter form, that several types match any of them, and the new `400` cases.

## Edge cases

- `?type=book&type=comic`: `400` on `type`, not a list of books.
- `?type=book&type=`: `400` on `type`.
- All four types named: the same list as a request without `type`.
- `type` with a sort by rating: the sort rules of `specs/sort-by-rating.md` apply to the filtered items.
- A page past the end of the filtered list returns an empty `items`, as now.

## Out of scope

- Several values in `status`. It keeps one value.
- Types joined with a comma in one value (`?type=book,movie`).
- A filter that excludes the named types ("all but books").
- A filter by rating, title or date.
- New media types or a change to the existing ones.
- A change to the default order: newest first.
- A change to the rules in the open questions of `PRD.md`.

## Open questions

1. A filter that matches no item, for example `?type=game&status=completed` with no completed games: does the request return `200` with an empty `items`, as the `status` filter does now? Proposed: yes.
2. Does the list response report the type filter it applied, or keep its current shape? Proposed: keep the current shape, as the sort by rating does.
3. Does `PRD.md` list the type filter under Features? It now says "There are no other features". Proposed: yes, in the List line.
4. Is there a limit on how many times `type` can repeat in one request? Proposed: no limit; repeats count once.
