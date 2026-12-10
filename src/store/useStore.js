import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// ── Store principal: auth, carro, caja, config ────────────────────────────────
export const useStore = create(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      token: null,
      setUser: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null, carro: [], descuentoTotal: null, plan: null }),

      // Plan del negocio (qué incluye y cuándo vence), lo manda el servidor
      plan: null,
      setPlan: (plan) => set({ plan }),

      // Carro
      carro: [],
      agregarProducto: (producto, cantidad = 1) => {
        const { carro } = get()
        const existe = carro.find(i => i.id === producto.id)
        if (existe) {
          set({ carro: carro.map(i => i.id === producto.id ? { ...i, cantidad: i.cantidad + cantidad } : i) })
        } else {
          set({ carro: [...carro, { ...producto, cantidad }] })
        }
      },
      cambiarCantidad: (id, cantidad) => {
        if (cantidad <= 0) return get().eliminarDelCarro(id)
        set({ carro: get().carro.map(i => i.id === id ? { ...i, cantidad } : i) })
      },
      eliminarDelCarro: (id) => set({ carro: get().carro.filter(i => i.id !== id) }),
      limpiarCarro: () => set({ carro: [], descuentoTotal: null }),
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
