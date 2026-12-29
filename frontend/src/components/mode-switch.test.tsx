import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { ModeSwitch } from './mode-switch'

const page = document.documentElement

beforeEach(() => {
  localStorage.clear()
  delete page.dataset.mode
})

/** The name of each half that says it's on. */
const on = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.getAttribute('aria-label'))

const choose = (name: string) => userEvent.click(screen.getByRole('button', { name }))

test('the app starts in light mode', () => {
  render(<ModeSwitch />)
  expect(screen.getByRole('group', { name: 'Color mode' })).toBeTruthy()
  expect(on()).toEqual(['Light mode'])
})

test('choosing dark changes the page and is remembered', async () => {
  render(<ModeSwitch />)
  await choose('Dark mode')
  expect(page.dataset.mode).toBe('dark')
  expect(on()).toEqual(['Dark mode'])
  expect(localStorage.getItem('accountable-mode')).toBe('dark')
})

test('choosing light goes back and is remembered', async () => {
  page.dataset.mode = 'dark'
  render(<ModeSwitch />)
  await choose('Light mode')
  expect(page.dataset.mode).toBe('light')
  expect(on()).toEqual(['Light mode'])
  expect(localStorage.getItem('accountable-mode')).toBe('light')
})

test('the switch starts at the mode the page was opened in', () => {
  page.dataset.mode = 'dark'
  render(<ModeSwitch />)
  expect(on()).toEqual(['Dark mode'])
})
