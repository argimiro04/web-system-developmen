// 🔒 Solo se vuelve a rutas internas de la app tras el login: nada de "//otro-dominio",
// URLs absolutas ni "javascript:" (evita redirecciones abiertas).
export function safeRedirect(path, fallback = '/') {
  if (typeof path !== 'string') return fallback
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return fallback
  return path
}
