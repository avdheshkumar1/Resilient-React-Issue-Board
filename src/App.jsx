import IssueBoard from './IssueBoard.jsx'
import './App.css'

const sampleIssues = [
  {
    id: 'ISSUE-101',
    title: 'Search results do not update after changing filters',
    status: 'open',
    description: 'The issue list keeps showing results from the previous filter.',
  },
  {
    id: 'ISSUE-102',
    title: 'Keyboard focus is lost when opening a report',
    status: 'in-progress',
    description: 'Return focus to the selected issue after closing its report.',
  },
  {
    id: 'ISSUE-103',
    title: 'Improve board loading performance',
    status: 'closed',
    description: 'Completed by reducing unnecessary refreshes.',
  },
  {
    id: 'ISSUE-104',
    title: 'Show a helpful message when there are no issues',
    status: 'open',
    description: 'An empty board should explain how to find issues.',
  },
]

async function loadIssues({ query, status, signal }) {
  if (signal.aborted) {
    throw new DOMException('The request was aborted.', 'AbortError')
  }

  const normalizedQuery = query.trim().toLowerCase()
  return sampleIssues.filter((issue) => {
    const matchesQuery =
      !normalizedQuery ||
      `${issue.id} ${issue.title} ${issue.description}`
        .toLowerCase()
        .includes(normalizedQuery)
    const matchesStatus = status === 'all' || issue.status === status
    return matchesQuery && matchesStatus
  })
}

function App() {
  return (
    <main className="app-shell">
      <header className="page-header">
        <p className="eyebrow">PROJECT WORKSPACE</p>
        <h1>Issue board</h1>
        <p className="page-description">
          Search, filter, and review the latest work.
        </p>
      </header>
      <IssueBoard loadIssues={loadIssues} />
      <footer className="page-footer">A resilient issue board demo</footer>
    </main>
  )
}

export default App
