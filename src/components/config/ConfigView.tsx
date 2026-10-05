'use client';

import { useState, type ReactNode, type FormEvent } from 'react';
import useSWR, { mutate } from 'swr';
import { COLORES_CERVEZA_KEY } from '@/hooks/useColoresCerveza';
import { PARAMETROS_KEY } from '@/hooks/useParametros';
import { COLORES_CERVEZA, colorPredeterminado } from '@/lib/colores-cerveza';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { notify } from '@/lib/notifications';
import { Settings, ShieldCheck, Package, Beer, Bell, BellOff, PackageCheck, PackageX, CircleCheck, CircleX, Plus, Pencil, Loader2, Gauge } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { configApi, type Envase, type Cerveza, type AlertaConfig, type Parametros } from '@/lib/config-api';

const primary = 'inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium disabled:opacity-40';
const secondary = 'inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#363636] text-gray-300 hover:bg-[#292929] text-sm disabled:opacity-40 disabled:cursor-not-allowed';
const input = 'mt-2 w-full bg-[#111111] border border-[#363636] rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-amber-600';
const cell = 'px-4 py-3.5 text-sm text-gray-300';
const tipos = { STOCK_MINIMO: 'Stock mínimo', STOCK_MAXIMO: 'Stock máximo', VENCIMIENTO: 'Vencimiento', ORDEN: 'FEFO / Orden' };
const permisos = ['Consultar inventario', 'Ver cámara y alertas', 'Ingresos y despachos', 'Administrar usuarios', 'Configuración'];
const cargos = ['Jefe de planta', 'Ayudante', 'Calidad', 'Personal de reparto'];

type StatusTarget = { tipo: 'envase'; row: Envase } | { tipo: 'cerveza'; row: Cerveza } | { tipo: 'alerta'; row: AlertaConfig };
const labels = { envase: 'Envase', cerveza: 'Cerveza', alerta: 'Alerta' };

type Editor = { tipo: 'envase'; row?: Envase } | { tipo: 'cerveza'; row?: Cerveza } | { tipo: 'alerta'; row?: AlertaConfig };

/** Umbrales y capacidades de la cámara (DPO-010): cada campo con su texto y unidad. */
const camposParametros: { campo: keyof Parametros; label: string; unidad: string; min: number; max: number }[] = [
  { campo: 'vencimientoCriticoDias', label: 'Vencimiento crítico', unidad: 'días o menos para vencer', min: 0, max: 3650 },
  { campo: 'vencimientoPreventivoDias', label: 'Vencimiento preventivo', unidad: 'días o menos para vencer', min: 0, max: 3650 },
  { campo: 'fueraDeFrioCriticoHoras', label: 'Fuera de frío crítico', unidad: 'horas restantes en el patio (menos de)', min: 0, max: 720 },
  { campo: 'fueraDeFrioPreventivoHoras', label: 'Fuera de frío preventivo', unidad: 'horas restantes en el patio (menos de)', min: 0, max: 720 },
  { campo: 'maxNivelesTorre', label: 'Niveles por torre', unidad: 'pallets apilados como máximo', min: 1, max: 4 },
  { campo: 'capacidadCamara', label: 'Capacidad de la cámara', unidad: 'pallets', min: 1, max: 1000 },
];

function Section({ title, description, icon, action, children }: { title: string; description: string; icon: ReactNode; action: ReactNode; children: ReactNode }) {
  return <section className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
    <div className="p-4 border-b border-[#2a2a2a] flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-start gap-3"><span className="text-amber-400 mt-0.5">{icon}</span><div><h3 className="text-white font-semibold text-sm">{title}</h3><p className="text-gray-400 text-xs mt-1">{description}</p></div></div>{action}
    </div>{children}
  </section>;
}
function Table({ title, headers, children }: { title: string; headers: string[]; children: ReactNode }) {
  return <div className="overflow-x-auto"><table aria-label={title} className="w-full text-left"><thead className="bg-[#151515] text-gray-400 text-xs"><tr>{headers.map(header => <th key={header} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">{header}</th>)}</tr></thead><tbody className="divide-y divide-[#2a2a2a]">{children}</tbody></table></div>;
}
function State({ loading, error, empty, retry }: { loading: boolean; error: unknown; empty: boolean; retry: () => void }) {
  if (error) return <div role="alert" className="p-4 text-red-400 text-sm">{error instanceof Error ? error.message : 'No se pudieron cargar los datos.'}<button onClick={retry} className={`${secondary} ml-3`}>Reintentar</button></div>;
  if (loading) return <p role="status" className="p-4 text-gray-400 text-sm flex items-center gap-2"><Loader2 size={16} className="animate-spin" />Cargando registros…</p>;
  if (empty) return <p className="p-4 text-gray-400 text-sm">Aún no hay registros. Agrega el primero con el botón superior.</p>;
  return null;
}
function Status({ active, label, onClick, disabled }: { active: boolean; label: string; onClick: () => void; disabled: boolean }) {
  return <div className="flex items-center gap-2">
    <button type="button" role="switch" aria-checked={active} aria-label={`Estado de ${label}`} disabled={disabled} onClick={onClick}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50 ${active ? 'bg-amber-600' : 'bg-gray-600'}`}>
      <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${active ? 'translate-x-6' : 'translate-x-1'}`} />
    </button><span className={active ? 'text-emerald-400' : 'text-gray-400'}>{active ? 'Activo' : 'Inactivo'}</span>
  </div>;
}
function Edit({ label, onClick }: { label: string; onClick: () => void }) {
  return <button className={secondary} aria-label={`Editar ${label}`} onClick={onClick}><Pencil size={14} />Editar</button>;
}

export function ConfigView() {
  const envases = useSWR('config/envases', configApi.envases);
  const cervezas = useSWR('config/cervezas', configApi.cervezas);
  const alertas = useSWR('config/alertas', configApi.alertas);
  const parametros = useSWR(PARAMETROS_KEY, configApi.parametros);
  const [editandoParametros, setEditandoParametros] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [statusTarget, setStatusTarget] = useState<StatusTarget | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const refresh = async (kind: Editor['tipo']) => {
    try {
      // Los parámetros incluyen la cantidad por envase y las reglas activas: se recargan siempre.
      await parametros.mutate();
      if (kind === 'envase') await envases.mutate();
      if (kind === 'cerveza') { await Promise.all([cervezas.mutate(), mutate(COLORES_CERVEZA_KEY), mutate('config/cervezas-activas') ]); }
      if (kind === 'alerta') await alertas.mutate();
    } catch {
      notify.error('Los cambios se guardaron, pero falló la actualización de la lista. Usa Reintentar.');
    }
  };
  const saved = async (kind: Editor['tipo']) => { setEditor(null); await refresh(kind); };
  const openStatus = (target: StatusTarget) => { setStatusError(''); setStatusTarget(target); };
  const confirmStatus = async () => {
    if (!statusTarget || savingStatus) return;
    setSavingStatus(true); setStatusError('');
    const target = statusTarget;
    const activo = !target.row.activo;
    try {
      if (target.tipo === 'envase') {
        const updated = await configApi.estadoEnvase(target.row.idEnvase, activo);
        await envases.mutate(rows => rows?.map(row => row.idEnvase === updated.idEnvase ? updated : row), { revalidate: false });
        await parametros.mutate();
      } else if (target.tipo === 'cerveza') {
        const updated = await configApi.estadoCerveza(target.row.idCerveza, activo);
        await cervezas.mutate(rows => rows?.map(row => row.idCerveza === updated.idCerveza ? updated : row), { revalidate: false });
        await mutate('config/cervezas-activas');
      } else {
        const updated = await configApi.estadoAlerta(target.row.clave, activo);
        await alertas.mutate(rows => rows?.map(row => row.clave === updated.clave ? updated : row), { revalidate: false });
        await parametros.mutate();
      }
      const name = target.tipo === 'envase' ? target.row.nombreEnvase : target.tipo === 'cerveza' ? target.row.nombreCerveza : target.row.nombre;
      notify.configuracion(`${labels[target.tipo]} ${activo ? 'activad' : 'desactivad'}${target.tipo === 'envase' ? 'o' : 'a'}`, name);
      setStatusTarget(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo cambiar el estado.';
      setStatusError(message); notify.error(`Falló el cambio de estado: ${message}`);
    } finally { setSavingStatus(false); }
  };
  return <div className="p-4 sm:p-8 max-w-7xl space-y-6">
    <div><h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>Configuración</h2><p className="text-gray-400 text-sm">Permisos, catálogos, umbrales y tipos de alertas del sistema</p></div>
    <Section title="Permisos de usuarios" description="Accesos actuales a las secciones por cargo. Solo consulta por ahora." icon={<ShieldCheck size={18} />} action={<button disabled className={secondary} title="Los cargos son de solo consulta por ahora"><Plus size={16} />Nuevo cargo</button>}>
      <Table title="Permisos por cargo" headers={['Cargo', ...permisos, 'Editar']}>
        {cargos.map((cargo, index) => <tr key={cargo}><th scope="row" className={`${cell} font-medium whitespace-nowrap`}>{cargo}</th>{permisos.map((permiso, i) => <td key={permiso} className={cell}><input type="checkbox" checked={index === 0 || i < 2} disabled aria-label={`${cargo}: ${permiso}`} className="w-4 h-4 accent-amber-500" /></td>)}<td className={cell}><button disabled className={secondary} aria-label={`Editar permisos de ${cargo}`} title="Solo consulta por ahora"><Pencil size={14} />Editar</button></td></tr>)}
      </Table>
    </Section>
    <Section title="Umbrales y capacidad de la cámara" description="Los usan las alertas Vencimiento (cámara) y Fuera de frío (patio), la cámara y el ingreso. Los cambios se aplican de inmediato." icon={<Gauge size={18} />} action={<button className={primary} disabled={!parametros.data} onClick={() => setEditandoParametros(true)}><Pencil size={16} />Editar</button>}>
      <Table title="Umbrales y capacidad de la cámara" headers={['Parámetro', 'Valor']}>
        {parametros.data && camposParametros.map(({ campo, label, unidad }) => <tr key={campo}><th scope="row" className={`${cell} font-medium text-left`}>{label}</th><td className={cell}><span className="text-amber-400">{parametros.data![campo]}</span> {unidad}</td></tr>)}
      </Table><State loading={parametros.isLoading} error={parametros.error} empty={false} retry={() => void parametros.mutate()} />
    </Section>
    <Section title="Tipos de envase" description="Envases registrados y su cantidad máxima por pallet (el ingreso propone el pallet completo)." icon={<Package size={18} />} action={<button className={primary} onClick={() => setEditor({ tipo: 'envase' })}><Plus size={16} />Nuevo envase</button>}>
      <Table title="Tipos de envase" headers={['Envase', 'Cantidad máx. por pallet', 'Estado', 'Editar']}>
        {envases.data?.map(row => <tr key={row.idEnvase}><td className={cell}>{row.nombreEnvase}</td><td className={cell}>{row.cantidadMaxima}</td><td className={cell}><Status active={row.activo} label={row.nombreEnvase} disabled={savingStatus} onClick={() => openStatus({ tipo: 'envase', row })} /></td><td className={cell}><Edit label={row.nombreEnvase} onClick={() => setEditor({ tipo: 'envase', row })} /></td></tr>)}
      </Table><State loading={envases.isLoading} error={envases.error} empty={!envases.data?.length} retry={() => void envases.mutate()} />
    </Section>
    <Section title="Tipos de cerveza" description="Vida útil y tiempo máximo fuera de cámara para cada cerveza." icon={<Beer size={18} />} action={<button className={primary} onClick={() => setEditor({ tipo: 'cerveza' })}><Plus size={16} />Nueva cerveza</button>}>
      <Table title="Tipos de cerveza" headers={['Cerveza', 'Colores', 'Vida útil', 'Máx. fuera de cámara', 'Estado', 'Editar']}>
        {cervezas.data?.map(row => <tr key={row.idCerveza}><td className={cell}>{row.nombreCerveza}</td><td className={cell}><span className="inline-flex items-center gap-2"><span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: row.color }} />{COLORES_CERVEZA.find(c => c.color === row.color)?.nombre ?? row.color}</span></td><td className={cell}>{row.vidaUtil} días</td><td className={cell}>{row.horasMaxFueraACamara} horas</td><td className={cell}><Status active={row.activo} label={row.nombreCerveza} disabled={savingStatus} onClick={() => openStatus({ tipo: 'cerveza', row })} /></td><td className={cell}><Edit label={row.nombreCerveza} onClick={() => setEditor({ tipo: 'cerveza', row })} /></td></tr>)}
      </Table><State loading={cervezas.isLoading} error={cervezas.error} empty={!cervezas.data?.length} retry={() => void cervezas.mutate()} />
    </Section>
    <Section title="Tipos de alertas" description="Las reglas activas se evalúan en Alertas: stock y vencimiento muestran un aviso, y FEFO / FIFO define el orden de salida al despachar." icon={<Bell size={18} />} action={<button className={primary} onClick={() => setEditor({ tipo: 'alerta' })}><Plus size={16} />Nueva alerta</button>}>
      <Table title="Tipos de alertas" headers={['Alerta', 'Tipo', 'Umbral / Orden', 'Estado', 'Editar']}>
        {alertas.data?.map(row => <tr key={row.clave}><td className={cell}>{row.nombre}</td><td className={cell}>{tipos[row.tipo]}</td><td className={cell}><span className="text-amber-400">{row.tipo === 'ORDEN' ? row.orden === 'FEFO' ? 'FEFO · Primero en vencer' : 'FIFO · Primero en ingresar' : row.valor === null ? 'Sin configurar' : `${row.valor} ${row.tipo === 'VENCIMIENTO' ? 'días antes' : 'unidades'}`}</span></td><td className={cell}><Status active={row.activo} label={row.nombre} disabled={savingStatus} onClick={() => openStatus({ tipo: 'alerta', row })} /></td><td className={cell}><Edit label={row.nombre} onClick={() => setEditor({ tipo: 'alerta', row })} /></td></tr>)}
      </Table><State loading={alertas.isLoading} error={alertas.error} empty={!alertas.data?.length} retry={() => void alertas.mutate()} />
    </Section>
    {statusTarget && <Dialog open onOpenChange={open => { if (!open && !savingStatus) setStatusTarget(null); }}>
      <DialogContent className="bg-[#1a1a1a] border-[#2a2a2a] text-white rounded-2xl sm:max-w-lg" aria-busy={savingStatus}>
        <div className={`w-20 h-20 mx-auto mt-4 mb-2 rounded-2xl flex items-center justify-center ${statusTarget.row.activo ? 'bg-amber-600/20 text-amber-400' : 'bg-emerald-600/20 text-emerald-400'}`}>
          {statusTarget.tipo === 'envase' ? (statusTarget.row.activo ? <PackageX size={40} /> : <PackageCheck size={40} />) : statusTarget.tipo === 'cerveza' ? <span className="relative"><Beer size={40} />{statusTarget.row.activo ? <CircleX size={20} className="absolute -bottom-2 -right-2" /> : <CircleCheck size={20} className="absolute -bottom-2 -right-2" />}</span> : statusTarget.row.activo ? <BellOff size={40} /> : <Bell size={40} />}
        </div>
        <DialogTitle className="text-center text-2xl leading-snug">¿Seguro de {statusTarget.row.activo ? 'desactivar' : 'activar'} {statusTarget.tipo === 'envase' ? 'el envase' : statusTarget.tipo === 'cerveza' ? 'la cerveza' : 'la alerta'} {statusTarget.tipo === 'envase' ? statusTarget.row.nombreEnvase : statusTarget.tipo === 'cerveza' ? statusTarget.row.nombreCerveza : statusTarget.row.nombre}?</DialogTitle>
        <DialogDescription className="text-center text-gray-400 leading-relaxed">
          {statusTarget.tipo === 'alerta'
            ? `La regla de alerta quedará ${statusTarget.row.activo ? 'inactiva' : 'activa'} y ${statusTarget.row.activo ? 'dejará de evaluarse' : 'se evaluará'} en Alertas. Sus parámetros se conservarán.`
            : `El tipo de ${statusTarget.tipo} quedará ${statusTarget.row.activo ? 'inactivo' : 'activo'} en el catálogo. Sus datos y los registros existentes se conservarán. Podrás cambiar su estado nuevamente cuando lo necesites.`}
        </DialogDescription>
        {statusError && <p role="alert" className="text-center text-red-400 text-sm">{statusError}</p>}
        <div className="pt-5 mt-2 border-t border-[#2a2a2a] flex gap-3 justify-center">
          <button autoFocus disabled={savingStatus} onClick={() => setStatusTarget(null)} className={`${secondary} px-7 py-3.5 rounded-xl`}>Cancelar</button>
          <button disabled={savingStatus} onClick={confirmStatus} className={`${primary} px-7 py-3.5 rounded-xl`}>{savingStatus && <Loader2 size={15} className="animate-spin" />}{savingStatus ? 'Guardando…' : 'Aceptar'}</button>
        </div>
      </DialogContent>
    </Dialog>}
    {editandoParametros && parametros.data && <ParametrosEditor actuales={parametros.data} onClose={() => setEditandoParametros(false)} onSaved={async () => { setEditandoParametros(false); await refresh('alerta'); }} />}
    {editor && <ConfigEditor editor={editor} onClose={() => setEditor(null)} onSaved={() => saved(editor.tipo)} />}
  </div>;
}

function ConfigEditor({ editor, onClose, onSaved }: { editor: Editor; onClose: () => void; onSaved: () => Promise<void> }) {
  const [nombre, setNombre] = useState(editor.tipo === 'envase' ? editor.row?.nombreEnvase ?? '' : editor.tipo === 'cerveza' ? editor.row?.nombreCerveza ?? '' : editor.row?.nombre ?? '');
  const [color, setColor] = useState(editor.tipo === 'cerveza' ? editor.row?.color ?? colorPredeterminado(editor.row?.nombreCerveza ?? '') : COLORES_CERVEZA[0].color);
  const [activo, setActivo] = useState(editor.row?.activo ?? true);
  const [cantidadMaxima, setCantidadMaxima] = useState(editor.tipo === 'envase' ? String(editor.row?.cantidadMaxima ?? '') : '');
  const [vidaUtil, setVidaUtil] = useState(editor.tipo === 'cerveza' ? String(editor.row?.vidaUtil ?? '') : '');
  const [horas, setHoras] = useState(editor.tipo === 'cerveza' ? String(editor.row?.horasMaxFueraACamara ?? '') : '');
  const [tipo, setTipo] = useState<AlertaConfig['tipo']>(editor.tipo === 'alerta' ? editor.row?.tipo ?? 'STOCK_MINIMO' : 'STOCK_MINIMO');
  const [valor, setValor] = useState(editor.tipo === 'alerta' ? String(editor.row?.valor ?? '') : '');
  const [orden, setOrden] = useState<AlertaConfig['orden']>(editor.tipo === 'alerta' ? editor.row?.orden ?? 'FEFO' : 'FEFO');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError(''); setSaving(true);
    try {
      if (editor.tipo === 'envase') await configApi.guardarEnvase({ nombreEnvase: nombre.trim(), cantidadMaxima: Number(cantidadMaxima), activo }, editor.row?.idEnvase);
      if (editor.tipo === 'cerveza') await configApi.guardarCerveza({ nombreCerveza: nombre.trim(), color, activo, vidaUtil: Number(vidaUtil), horasMaxFueraACamara: Number(horas) }, editor.row?.idCerveza);
      if (editor.tipo === 'alerta') await configApi.guardarAlerta({ nombre: nombre.trim(), activo, tipo, valor: tipo === 'ORDEN' ? null : Number(valor), orden }, editor.row?.clave);
    } catch (err) { const message = err instanceof Error ? err.message : 'No se pudo guardar.'; setError(message); notify.error(`Falló el guardado de ${editor.tipo}: ${message}`); setSaving(false); return; }
    notify.configuracion(`${labels[editor.tipo]} ${editor.row ? 'actualizad' : 'cread'}${editor.tipo === 'envase' ? 'o' : 'a'}`, nombre.trim());
    setSaving(false);
    await onSaved();
  }
  const title = `${editor.row ? 'Editar' : editor.tipo === 'envase' ? 'Nuevo' : 'Nueva'} ${editor.tipo}`;
  return <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
    <DialogContent className="bg-[#1a1a1a] border-[#2a2a2a] text-white rounded-2xl max-h-[90vh] overflow-y-auto">
      <DialogTitle className="flex items-center gap-2"><Settings size={18} className="text-amber-400" />{title}</DialogTitle>
      <DialogDescription className="text-gray-400">Completa los datos y guarda los cambios.</DialogDescription>
      <form onSubmit={submit} aria-busy={saving}>
        <fieldset disabled={saving} className="space-y-4">
          <label className="block text-sm text-gray-300">Nombre<input autoFocus required maxLength={100} value={nombre} onChange={e => setNombre(e.target.value)} className={input} /></label>
          {editor.tipo === 'envase' && <label className="block text-sm text-gray-300">Cantidad máxima por pallet<input type="number" required min={1} max={1000} step={1} value={cantidadMaxima} onChange={e => setCantidadMaxima(e.target.value)} className={input} /></label>}
          {editor.tipo === 'cerveza' && <><div className="text-sm text-gray-300"><label id="cerveza-color-label">Color</label><Select value={color} onValueChange={setColor} disabled={saving}><SelectTrigger aria-labelledby="cerveza-color-label" className="mt-2 bg-[#111111] border-[#363636] text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[#1a1a1a] text-white border-[#363636]">{[...COLORES_CERVEZA, ...(!COLORES_CERVEZA.some(c => c.color === color) ? [{ nombre: color, color }] : [])].map(c => <SelectItem key={c.color} value={c.color}><span className="inline-flex items-center gap-2"><span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: c.color }} />{c.nombre}</span></SelectItem>)}</SelectContent></Select></div><label className="block text-sm text-gray-300">Vida útil (días)<input type="number" required min={1} max={2147483647} step={1} value={vidaUtil} onChange={e => setVidaUtil(e.target.value)} className={input} /></label><label className="block text-sm text-gray-300">Máximo fuera de cámara (horas)<input type="number" required min={1} max={2147483647} step={1} value={horas} onChange={e => setHoras(e.target.value)} className={input} /></label><p className="text-xs text-gray-400">Cambiar la vida útil no modifica las fechas de vencimiento de pallets ya registrados.</p></>}
          {editor.tipo === 'alerta' && <><label className="block text-sm text-gray-300">Tipo de alerta<span className="mt-2 flex items-center bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-2.5 focus-within:border-amber-500"><select value={tipo} onChange={e => setTipo(e.target.value as AlertaConfig['tipo'])} className="w-full bg-transparent text-white text-sm focus:outline-none">{Object.entries(tipos).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></span></label>{tipo === 'ORDEN' ? <label className="block text-sm text-gray-300">Orden de salida<select value={orden} onChange={e => setOrden(e.target.value as AlertaConfig['orden'])} className={input}><option value="FEFO">FEFO — Primero en vencer</option><option value="FIFO">FIFO — Primero en ingresar</option></select></label> : <label className="block text-sm text-gray-300">{tipo === 'VENCIMIENTO' ? 'Anticipación al vencimiento (días)' : 'Umbral de stock (unidades)'}<input type="number" required min={0} max={2147483647} step={1} value={valor} onChange={e => setValor(e.target.value)} className={input} /></label>}</>}
          {editor.row && <label className="flex items-center gap-2 text-sm text-gray-300"><input type="checkbox" checked={activo} onChange={e => setActivo(e.target.checked)} className="accent-amber-500 w-4 h-4" />Registro activo</label>}
          {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
          <div className="flex justify-end gap-3 pt-4 border-t border-[#2a2a2a]"><button type="button" onClick={onClose} className={secondary}>Cancelar</button><button type="submit" className={primary}>{saving && <Loader2 size={16} className="animate-spin" />}{saving ? 'Guardando…' : 'Guardar cambios'}</button></div>
        </fieldset>
      </form>
    </DialogContent>
  </Dialog>;
}

function ParametrosEditor({ actuales, onClose, onSaved }: { actuales: Parametros; onClose: () => void; onSaved: () => Promise<void> }) {
  const [valores, setValores] = useState<Record<keyof Parametros, string>>(() =>
    Object.fromEntries(camposParametros.map(({ campo }) => [campo, String(actuales[campo])])) as Record<keyof Parametros, string>);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const critico = Number(valores.vencimientoCriticoDias);
  const preventivo = Number(valores.vencimientoPreventivoDias);
  const ordenInvalido = (valores.vencimientoCriticoDias !== '' && valores.vencimientoPreventivoDias !== '' && critico >= preventivo)
    || (valores.fueraDeFrioCriticoHoras !== '' && valores.fueraDeFrioPreventivoHoras !== '' && Number(valores.fueraDeFrioCriticoHoras) >= Number(valores.fueraDeFrioPreventivoHoras));
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || ordenInvalido) return;
    setError(''); setSaving(true);
    try {
      await configApi.guardarParametros(Object.fromEntries(camposParametros.map(({ campo }) => [campo, Number(valores[campo])])) as unknown as Parametros);
    } catch (err) { const message = err instanceof Error ? err.message : 'No se pudo guardar.'; setError(message); notify.error(`Falló el guardado de los umbrales: ${message}`); setSaving(false); return; }
    notify.configuracion('Umbrales actualizados', 'Alertas, cámara e ingreso usan los nuevos valores');
    setSaving(false);
    await onSaved();
  }
  return <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
    <DialogContent className="bg-[#1a1a1a] border-[#2a2a2a] text-white rounded-2xl max-h-[90vh] overflow-y-auto">
      <DialogTitle className="flex items-center gap-2"><Gauge size={18} className="text-amber-400" />Umbrales y capacidad</DialogTitle>
      <DialogDescription className="text-gray-400">Los pallets ya registrados conservan su fecha de vencimiento; solo cambia cómo se clasifican.</DialogDescription>
      <form onSubmit={submit} aria-busy={saving}>
        <fieldset disabled={saving} className="space-y-4">
          {camposParametros.map(({ campo, label, unidad, min, max }, i) => <label key={campo} className="block text-sm text-gray-300">{label} <span className="text-gray-500">({unidad})</span>
            <input autoFocus={i === 0} type="number" required min={min} max={max} step={1} value={valores[campo]} onChange={e => setValores(v => ({ ...v, [campo]: e.target.value }))} className={input} /></label>)}
          {ordenInvalido && <p role="alert" className="text-red-400 text-sm">En cada alerta, el umbral crítico debe ser menor que el preventivo.</p>}
          {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
          <div className="flex justify-end gap-3 pt-4 border-t border-[#2a2a2a]"><button type="button" onClick={onClose} className={secondary}>Cancelar</button><button type="submit" disabled={ordenInvalido} className={primary}>{saving && <Loader2 size={16} className="animate-spin" />}{saving ? 'Guardando…' : 'Guardar cambios'}</button></div>
        </fieldset>
      </form>
    </DialogContent>
  </Dialog>;
}
