# mediateka-api: product requirements

## Product

A REST API where one person keeps a personal list of books, movies, series and games. There is no frontend. The project runs only locally.

## Users

Each user account belongs to one person. A user sees and changes only their own items.

## Features

- Account: register, log in, log out, get the current user. Sessions are kept in an HTTP-only cookie.
- Media items: create, read one, list, update, delete.
- List: filter by status and by one or more types, paginate with `page` and `perPage`, newest first. On request, sort by rating, highest or lowest first; items without a rating come last.

There are no other features.

## Business rules

1. A user never sees, changes or deletes another user's items. To that user, another user's item does not exist.
2. A media item has a type: `book`, `movie`, `series` or `game`.
3. A media item has a status: `planned`, `in_progress` or `completed`. A new item without a status is `planned`.
4. A rating is an integer from 1 to 5.
5. Only a completed item can have a rating. When an item stops being completed, its rating is removed.
6. A completed item has a completion date. The server sets it when the item becomes completed and removes it when the item stops being completed.
7. A title has 1 to 100 characters after trimming.
8. An email address belongs to one account only. Case does not matter.
9. A password has at least 8 characters.

## Open questions

The product owner has not answered these yet. Until they do, the current behaviour stands. Ask before you change it.

1. Must a completed item have a rating? Now it is optional.
2. Can a user remove the rating from a completed item and keep it completed? Now they cannot.
3. Can a user set or change the completion date, for example to a past date? Now only the server sets it.
4. When an item becomes completed again, should it keep the old date and rating? Now both are reset.
5. Can one user have two items with the same title? Now they can.
