const BASE_URL = '/api'

async function fetchJSON(url, options = {}) {
  const resp = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!resp.ok) {
    const text = await resp.text()
    throw new Error(`API error ${resp.status}: ${text}`)
  }
  return resp.json()
}

export const searchProducts = (query, filters = {}) =>
  fetchJSON(`${BASE_URL}/search`, {
    method: 'POST',
    body: JSON.stringify({ query, ...filters, limit: 24 }),
  })

export const getFeatured = () => fetchJSON(`${BASE_URL}/featured`)

export const getCategories = () => fetchJSON(`${BASE_URL}/categories`)

export const getProducts = (params = {}) => {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v != null) qs.set(k, v) })
  return fetchJSON(`${BASE_URL}/products?${qs}`)
}

export const getProduct = (productId) => fetchJSON(`${BASE_URL}/product/${productId}`)

export const getRecommendations = (query, occasion = null, category = null) =>
  fetchJSON(`${BASE_URL}/recommend`, {
    method: 'POST',
    body: JSON.stringify({ query, occasion, category, limit: 6 }),
  })

export const sendChatMessage = (messages, image_b64 = null, image_type = 'image/jpeg') =>
  fetchJSON(`${BASE_URL}/chat`, {
    method: 'POST',
    body: JSON.stringify({ messages, image_b64, image_type }),
  })
