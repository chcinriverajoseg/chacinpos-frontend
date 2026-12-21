import { useState, useEffect } from 'react'
import { ShieldCheck, Plus, RefreshCw, LogOut, Copy, CheckCircle, X, Store, Pause, Play, KeyRound, Wallet } from 'lucide-react'

// Panel del dueño de ChacinPOS: crear negocios (clientes), ver su uso y suspenderlos.
// Usa la clave SUPERADMIN_KEY del servidor. No usa la sesión de los negocios.
const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'
const CLAVE = 'chacinpos-admin-key'
const clp = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('es-CL')
const fecha = (d) => d ? new Date(d).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'
const PLANES = [['basico', 'Básico · $19.990 + IVA'], ['pro', 'Pro · $29.990 + IVA']]
const PRECIO_NETO = { basico: 19990, pro: 29990 }
const conIVA = (neto) => Math.round(neto * 1.19)
const DIAS_GRACIA = 5
// 'AAAA-MM-DD' → 'DD-MM-AAAA' (sin pasar por Date, para que no cambie el día por la zona horaria)
const fechaDia = (iso) => iso ? iso.split('-').reverse().join('-') : '—'

// Estado del pago según los días que faltan para el vencimiento
function estadoPago(n) {
  const d = n.dias_restantes
  if (d === null || d === undefined) return { texto: 'Sin fecha', clase: 'bg-gray-100 text-gray-600' }
  if (d < -DIAS_GRACIA) return { texto: 'Bloqueado por no pago', clase: 'bg-red-100 text-red-700' }
  if (d < 0)  return { texto: `Vencido · ${DIAS_GRACIA + d + 1} días de gracia`, clase: 'bg-orange-100 text-orange-700' }
  if (d <= 5) return { texto: d === 0 ? 'Vence hoy' : `Vence en ${d} ${d === 1 ? 'día' : 'días'}`, clase: 'bg-amber-100 text-amber-800' }
  return { texto: 'Al día', clase: 'bg-green-50 text-green-700' }
}

// Registrar un pago (extiende el vencimiento) y ver los pagos anteriores
function ModalPago({ negocio, clave, onClose, onGuardado }) {
  const [meses, setMeses] = useState(1)
  const [monto, setMonto] = useState(String(conIVA(PRECIO_NETO[negocio.plan] || 0)))
  const [nota, setNota]   = useState('')
  const [fecha, setFecha] = useState(negocio.pagado_hasta || '')
  const [pagos, setPagos] = useState(null)
  const [error, setError] = useState('')
  const [ok, setOk]       = useState('')
  const [enviando, setEnviando] = useState(false)

  const cargarPagos = () => pedir(`/negocios/${negocio.id}/pagos`, clave).then(d => setPagos(d.pagos)).catch(() => setPagos([]))
  useEffect(() => { cargarPagos() }, [])
  const elegirMeses = (m) => { setMeses(m); setMonto(String(conIVA(PRECIO_NETO[negocio.plan] || 0) * m)) }

  const registrar = async () => {
    const valor = Number(String(monto).replace(/\./g, ''))
    if (!Number.isInteger(valor) || valor < 0) return setError('Monto no válido')
    setEnviando(true); setError(''); setOk('')
    try {
      const d = await pedir(`/negocios/${negocio.id}/pagos`, clave, { method: 'POST', body: JSON.stringify({ meses, monto: valor, nota }) })
      setOk(`Pago registrado. Ahora está pagado hasta el ${fechaDia(d.pagado_hasta)}.`)
      setFecha(d.pagado_hasta); setNota('')
      cargarPagos(); onGuardado()
    } catch (err) { setError(err.message) } finally { setEnviando(false) }
  }
  const corregirFecha = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Elige una fecha')
    setError(''); setOk('')
    try {
      await pedir(`/negocios/${negocio.id}`, clave, { method: 'PATCH', body: JSON.stringify({ pagado_hasta: fecha }) })
      setOk(`Fecha de vencimiento cambiada al ${fechaDia(fecha)}.`); onGuardado()
    } catch (err) { setError(err.message) }
  }

  const input = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200'
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Pagos · {negocio.nombre}</h2>
            <p className="text-xs text-gray-500">Plan {negocio.plan === 'basico' ? 'Básico' : 'Pro'} · pagado hasta {fechaDia(negocio.pagado_hasta)}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-500">Meses pagados</label>
            <div className="grid grid-cols-4 gap-2 mt-1">
              {[1, 3, 6, 12].map(m => (
                <button key={m} onClick={() => elegirMeses(m)}
                  className={`py-2 rounded-lg border text-sm ${meses === m ? 'bg-green-50 border-green-500 text-green-800 font-medium' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                  {m} {m === 1 ? 'mes' : 'meses'}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs text-gray-500">Monto recibido (con IVA)</label><input value={monto} onChange={e => setMonto(e.target.value)} inputMode="numeric" className={input}/></div>
            <div><label className="text-xs text-gray-500">Nota</label><input value={nota} onChange={e => setNota(e.target.value)} className={input} placeholder="Transferencia, efectivo…"/></div>
          </div>
          <p className="text-xs text-gray-500">Si paga dentro de los {DIAS_GRACIA} días de gracia, los meses se suman desde el vencimiento anterior. Si estaba bloqueado, desde hoy.</p>
          <button onClick={registrar} disabled={enviando} className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg text-sm disabled:opacity-50">
            {enviando ? 'Registrando…' : `Registrar pago de ${meses} ${meses === 1 ? 'mes' : 'meses'}`}
          </button>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
        {ok && <p className="text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg">{ok}</p>}

        <details className="text-sm">
          <summary className="cursor-pointer text-gray-600">Corregir la fecha de vencimiento a mano</summary>
          <div className="flex gap-2 mt-2">
            <input type="date" value={fecha} onChange={e => setFecha(e.target.value)} className={input}/>
            <button onClick={corregirFecha} className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50">Guardar</button>
          </div>
        </details>

        <div>
          <p className="text-xs font-medium text-gray-500 mb-2">Pagos anteriores</p>
          {pagos === null ? <p className="text-xs text-gray-400">Cargando…</p>
            : pagos.length === 0 ? <p className="text-xs text-gray-400">Aún no hay pagos registrados.</p>
            : <div className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
                {pagos.map(p => (
                  <div key={p.id} className="px-3 py-2 flex justify-between text-xs">
                    <span className="text-gray-600">{p.fecha} · {p.meses} {p.meses === 1 ? 'mes' : 'meses'} (hasta {p.hasta}){p.nota ? ` · ${p.nota}` : ''}</span>
                    <span className="font-semibold text-gray-900">{clp(p.monto)}</span>
                  </div>
                ))}
              </div>}
        </div>
      </div>
    </div>
  )
}

async function pedir(ruta, clave, opciones = {}) {
  const r = await fetch(`${API}/admin${ruta}`, {
    ...opciones,
    headers: { 'Content-Type': 'application/json', 'x-admin-key': clave, ...(opciones.headers || {}) },
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.error || 'Error del servidor'), { status: r.status })
  return data
}

function NuevoNegocio({ clave, onClose, onCreado }) {
  const [form, setForm] = useState({ nombre: '', rut: '', admin_nombre: '', admin_email: '', telefono: '', plan: 'pro' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [creado, setCreado] = useState(null)
  const [copiado, setCopiado] = useState(false)
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const crear = async () => {
    if (!form.nombre.trim()) return setError('Falta el nombre del negocio')
    if (!/^\S+@\S+\.\S+$/.test(form.admin_email)) return setError('Falta un email válido para el administrador')
    setEnviando(true); setError('')
    try {
      const data = await pedir('/negocios', clave, { method: 'POST', body: JSON.stringify(form) })
      setCreado(data); onCreado()
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  const mensaje = creado ? `¡Bienvenido a ChacinPOS!\n\nEntra en: https://chacinpos-frontend.vercel.app\nCorreo: ${creado.administrador.email}\nContraseña temporal: ${creado.clave_temporal}\n\nAl entrar te pedirá crear tu propia contraseña.\nTu primer mes es gratis: hasta el ${fechaDia(String(creado.negocio.pagado_hasta || '').slice(0, 10))}.` : ''
  const input = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200'

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
        <div className="flex justify-between items-start">
          <h2 className="text-base font-semibold text-gray-900">{creado ? 'Negocio creado' : 'Nuevo negocio (cliente)'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
        </div>
        {creado ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-green-700"><CheckCircle size={18}/> <span className="font-medium">{creado.negocio.nombre}</span> está listo.</div>
            <p className="text-sm text-gray-600">Envíale estos datos al cliente (por WhatsApp):</p>
            <pre className="text-sm bg-gray-50 border border-gray-200 rounded-lg p-3 whitespace-pre-wrap font-sans">{mensaje}</pre>
            <button onClick={() => { navigator.clipboard?.writeText(mensaje); setCopiado(true) }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50">
              <Copy size={14}/> {copiado ? 'Copiado ✓' : 'Copiar mensaje'}
            </button>
            <p className="text-xs text-amber-700">La contraseña temporal no se vuelve a mostrar. Si el cliente la pierde, genérale una nueva con el botón 🔑 "Nueva clave" de la tabla.</p>
            <button onClick={onClose} className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg text-sm">Listo</button>
          </div>
        ) : <>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><label className="text-xs text-gray-500">Nombre del negocio *</label><input value={form.nombre} onChange={set('nombre')} className={input} placeholder="Carnicería Don Luis"/></div>
            <div><label className="text-xs text-gray-500">RUT del negocio</label><input value={form.rut} onChange={set('rut')} className={input} placeholder="76.123.456-7"/></div>
            <div><label className="text-xs text-gray-500">Teléfono</label><input value={form.telefono} onChange={set('telefono')} className={input} placeholder="+56 9 ..."/></div>
            <div><label className="text-xs text-gray-500">Nombre del dueño</label><input value={form.admin_nombre} onChange={set('admin_nombre')} className={input} placeholder="Luis Pérez"/></div>
            <div><label className="text-xs text-gray-500">Email del dueño (para entrar) *</label><input value={form.admin_email} onChange={set('admin_email')} className={input} placeholder="luis@gmail.com"/></div>
            <div className="col-span-2"><label className="text-xs text-gray-500">Plan</label>
              <select value={form.plan} onChange={set('plan')} className={input}>{PLANES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
          </div>
          <p className="text-xs text-gray-500">Se crea con su configuración, la sucursal "Casa matriz" y el usuario administrador con una contraseña temporal. El primer mes es gratis.</p>
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg">Cancelar</button>
            <button onClick={crear} disabled={enviando} className="px-4 py-2 text-sm text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-50">{enviando ? 'Creando…' : 'Crear negocio'}</button>
          </div>
        </>}
      </div>
    </div>
  )
}

// Cuántos prueban la demo y cuántos te escriben por WhatsApp
function Interesados({ embudo }) {
  const filas = [
    ['Abrieron la demo', embudo.demos],
    ['Tocaron WhatsApp en la página', embudo.whatsapp_pagina],
    ['Tocaron "Quiero ChacinPOS" en la demo', embudo.whatsapp_demo],
  ]
  // Últimos 14 días, incluidos los días sin movimiento
  const porDia = Object.fromEntries((embudo.diario || []).map(d => [d.dia, d]))
  const dias = Array.from({ length: 14 }, (_, i) => {
    const f = new Date(Date.now() - (13 - i) * 86400000)
    const iso = f.toLocaleDateString('en-CA', { timeZone: 'America/Santiago' })
    return { iso, demos: porDia[iso]?.demos || 0, whatsapp: porDia[iso]?.whatsapp || 0 }
  })
  const max = Math.max(1, ...dias.map(d => d.demos + d.whatsapp))
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="text-sm font-semibold text-gray-800">Interesados</h2>
        <span className="text-[11px] text-gray-400">Anónimo: solo se cuenta, no se guarda quién fue</span>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <table className="w-full text-sm">
          <thead><tr className="text-xs text-gray-400">
            <th className="text-left font-medium pb-2"></th>
            <th className="text-right font-medium pb-2">Hoy</th>
            <th className="text-right font-medium pb-2">7 días</th>
            <th className="text-right font-medium pb-2">30 días</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {filas.map(([l, v]) => (
              <tr key={l}>
                <td className="py-2 text-gray-600">{l}</td>
                <td className="py-2 text-right text-gray-900">{v.hoy}</td>
                <td className="py-2 text-right text-gray-900">{v.dias7}</td>
                <td className="py-2 text-right font-semibold text-gray-900">{v.dias30}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div>
          <div className="flex items-end gap-1 h-24">
            {dias.map(d => (
              <div key={d.iso} className="flex-1 flex flex-col justify-end h-full"
                title={`${d.iso.split('-').reverse().join('-')}: ${d.demos} demos · ${d.whatsapp} WhatsApp`}>
                <div className="bg-green-500 rounded-t-sm" style={{ height: `${(d.whatsapp / max) * 100}%` }}/>
                <div className="bg-green-200" style={{ height: `${(d.demos / max) * 100}%` }}/>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-gray-400 mt-1">
            <span>hace 14 días</span><span>hoy</span>
          </div>
          <div className="flex gap-4 text-[11px] text-gray-500 mt-1">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-green-200"/>Demos</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-green-500"/>WhatsApp</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Admin() {
  const [clave, setClave]       = useState(() => sessionStorage.getItem(CLAVE) || '')
  const [entrada, setEntrada]   = useState('')
  const [negocios, setNegocios] = useState(null)
  const [embudo, setEmbudo]     = useState(null)
  const [error, setError]       = useState('')
  const [cargando, setCargando] = useState(false)
  const [nuevo, setNuevo]       = useState(false)
  const [pagoDe, setPagoDe]     = useState(null)

  const cargar = async (k = clave) => {
    setCargando(true); setError('')
    try {
      const data = await pedir('/negocios', k)
      setNegocios(data.negocios)
      pedir('/embudo', k).then(setEmbudo).catch(() => setEmbudo(null))
      sessionStorage.setItem(CLAVE, k)
      setClave(k)
    } catch (err) {
      if (err.status === 401) { sessionStorage.removeItem(CLAVE); setClave('') }
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }
  useEffect(() => { if (clave) cargar(clave) }, [])

  const cambiarEstado = async (n) => {
    const accion = n.activo ? 'SUSPENDER' : 'reactivar'
    if (!confirm(`¿${accion} "${n.nombre}"?${n.activo ? '\n\nSus usuarios no podrán entrar hasta que lo reactives.' : ''}`)) return
    try {
      await pedir(`/negocios/${n.id}`, clave, { method: 'PATCH', body: JSON.stringify({ activo: !n.activo }) })
      cargar()
    } catch (err) { setError(err.message) }
  }
  const cambiarPlan = async (n, plan) => {
    try { await pedir(`/negocios/${n.id}`, clave, { method: 'PATCH', body: JSON.stringify({ plan }) }); cargar() }
    catch (err) { setError(err.message) }
  }
  const nuevaClave = async (n) => {
    if (!confirm(`¿Generar una contraseña temporal nueva para el administrador de "${n.nombre}"?\n\nLa anterior dejará de funcionar.`)) return
    try {
      const d = await pedir(`/negocios/${n.id}/restablecer-clave`, clave, { method: 'POST' })
      const msg = `Tu nueva contraseña temporal de ChacinPOS:\n\nCorreo: ${d.administrador.email}\nContraseña: ${d.clave_temporal}\n\nAl entrar te pedirá crear una nueva.`
      navigator.clipboard?.writeText(msg)
      alert(msg + '\n\n(Mensaje copiado: pégalo en WhatsApp)')
    } catch (err) { setError(err.message) }
  }
  const salir = () => { sessionStorage.removeItem(CLAVE); setClave(''); setNegocios(null) }

  if (!clave || !negocios) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <form onSubmit={e => { e.preventDefault(); cargar(entrada.trim()) }} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 w-full max-w-sm space-y-4">
        <div className="flex items-center gap-2"><ShieldCheck className="text-green-600"/><h1 className="font-semibold text-gray-900">Administración ChacinPOS</h1></div>
        <input type="password" autoFocus value={entrada} onChange={e => setEntrada(e.target.value)} placeholder="Clave de administrador (SUPERADMIN_KEY)"
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-200"/>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={cargando || !entrada} className="w-full bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg text-sm disabled:opacity-50">{cargando ? 'Entrando…' : 'Entrar'}</button>
        <p className="text-xs text-gray-400">La clave se guarda solo en esta pestaña y se borra al cerrarla.</p>
      </form>
    </div>
  )

  const activos = negocios.filter(n => n.activo)
  const ingresoMensual = activos.reduce((s, n) => s + (PRECIO_NETO[n.plan] || 0), 0)
  const porCobrar = activos.filter(n => n.dias_restantes !== null && n.dias_restantes <= 5).length

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2"><ShieldCheck className="text-green-600"/><h1 className="text-lg font-semibold text-gray-900">Administración ChacinPOS</h1></div>
          <div className="flex gap-2">
            <button onClick={() => cargar()} className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-white"><RefreshCw size={14} className={cargando ? 'animate-spin' : ''}/> Actualizar</button>
            <button onClick={() => setNuevo(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium"><Plus size={14}/> Nuevo negocio</button>
            <button onClick={salir} className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-white"><LogOut size={14}/> Salir</button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[['Negocios activos', activos.length], ['Por vencer o vencidos', porCobrar],
            ['Ingreso mensual (neto, según plan)', clp(ingresoMensual)], ['Ventas de clientes (30 días)', clp(negocios.reduce((s, n) => s + Number(n.total_30d || 0), 0))]]
            .map(([l, v]) => (
              <div key={l} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                <p className="text-xs text-gray-400">{l}</p><p className="text-xl font-bold text-gray-900 mt-1">{v}</p>
              </div>
            ))}
        </div>
        {embudo && <Interesados embudo={embudo}/>}
        {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Negocio</th>
                <th className="text-left px-4 py-3 font-medium">Administrador</th>
                <th className="text-left px-4 py-3 font-medium">Plan</th>
                <th className="text-left px-4 py-3 font-medium">Pagado hasta</th>
                <th className="text-right px-4 py-3 font-medium">Usuarios</th>
                <th className="text-right px-4 py-3 font-medium">Productos</th>
                <th className="text-right px-4 py-3 font-medium">Ventas 30 días</th>
                <th className="text-left px-4 py-3 font-medium">Última venta</th>
                <th className="text-left px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {negocios.map(n => (
                <tr key={n.id} className={n.activo ? '' : 'bg-red-50/40'}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 flex items-center gap-1.5"><Store size={14} className="text-gray-400"/>{n.nombre}</p>
                    <p className="text-xs text-gray-400">#{n.id}{n.rut ? ` · ${n.rut}` : ''}{n.telefono ? ` · ${n.telefono}` : ''} · desde {fecha(n.created_at)}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs">
                    {n.contacto ? <>{n.contacto}<br/></> : null}{n.email_admin || '—'}
                    {n.email_admin && (
                      <button onClick={() => nuevaClave(n)} className="mt-1 flex items-center gap-1 text-[11px] text-green-700 hover:underline">
                        <KeyRound size={11}/> Nueva clave
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select value={n.plan} onChange={e => cambiarPlan(n, e.target.value)} className="text-xs border border-gray-200 rounded-lg px-2 py-1">
                      {PLANES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    {(() => { const e = estadoPago(n); return (
                      <div className="space-y-1">
                        <p className="text-xs text-gray-700">{fechaDia(n.pagado_hasta)}</p>
                        <span className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full ${e.clase}`}>{e.texto}</span>
                        <button onClick={() => setPagoDe(n)} className="flex items-center gap-1 text-[11px] text-green-700 hover:underline">
                          <Wallet size={11}/> Registrar pago
                        </button>
                      </div>
                    ) })()}
                  </td>
                  <td className="px-4 py-3 text-right">{n.usuarios}</td>
                  <td className="px-4 py-3 text-right">{n.productos}</td>
                  <td className="px-4 py-3 text-right"><span className="font-semibold">{clp(n.total_30d)}</span><br/><span className="text-xs text-gray-400">{n.ventas_30d} ventas</span></td>
                  <td className="px-4 py-3 text-xs text-gray-500">{fecha(n.ultima_venta)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => cambiarEstado(n)}
                      className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${n.activo ? 'bg-green-50 text-green-700 hover:bg-red-50 hover:text-red-700' : 'bg-red-100 text-red-700 hover:bg-green-50 hover:text-green-700'}`}
                      title={n.activo ? 'Suspender' : 'Reactivar'}>
                      {n.activo ? <><Play size={11}/> Activo</> : <><Pause size={11}/> Suspendido</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-400">Cada negocio se bloquea solo {DIAS_GRACIA} días después de su vencimiento y se desbloquea al registrar el pago. Toca "Activo" para suspenderlo a mano. No se borra ningún dato.</p>
      </div>
      {nuevo && <NuevoNegocio clave={clave} onClose={() => setNuevo(false)} onCreado={() => cargar()}/>}
      {pagoDe && <ModalPago negocio={pagoDe} clave={clave} onClose={() => setPagoDe(null)} onGuardado={() => cargar()}/>}
    </div>
  )
}
