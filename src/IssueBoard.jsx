import { useEffect, useRef, useState } from 'react'

const SEARCH_DEBOUNCE_MS = 300

const statusLabels = {
  open: 'Open',
  'in-progress': 'In progress',
  closed: 'Closed',
}

function IssueBoard({ loadIssues }) {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [retryCount, setRetryCount] = useState(0)
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedIssueId, setSelectedIssueId] = useState(null)
  const requestRef = useRef({ controller: null, id: 0 })

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebouncedQuery(query),
      SEARCH_DEBOUNCE_MS,
    )

    return () => window.clearTimeout(timeoutId)
  }, [query])

  useEffect(() => {
    if (query !== debouncedQuery) return

    requestRef.current.controller?.abort()
    const controller = new AbortController()
    const requestId = requestRef.current.id + 1
    requestRef.current = { controller, id: requestId }

    async function fetchIssues() {
      try {
        const nextIssues = await loadIssues({
          query: debouncedQuery,
          status,
          signal: controller.signal,
        })

        if (
          controller.signal.aborted ||
          requestRef.current.id !== requestId
        ) {
          return
        }

        setIssues(nextIssues)
        setSelectedIssueId((currentId) =>
          nextIssues.some((issue) => issue.id === currentId) ? currentId : null,
        )
      } catch (requestError) {
        if (
          controller.signal.aborted ||
          requestRef.current.id !== requestId
        ) {
          return
        }

        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Unable to load issues. Please try again.',
        )
      } finally {
        if (
          !controller.signal.aborted &&
          requestRef.current.id === requestId
        ) {
          setLoading(false)
        }
      }
    }

    fetchIssues()

    return () => {
      controller.abort()
      if (requestRef.current.controller === controller) {
        requestRef.current.controller = null
      }
    }
  }, [debouncedQuery, loadIssues, query, retryCount, status])

  const selectedIssue = issues.find((issue) => issue.id === selectedIssueId)

  function handleQueryChange(event) {
    requestRef.current.id += 1
    requestRef.current.controller?.abort()
    setLoading(true)
    setError(null)
    setQuery(event.target.value)
  }

  function handleStatusChange(event) {
    requestRef.current.id += 1
    requestRef.current.controller?.abort()
    setLoading(true)
    setError(null)
    setStatus(event.target.value)
  }

  function handleRetry() {
    setLoading(true)
    setError(null)
    setRetryCount((count) => count + 1)
  }

  return (
    <section className="board" aria-label="Issues">
      <div className="board-controls">
        <div className="field search-field">
          <label htmlFor="issue-search">Search issues</label>
          <input
            id="issue-search"
            type="search"
            value={query}
            onChange={handleQueryChange}
            placeholder="Search by title or ID"
          />
        </div>
        <div className="field status-field">
          <label htmlFor="issue-status">Filter by status</label>
          <select
            id="issue-status"
            value={status}
            onChange={handleStatusChange}
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in-progress">In progress</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      <div className="results-heading">
        <h2>Issues</h2>
        {!loading && !error && (
          <span className="result-count">
            {issues.length} {issues.length === 1 ? 'issue' : 'issues'}
          </span>
        )}
      </div>

      {loading && (
        <p className="state-message" role="status">
          Loading issues…
        </p>
      )}

      {!loading && error && (
        <div className="error-state" role="alert">
          <div>
            <h3>Couldn’t load issues</h3>
            <p>{error}</p>
          </div>
          <button
            className="button button-secondary"
            type="button"
            onClick={handleRetry}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && issues.length === 0 && (
        <p className="empty-state" role="status">
          No issues found. Try a different search or status.
        </p>
      )}

      {!error && issues.length > 0 && (
        <div className="issue-layout">
          <ul className="issue-list" aria-label="Issue results">
            {issues.map((issue) => (
              <li key={issue.id}>
                <button
                  className={`issue-card${selectedIssueId === issue.id ? ' is-selected' : ''}`}
                  type="button"
                  aria-pressed={selectedIssueId === issue.id}
                  onClick={() => setSelectedIssueId(issue.id)}
                >
                  <span className="issue-card-topline">
                    <span className="issue-id">{issue.id}</span>
                    <span className={`status-pill status-${issue.status}`}>
                      {statusLabels[issue.status] ?? issue.status}
                    </span>
                  </span>
                  <span className="issue-title">{issue.title}</span>
                  <span className="issue-description">{issue.description}</span>
                </button>
              </li>
            ))}
          </ul>

          {selectedIssue && (
            <section className="selected-issue" aria-label="Selected issue">
              <p className="eyebrow">SELECTED ISSUE</p>
              <h3>{selectedIssue.title}</h3>
              <p>{selectedIssue.description}</p>
            </section>
          )}
        </div>
      )}
    </section>
  )
}

export default IssueBoard
