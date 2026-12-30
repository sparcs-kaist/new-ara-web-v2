export const apiUrl = (() => {
  if (process.env.NEXT_PUBLIC_API_HOST) {
    return process.env.NEXT_PUBLIC_API_HOST
  }

  const mode = process.env.NEXT_PUBLIC_APP_ENV
  if (mode === 'production') return 'https://newara.sparcs.org'
  if (mode === 'development') return 'https://newara.dev.sparcs.org'
  throw new Error('Unknown NEXT_PUBLIC_APP_ENV')
})()
