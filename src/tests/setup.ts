import '@testing-library/jest-dom/vitest'

window.matchMedia =
  window.matchMedia ||
  (() => {
    return { matches: false, addListener: () => {}, removeListener: () => {} }
  })
