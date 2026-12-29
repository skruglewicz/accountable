export type Mode = 'light' | 'dark'

const page = document.documentElement

/** The mode the page is in. index.html sets the remembered one before anything is drawn. */
export function currentMode(): Mode {
  return page.dataset.mode === 'dark' ? 'dark' : 'light'
}

/** Changes the whole page, and remembers it in this browser under the name index.html looks for. */
export function changeMode(mode: Mode) {
  page.dataset.mode = mode
  matchBrowserBar()
  localStorage.setItem('accountable-mode', mode)
}

/** Gives the browser's own bar the page's color. */
export function matchBrowserBar() {
  const color = getComputedStyle(page).getPropertyValue('--color-page')
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', color)
}
