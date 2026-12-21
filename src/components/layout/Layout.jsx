import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { ShoppingCart, Package, DollarSign, BarChart2, Settings, LogOut, Menu, Bell, AlertTriangle, Users, LayoutDashboard, ShoppingBag, FileText, Building2, UserCog, KeyRound, HelpCircle, Sparkles, ListOrdered, ClipboardList, Truck } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { getAlertasStock } from '../../api/productos'
import { getConfiguracion } from '../../api/config'
import api from '../../api/axios'
import { puedeVer } from '../../utils/permisos'
import AvisoActualizacion from './AvisoActualizacion'
import { linkWhatsApp } from '../../utils/plan'
import { registrarInteres } from '../../utils/embudo'
import ModalCambiarClave from './ModalCambiarClave'
import BarraConexion from './BarraConexion'

const WHATSAPP_DEMO = 'https://wa.me/56944019952?text=' + encodeURIComponent('Hola, probé la demo de ChacinPOS y quiero usarlo en mi negocio.')


const NAV = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/pos',        icon: ShoppingCart,    label: 'Punto de venta' },
  { to: '/inventario', icon: Package,         label: 'Inventario' },
  { to: '/caja',       icon: DollarSign,      label: 'Caja' },
  { to: '/reportes',   icon: BarChart2,       label: 'Reportes' },
  { to: '/clientes',   icon: Users,           label: 'Clientes' },
  { to: '/cotizaciones', icon: ClipboardList,  label: 'Cotizaciones', pro: 'cotizaciones' },
  { to: '/despachos',  icon: Truck,           label: 'Despachos', pro: 'despachos' },
  { to: '/promociones', icon: Sparkles,       label: 'Promociones', pro: 'promociones' },
  { to: '/listas',     icon: ListOrdered,     label: 'Listas de precios', pro: 'listas' },
  { to: '/config',     icon: Settings,        label: 'Configuración' },
  { to: '/compras', icon: ShoppingBag, label: 'Compras' },
  { to: '/alertas', icon: Bell, label: 'Alertas' },
  { to: '/dte', icon: FileText, label: 'Documentos' },
  { to: '/sucursales', icon: Building2, label: 'Sucursales' },
  { to: '/usuarios',   icon: UserCog,   label: 'Usuarios' },
  { to: '/ayuda',      icon: HelpCircle, label: 'Ayuda' },
]

export default function Layout() {
  const { sidebarOpen, toggleSidebar, user, logout, negocio, cajaAbierta, setNegocio, setUser, token, abrirCaja, cerrarCaja, plan, setPlan } = useStore()
  const [modalClave, setModalClave] = useState(false)
  const claveObligatoria = Boolean(user?.debe_cambiar_clave)
  const navigate = useNavigate()
  const location = useLocation()
  const [alertas, setAlertas] = useState(0)

  // Alertas de stock: el servidor devuelve solo los dos números (antes se bajaban todos los productos).
  // Se recalcula al cambiar de pantalla (por ejemplo, después de vender).
  useEffect(() => {
    getAlertasStock()
      .then(res => setAlertas((Number(res.data.bajos) || 0) + (Number(res.data.sin_stock) || 0)))
      .catch(() => setAlertas(0))
  }, [location.pathname])

  // Estado de la caja según el servidor (antes solo se actualizaba al entrar a la pantalla Caja:
  // en otro equipo o recién iniciada la sesión aparecía "Caja cerrada" aunque hubiera turno abierto)
  useEffect(() => {
    if (!['administrador', 'cajero'].includes(user?.rol)) return
    api.get('/turnos/activo')
      .then(res => {
        const t = res.data?.turno
        if (t) abrirCaja(Number(t.fondo_inicial) || 0, t.id)
        else cerrarCaja()
      })
      .catch(() => {})
  }, [location.pathname, user?.rol])



  // Pantallas chicas (celular, tablet vertical): el menú parte cerrado y, abierto, va encima
  // del contenido; se cierra solo al elegir una pantalla
  const [pantallaChica, setPantallaChica] = useState(() => window.matchMedia('(max-width: 1023px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const cambio = (e) => setPantallaChica(e.matches)
    mq.addEventListener('change', cambio)
    return () => mq.removeEventListener('change', cambio)
  }, [])
  useEffect(() => {
    if (pantallaChica && useStore.getState().sidebarOpen) toggleSidebar()
  }, [pantallaChica, location.pathname])
  const menuEncima = pantallaChica && sidebarOpen

  // Plan del negocio: qué incluye y cuándo vence
  useEffect(() => {
    api.get('/auth/plan').then(res => setPlan(res.data)).catch(() => {})
  }, [location.pathname])

  // Nombre real del negocio (Configuración) para el menú lateral
  useEffect(() => {
    getConfiguracion()
      .then(res => {
        const c = res.data.configuracion
        if (c) setNegocio({
          nombre: c.nombre_negocio, rut: c.rut, giro: c.giro,
          direccion: c.direccion, telefono: c.telefono, email: c.email,
        })
      })
      .catch(() => {})
  }, [])

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">

      {/* Sidebar */}
      {/* Espacio que ocupa el menú cerrado, para que el contenido no salte al abrirlo encima */}
      {menuEncima && <div className="w-16 flex-shrink-0"/>}
      {menuEncima && <div className="fixed inset-0 bg-black/30 z-30" onClick={toggleSidebar}/>}
      <aside className={`flex flex-col bg-white border-r border-gray-100 transition-all duration-200 flex-shrink-0
        ${sidebarOpen ? 'w-56' : 'w-16'} ${menuEncima ? 'fixed inset-y-0 left-0 z-40 shadow-xl' : 'z-20'}`}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-4 h-16 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-green-600 flex items-center justify-center flex-shrink-0">
            <ShoppingCart size={16} className="text-white" />
          </div>
          {sidebarOpen && (
            <div>
              <p className="text-sm font-semibold text-gray-900 leading-tight">ChacinPOS</p>
              <p className="text-xs text-gray-400 truncate max-w-[100px]">{negocio.nombre}</p>
            </div>
          )}
        </div>

        {/* Estado caja */}
        {sidebarOpen && (
          <div className={`mx-3 mt-3 px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 ${cajaAbierta ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>
            <span className={`w-2 h-2 rounded-full ${cajaAbierta ? 'bg-green-500' : 'bg-red-500'}`}/>
            {cajaAbierta ? 'Caja abierta' : 'Caja cerrada'}
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
          {NAV.filter(item => puedeVer(user?.rol, item.to)).map(({ to, icon: Icon, label, pro }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors group ${isActive ? 'bg-green-50 text-green-800 font-medium' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
              {({ isActive }) => (
                <>
                  <Icon size={18} className={`flex-shrink-0 ${isActive ? 'text-green-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                  {sidebarOpen && <span className="truncate">{label}</span>}
                  {sidebarOpen && pro && plan && plan[pro] === false && (
                    <span className="ml-auto text-[9px] font-semibold bg-green-100 text-green-800 px-1 py-0.5 rounded">PRO</span>
                  )}
                  {sidebarOpen && to === '/inventario' && alertas > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                      {alertas}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Usuario */}
        <div className="border-t border-gray-100 p-3">
          {sidebarOpen ? (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-800 text-xs font-semibold flex-shrink-0">
                {user?.nombre?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-900 truncate">{user?.nombre || 'Usuario'}</p>
                <p className="text-xs text-gray-400">{user?.rol || 'Cajero'}</p>
              </div>
              <button onClick={() => setModalClave(true)} title="Cambiar contraseña"
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
                <KeyRound size={15} />
              </button>
              <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors">
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button onClick={handleLogout} className="w-full flex justify-center p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors">
              <LogOut size={15} />
            </button>
          )}
        </div>
      </aside>

      {(modalClave || claveObligatoria) && (
        <ModalCambiarClave obligatorio={claveObligatoria}
          onCambiada={() => setUser({ ...user, debe_cambiar_clave: false }, token)}
          onClose={() => setModalClave(false)} />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-100 flex items-center gap-4 px-6 flex-shrink-0">
          <button onClick={toggleSidebar} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          {alertas > 0 && (
            <button onClick={() => navigate('/inventario')} className="flex items-center gap-2 px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors">
              <AlertTriangle size={14} />
              {alertas} alerta{alertas > 1 ? 's' : ''} de stock
            </button>
          )}
          <button className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
            <Bell size={18} />
          </button>
        </header>
        {user?.demo && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs sm:text-sm text-amber-900 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span>Estás en la <strong>demo</strong>: una carnicería de ejemplo. Prueba todo con confianza, los datos se reinician solos.</span>
            <a href={WHATSAPP_DEMO} target="_blank" rel="noopener noreferrer" onClick={() => registrarInteres('demo')} className="font-semibold text-green-700 underline">Quiero ChacinPOS en mi negocio</a>
          </div>
        )}
        {plan && !plan.demo && user?.rol === 'administrador' && plan.dias_restantes !== null && plan.dias_restantes <= 5 && (
          <div className={`border-b px-4 py-2 text-xs sm:text-sm flex flex-wrap items-center justify-center gap-x-3 gap-y-1 ${plan.dias_restantes < 0 ? 'bg-red-50 border-red-200 text-red-800' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            <span>
              {plan.dias_restantes > 0 && <>Tu plan {plan.nombre} vence el <strong>{plan.vence}</strong> (en {plan.dias_restantes} {plan.dias_restantes === 1 ? 'día' : 'días'}).</>}
              {plan.dias_restantes === 0 && <>Tu plan {plan.nombre} vence <strong>hoy</strong>.</>}
              {plan.dias_restantes < 0 && (() => {
                // Se bloquea cuando pasan los días de gracia completos
                const quedan = plan.dias_gracia + plan.dias_restantes + 1
                return <>Tu plan venció el <strong>{plan.vence}</strong>. Si no se renueva, el sistema se bloqueará {quedan <= 1 ? 'mañana' : `en ${quedan} días`}.</>
              })()}
            </span>
            <a href={linkWhatsApp(`Hola, quiero renovar mi plan de ChacinPOS (${negocio.nombre || 'mi negocio'}).`)} target="_blank" rel="noopener noreferrer" className="font-semibold text-green-700 underline">Renovar por WhatsApp</a>
          </div>
        )}
        <BarraConexion/>
        <main className="flex-1 overflow-auto">
          <AvisoActualizacion />
          <Outlet />
        </main>
      </div>
    </div>
  )
}