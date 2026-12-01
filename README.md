# Resilient React Issue Board

A searchable, filterable issue board built with React and Vite. It demonstrates
debounced search, cancellable asynchronous loading, stale-response protection,
accessible loading/error/empty states, retry, and selection preservation.

The project requires Node.js and npm. Its current dependencies use React 19,
which satisfies the React 18+ requirement.

## Getting started

Install dependencies and start the development server:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173/`).

## Available commands

```sh
npm run dev      # Start the Vite development server
npm test         # Run the Vitest test suite
npm run lint     # Run ESLint
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build locally
```

## IssueBoard loader contract

`IssueBoard` is exported from `src/IssueBoard.jsx` and receives a required
`loadIssues` function:

```jsx
<IssueBoard loadIssues={loadIssues} />
```

The function receives the current search query, selected status, and an
`AbortSignal`, and must return a promise resolving to an array of issue objects:

```js
async function loadIssues({ query, status, signal }) {
  const response = await fetch(
    `/api/issues?q=${encodeURIComponent(query)}&status=${status}`,
    { signal },
  )

  if (!response.ok) {
    throw new Error('Unable to load issues.')
  }

  return response.json()
}
```

Each issue must have a stable `id`, `title`, `description`, and `status`.
Supported status filter values are `all`, `open`, `in-progress`, and `closed`.
The component debounces search by 300 ms, aborts obsolete requests and requests
on unmount, and ignores results from stale requests. Keep `loadIssues` stable
(for example, declare it outside the rendering component or memoize it) to avoid
restarting requests on every render.

The demo in `src/App.jsx` provides an in-memory loader and sample issues.

## Tests

Focused component tests are in `src/IssueBoard.test.jsx` and use Vitest,
jsdom, and React Testing Library. They cover the search debounce, cancellation,
error/retry and empty states, selection preservation, and unmount cleanup.
