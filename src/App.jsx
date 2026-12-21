import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useStore } from './store/useStore'
import Layout from './components/layout/Layout'
import Login from './pages/auth/Login'
import Dashboard from './pages/dashboard/Dashboard'
import POS from './pages/pos/POS'
import Inventario from './pages/inventario/Inventario'
import Caja from './pages/caja/Caja'
import Reportes from './pages/reportes/Reportes'
import Clientes from './pages/clientes/Clientes'

import Usuarios from './pages/config/Usuarios'
import Compras from './pages/compras/Compras'
import Configuracion from './pages/config/Configuracion'
import Alertas from './pages/alertas/Alertas'
import DTE from './pages/dte/DTE'
import Sucursales from './pages/sucursales/Sucursales'
import Admin from './pages/admin/Admin'
import Landing from './pages/landing/Landing'
import Terminos from './pages/legal/Terminos'
import Privacidad from './pages/legal/Privacidad'
import Ayuda from './pages/ayuda/Ayuda'
import Listas from './pages/listas/Listas'
import Promociones from './pages/promociones/Promociones'
import Cotizaciones from './pages/cotizaciones/Cotizaciones'
import Despachos from './pages/despachos/Despachos'
import { puedeVer, rutaInicio } from './utils/permisos'

function PrivateRoute({ children }) {
  const { token } = useStore()
  const { pathname } = useLocation()
  if (token) return children
  // Sin sesión: la portada muestra la página de venta; el resto pide iniciar sesión
  return pathname === '/' ? <Landing /> : <Navigate to="/login" replace />
}

// Si el rol no tiene permiso para esta pantalla, lo manda a su pantalla de inicio
function ConPermiso({ ruta, children }) {
  const { user } = useStore()
  return puedeVer(user?.rol, ruta) ? children : <Navigate to={rutaInicio(user?.rol)} replace />
}

function Inicio() {
  const { user } = useStore()
  return <Navigate to={rutaInicio(user?.rol)} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        {/* Panel del dueño de ChacinPOS (usa SUPERADMIN_KEY, no la sesión) */}
        <Route path="/admin" element={<Admin />} />
        {/* Páginas legales, públicas */}
        <Route path="/terminos" element={<Terminos />} />
        <Route path="/privacidad" element={<Privacidad />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Inicio />} />
          <Route path="dashboard" element={<ConPermiso ruta="/dashboard"><Dashboard /></ConPermiso>} />
          <Route path="pos" element={<ConPermiso ruta="/pos"><POS /></ConPermiso>} />
          <Route path="inventario" element={<ConPermiso ruta="/inventario"><Inventario /></ConPermiso>} />
          <Route path="caja" element={<ConPermiso ruta="/caja"><Caja /></ConPermiso>} />
          <Route path="reportes" element={<ConPermiso ruta="/reportes"><Reportes /></ConPermiso>} />
          <Route path="clientes" element={<ConPermiso ruta="/clientes"><Clientes /></ConPermiso>} />
          <Route path="alertas" element={<ConPermiso ruta="/alertas"><Alertas /></ConPermiso>} />
          
          <Route path="compras" element={<ConPermiso ruta="/compras"><Compras /></ConPermiso>} />
          <Route path="config" element={<ConPermiso ruta="/config"><Configuracion /></ConPermiso>} />
          <Route path="usuarios" element={<ConPermiso ruta="/usuarios"><Usuarios /></ConPermiso>} />
          <Route path="dte" element={<ConPermiso ruta="/dte"><DTE /></ConPermiso>} />
          <Route path="ayuda" element={<Ayuda />} />
          <Route path="listas" element={<ConPermiso ruta="/listas"><Listas /></ConPermiso>} />
          <Route path="promociones" element={<ConPermiso ruta="/promociones"><Promociones /></ConPermiso>} />
          <Route path="cotizaciones" element={<ConPermiso ruta="/cotizaciones"><Cotizaciones /></ConPermiso>} />
          <Route path="despachos" element={<ConPermiso ruta="/despachos"><Despachos /></ConPermiso>} />
          <Route path="sucursales" element={<ConPermiso ruta="/sucursales"><Sucursales /></ConPermiso>} />
        </Route>
        <Route path="*" element={<PrivateRoute><Inicio /></PrivateRoute>} />
      </Routes>
    </BrowserRouter>
  )
}