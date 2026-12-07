# tinyqueue

A small job queue for Node, backed by SQLite.

* No server to run
* Retries with backoff
* Works with **any** framework

Install
-------

```sh
npm install tinyqueue
```

## Usage

Open a queue, add a job, then start a worker:

```js
import { open } from 'tinyqueue'
const q = open('jobs.db')
await q.add('email', { to: 'sam@example.com' })
```

1. Jobs run in the order they were added.
2. A job that throws is tried again.
3. After five tries it moves to `dead`.

| Option | Default | What it does |
|--------|---------|--------------|
| `tries` | 5 | Attempts before a job is dead |
| `delay` | 10s | Wait before the first retry |

See the [changelog][log] for what's new, and *please* open an issue if something breaks.

[log]: https://example.com/changelog
