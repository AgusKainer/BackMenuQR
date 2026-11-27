const timeZone = 'America/Argentina/Buenos_Aires'

function argentinaDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

function isValidDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

function argentinaDayBounds(day) {
  const start = new Date(`${day}T00:00:00-03:00`)
  const end = new Date(`${day}T00:00:00-03:00`)
  end.setUTCDate(end.getUTCDate() + 1)
  return { start, end }
}

module.exports = { argentinaDay, argentinaDayBounds, isValidDay }
