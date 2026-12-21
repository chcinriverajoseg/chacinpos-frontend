import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Precio de un producto en una lista (si no está en la lista, el precio normal)
const precioEnLista = (lista, productoId, precioBase) => {
  const p = lista?.precios?.[productoId] ?? lista?.precios?.[String(productoId)]
  return p === undefined || p === null ? precioBase : Number(p)
}

// ── Store principal: auth, carro, caja, config ────────────────────────────────
export const useStore = create(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      token: null,
      setUser: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null, carro: [], descuentoTotal: null, plan: null, listaPrecio: null, cotizacionId: null }),

      // Plan del negocio (qué incluye y cuándo vence), lo manda el servidor
      plan: null,
      setPlan: (plan) => set({ plan }),

      // Carro
      carro: [],
      agregarProducto: (producto, cantidad = 1) => {
        const { carro, listaPrecio } = get()
        const existe = carro.find(i => i.id === producto.id)
        if (existe) {
          set({ carro: carro.map(i => i.id === producto.id ? { ...i, cantidad: i.cantidad + cantidad } : i) })
        } else {
          // precioBase: el precio normal; precio: el de la lista elegida (si el producto está en ella)
          const precioBase = producto.precioBase ?? producto.precio
          set({ carro: [...carro, { ...producto, precioBase, precio: precioEnLista(listaPrecio, producto.id, precioBase), cantidad }] })
        }
      },
      // Lista de precios del pedido (mayorista, etc.): { id, nombre, precios: { producto_id: precio } } o null
      listaPrecio: null,
      setListaPrecio: (lista) => set({
        listaPrecio: lista,
        carro: get().carro.map(i => {
          const precioBase = i.precioBase ?? i.precio
          return { ...i, precioBase, precio: precioEnLista(lista, i.id, precioBase) }
        }),
      }),
      // Promociones vigentes (las carga el punto de venta)
      promos: [],
      setPromos: (promos) => set({ promos }),
      // Cotización que se está convirtiendo en venta
      cotizacionId: null,
      // Cargar un pedido completo (desde una cotización)
      cargarPedido: ({ items, lista = null, descuentoTotal = null, cotizacionId = null }) => set({
        listaPrecio: lista,
        descuentoTotal,
        cotizacionId,
        carro: items.map(i => {
          const precioBase = i.precioBase ?? i.precio
          return { ...i, precioBase, precio: precioEnLista(lista, i.id, precioBase) }
        }),
      }),
      cambiarCantidad: (id, cantidad) => {
        if (cantidad <= 0) return get().eliminarDelCarro(id)
        set({ carro: get().carro.map(i => i.id === id ? { ...i, cantidad } : i) })
      },
      eliminarDelCarro: (id) => set({ carro: get().carro.filter(i => i.id !== id) }),
      limpiarCarro: () => set({ carro: [], descuentoTotal: null, listaPrecio: null, cotizacionId: null }),
      // Descuentos: { tipo: 'porcentaje' | 'monto', valor } o null para quitarlo
      setDescuentoItem: (id, descuento) => set({ carro: get().carro.map(i => i.id === id ? { ...i, descuento } : i) }),
      descuentoTotal: null,
      setDescuentoTotal: (descuentoTotal) => set({ descuentoTotal }),

      // Caja
      cajaAbierta: false,
      cajaId: null,
      fondoInicial: 0,
      abrirCaja: (fondoInicial, cajaId) => set({ cajaAbierta: true, fondoInicial, cajaId }),
      cerrarCaja: () => set({ cajaAbierta: false, cajaId: null, fondoInicial: 0 }),

      // UI
      sidebarOpen: true,
      toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),

      // Config negocio
      // Se llena con los datos reales de Configuración (sin datos de ejemplo)
      negocio: {
        nombre: '',
        rut: '',
        giro: '',
        direccion: '',
        telefono: '',
        email: '',
      },
      setNegocio: (datos) => set(s => ({ negocio: { ...s.negocio, ...datos } })),
    }),
    {
      name: 'chacinpos-storage',
      partialize: (s) => ({ user: s.user, token: s.token, negocio: s.negocio, cajaAbierta: s.cajaAbierta, fondoInicial: s.fondoInicial, cajaId: s.cajaId }),
    }
  )
)
