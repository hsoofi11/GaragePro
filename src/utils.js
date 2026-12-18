export const statuses = ['scheduled', 'in_progress', 'completed', 'cancelled']

export function formatDate(date) {
  return new Date(date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatMoney(amount) {
  return '£' + Number(amount || 0).toFixed(2)
}

export function formatStatus(status) {
  return status.replace('_', ' ')
}

export async function getData(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Request failed: ' + url)
  return response.json()
}


export async function sendData(url, method, body) {
  const response = await fetch(url, {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const responseText = await response.text()
  let data = null

  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      data = { detail: responseText.slice(0, 200) }
    }
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`

    if (typeof data?.detail === 'string') {
      message = data.detail
    } else if (Array.isArray(data?.detail)) {
      message = data.detail.map(error =>
        `${error.loc?.join('.')}: ${error.msg}`
      ).join(', ')
    }

    throw new Error(`${url}: ${message}`)
  }

  if (response.status === 204) return null

  if (data === null) {
    throw new Error(
      `${url}: FastAPI returned an empty response.`
    )
  }

  return data
}

