import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import IssueBoard from './IssueBoard.jsx'

const issueA = {
  id: 'ISSUE-1',
  title: 'Search is unreliable',
  description: 'Search should return matching issues.',
  status: 'open',
}

const issueB = {
  id: 'ISSUE-2',
  title: 'Keyboard navigation',
  description: 'The board should work with a keyboard.',
  status: 'closed',
}

afterEach(() => {
  vi.useRealTimers()
})

describe('IssueBoard', () => {
  it('debounces search input by 300 ms', async () => {
    vi.useFakeTimers()
    const loadIssues = vi.fn().mockResolvedValue([])
    render(<IssueBoard loadIssues={loadIssues} />)

    expect(loadIssues).toHaveBeenCalledTimes(1)
    loadIssues.mockClear()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search issues' }), {
      target: { value: 'search' },
    })

    await act(async () => {
      vi.advanceTimersByTime(299)
    })
    expect(loadIssues).not.toHaveBeenCalled()

    await act(async () => {
      vi.advanceTimersByTime(1)
    })
    expect(loadIssues).toHaveBeenCalledWith(
      expect.objectContaining({ query: 'search', status: 'all' }),
    )
  })

  it('aborts stale requests when the search changes', async () => {
    vi.useFakeTimers()
    const loadIssues = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockImplementation(
        () =>
          new Promise(() => {
            // Keep the search request pending so its signal can be checked.
          }),
      )
    render(<IssueBoard loadIssues={loadIssues} />)

    expect(loadIssues).toHaveBeenCalledTimes(1)
    const initialSignal = loadIssues.mock.calls[0][0].signal

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search issues' }), {
      target: { value: 'new query' },
    })
    expect(initialSignal.aborted).toBe(true)

    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    expect(loadIssues).toHaveBeenCalledTimes(2)
    expect(loadIssues.mock.calls[1][0].query).toBe('new query')
  })

  it('shows an error and retries, then shows the empty state', async () => {
    const loadIssues = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce([])
    render(<IssueBoard loadIssues={loadIssues} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Network unavailable',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText(/No issues found/)).toBeInTheDocument()
    expect(loadIssues).toHaveBeenCalledTimes(2)
  })

  it('preserves selection if the issue remains, and clears it when removed', async () => {
    const loadIssues = vi.fn(({ status }) =>
      Promise.resolve(
        status === 'closed'
          ? [issueA]
          : status === 'open'
            ? [issueB]
            : [issueA, issueB],
      ),
    )
    render(<IssueBoard loadIssues={loadIssues} />)

    const firstIssueTitle = await screen.findByText(issueA.title)
    fireEvent.click(firstIssueTitle.closest('button'))
    expect(screen.getByRole('region', { name: 'Selected issue' })).toBeVisible()

    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by status' }), {
      target: { value: 'closed' },
    })
    await waitFor(() =>
      expect(loadIssues).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'closed' }),
      ),
    )
    const issueResults = within(screen.getByRole('list', { name: 'Issue results' }))
    await waitFor(() =>
      expect(issueResults.queryByText(issueB.title)).not.toBeInTheDocument(),
    )
    expect(issueResults.getByText(issueA.title).closest('button')).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by status' }), {
      target: { value: 'open' },
    })
    await waitFor(() =>
      expect(loadIssues).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'open' }),
      ),
    )
    await waitFor(() => expect(issueResults.getByText(issueB.title)).toBeInTheDocument())
    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: 'Selected issue' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('aborts an in-flight request when unmounted', async () => {
    const loadIssues = vi.fn(
      () =>
        new Promise(() => {
          // Leave the request pending until the component is removed.
        }),
    )
    const { unmount } = render(<IssueBoard loadIssues={loadIssues} />)

    await waitFor(() => expect(loadIssues).toHaveBeenCalledTimes(1))
    const signal = loadIssues.mock.calls[0][0].signal
    unmount()

    expect(signal.aborted).toBe(true)
  })
})
