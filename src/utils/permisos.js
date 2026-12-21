// Qué pantallas puede ver cada rol.
// El servidor también revisa los permisos: esconder el menú no basta.
export const PERMISOS = {
  administrador: '*',                                   // todo
  cajero:        ['/pos', '/caja', '/clientes', '/cotizaciones', '/despachos', '/ayuda'],
  bodega:        ['/inventario', '/compras', '/alertas', '/ayuda'],
}

export const puedeVer = (rol, ruta) => {
  const permitidas = PERMISOS[rol]
  if (permitidas === '*') return true
  if (!Array.isArray(permitidas)) return false
  return permitidas.includes(ruta)
}

// Pantalla de inicio según el rol
export const rutaInicio = (rol) => {
  const permitidas = PERMISOS[rol]
  if (permitidas === '*') return '/pos'
  return Array.isArray(permitidas) && permitidas.length ? permitidas[0] : '/login'
}
