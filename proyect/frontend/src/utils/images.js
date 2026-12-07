// 🔒 REQ-FE-05: solo se cargan imágenes servidas por https; cualquier otra cosa
// (http, javascript:, data:, rutas relativas…) se descarta y se usa la imagen por defecto.

export function safeImageUrl(url) {
  if (typeof url !== 'string') return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname ? parsed.href : null
  } catch {
    return null
  }
}
