import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Button } from './ui/button'
import { EmptyState, ErrorState, LoadingState } from './states'

test('loading is announced', () => {
  render(<LoadingState label="Loading deals" />)
  expect(screen.getByRole('status').textContent).toBe('Loading deals…')
})

test('an error is announced, and can be tried again', () => {
  const retry = vi.fn()
  render(<ErrorState message="The deals couldn't be loaded." onRetry={retry} />)
  expect(screen.getByRole('alert').textContent).toContain("The deals couldn't be loaded.")
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(retry).toHaveBeenCalledOnce()
})

test('an empty state offers the next step', () => {
  render(<EmptyState message="No deals yet." action={<Button>Add deal</Button>} />)
  expect(screen.getByText('No deals yet.')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Add deal' })).toBeTruthy()
})
