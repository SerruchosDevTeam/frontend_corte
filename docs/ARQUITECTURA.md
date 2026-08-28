# Arquitectura de Componentes — C.O.R.T.E. · Cervecería Cuello Negro

> Documento técnico que mapea el **Diagrama de Paquetes** (4 capas) a los archivos reales del código.
> Pensado para que un nuevo desarrollador entienda rápidamente qué hace cada archivo, dónde vive, y cómo se conectan entre sí.

---

## Índice

1. [Vista General del Proyecto](#1-vista-general-del-proyecto)
2. [Tabla Resumen — Todos los Archivos](#2-tabla-resumen--todos-los-archivos)
3. [Capa 1 — Presentación (Vistas de Usuario)](#3-capa-1--presentación-vistas-de-usuario)
4. [Capa 2 — Lógica y Estado (Cliente)](#4-capa-2--lógica-y-estado-cliente)
5. [Capa 3 — Servicios (Backend API)](#5-capa-3--servicios-backend-api)
6. [Capa 4 — Datos](#6-capa-4--datos)
7. [Componentes Reutilizables](#7-componentes-reutilizables)
8. [Flujos de Datos](#8-flujos-de-datos)
9. [Reglas de Negocio Implementadas en Código](#9-reglas-de-negocio-implementadas-en-código)

---

## 1. Vista General del Proyecto

| Aspecto | Valor |
|---------|-------|
| **Framework** | Next.js (App Router) |
| **Lenguaje** | TypeScript |
| **Estilos** | TailwindCSS + CSS custom (`theme.css`) |
| **UI Base** | shadcn/ui (48 componentes primitivos) |
| **State** | React Context (`AppProvider`) + SWR para data fetching |
| **Notificaciones** | Sonner (toasts) |
| **Iconos** | Lucide React |

### Árbol de carpetas

```
src/
├── app/                    ← Rutas de Next.js (App Router)
│   ├── layout.tsx          ← Layout raíz (HTML, AppShell)
│   ├── page.tsx            ← Redirect a /dashboard
│   ├── dashboard/page.tsx
│   ├── camara/page.tsx
│   ├── alertas/page.tsx
│   ├── ingresos/page.tsx
│   ├── inventario/page.tsx
│   ├── registro/page.tsx
│   ├── config/page.tsx
│   ├── demo-toasts/
│   └── api/                ← API Routes (mock del backend)
│       ├── pallets/route.ts
│       ├── actividad/route.ts
│       ├── config/route.ts
│       └── temperatura/route.ts
├── components/
│   ├── layout/             ← Shell, Sidebar, Provider global
│   ├── dashboard/          ← KPIs, indicador de temperatura
│   ├── camara/             ← Grid de cámara, modales de stack
│   ├── alertas/            ← Vista y lista de alertas FIFO
│   ├── ingresos/           ← Vista de lista de ingresos
│   ├── inventario/         ← Tabla de inventario
│   ├── registro/           ← Timeline de actividad
│   ├── pallets/            ← Modales/panels globales (Ingreso, Despacho, Detalle, FIFO)
│   └── ui/                 ← 48 componentes shadcn/ui
├── hooks/                  ← Custom hooks (SWR + roles)
├── lib/                    ← Lógica de negocio, types, mock store
├── styles/                 ← CSS global, theme, fonts
└── imports/                ← Assets estáticos
```

---

## 2. Tabla Resumen — Todos los Archivos

### Pages (Rutas)

| Archivo | Ruta URL | Vista que renderiza | Roles permitidos |
|---------|----------|---------------------|------------------|
| `app/page.tsx` | `/` | Redirect → `/dashboard` | Todos |
| `app/dashboard/page.tsx` | `/dashboard` | `DashboardView` | JEFE_PLANTA |
| `app/camara/page.tsx` | `/camara` | `CamaraView` | JEFE_PLANTA, PERSONAL_REPARTO |
| `app/alertas/page.tsx` | `/alertas` | `AlertasView` | JEFE_PLANTA, PERSONAL_REPARTO |
| `app/ingresos/page.tsx` | `/ingresos` | `ListaIngresosView` | JEFE_PLANTA |
| `app/inventario/page.tsx` | `/inventario` | `InventarioTable` | JEFE_PLANTA, PERSONAL_REPARTO |
| `app/registro/page.tsx` | `/registro` | `RegistroActividad` | JEFE_PLANTA |
| `app/config/page.tsx` | `/config` | Inline (parámetros FIFO) | JEFE_PLANTA |

### Componentes de Vista (negocio)

| Archivo | Qué hace | Se usa en |
|---------|----------|-----------|
| `components/layout/AppShell.tsx` | Shell principal: Sidebar + main + overlays globales | `layout.tsx` (todas las pages) |
| `components/layout/AppProvider.tsx` | Context global: pallets, actividad, modales, roles | `AppShell` |
| `components/layout/Sidebar.tsx` | Barra lateral con navegación por rol | `AppShell` |
| `components/dashboard/DashboardView.tsx` | Panel principal con KPIs + grid + alertas | `/dashboard` |
| `components/dashboard/KPICard.tsx` | Tarjeta de KPI genérica (capacidad, alertas, tránsito) | `DashboardView` |
| `components/dashboard/TemperaturaIndicator.tsx` | Indicador de temperatura de cámara con estados | `CamaraView` |
| `components/camara/CamaraView.tsx` | Vista completa de cámara + modo reorganizar | `/camara` |
| `components/camara/CamaraGrid.tsx` | Grid 4×6 de la cámara de frío (el componente central) | `DashboardView`, `CamaraView` |
| `components/camara/PalletStackModal.tsx` | Modal que muestra los niveles de una celda apilada | `CamaraGrid` |
| `components/alertas/AlertasView.tsx` | Vista completa de alertas FIFO con filtros | `/alertas` |
| `components/alertas/AlertasList.tsx` | Lista lateral de lotes para despachar | `DashboardView` |
| `components/ingresos/ListaIngresosView.tsx` | Tabla de ingresos con búsqueda y paginación | `/ingresos` |
| `components/inventario/InventarioTable.tsx` | Tabla/cards de inventario con filtros avanzados | `/inventario` |
| `components/registro/RegistroActividad.tsx` | Timeline de movimientos del día | `/registro` |
| `components/pallets/NuevoIngresoModal.tsx` | Modal de 5 pasos para registrar un pallet nuevo | Global (overlay) |
| `components/pallets/PalletDetailPanel.tsx` | Panel lateral de detalle con mini-mapa | Global (overlay) |
| `components/pallets/RegistroDespachoForm.tsx` | Formulario de despacho con destino | Global (overlay) |
| `components/pallets/AlertaFIFODialog.tsx` | Diálogo de advertencia por ruptura FIFO | `RegistroDespachoForm` |

### Hooks

| Archivo | Qué hace | Usado por |
|---------|----------|-----------|
| `hooks/usePallets.ts` | CRUD de pallets vía SWR contra `/api/pallets` | `AppProvider` |
| `hooks/useActividad.ts` | Lista de actividad vía SWR contra `/api/actividad` | `AppProvider` |
| `hooks/useTemperatura.ts` | Polling de temperatura cada 4s vía SWR | `CamaraView` (a través de `TemperaturaIndicator`) |
| `hooks/useRequireRole.ts` | Guard de acceso por rol, redirect si no tiene permiso | `DashboardView`, `ConfigPage`, `ListaIngresosView`, `RegistroActividad` |

### Lib (Lógica de Negocio)

| Archivo | Qué hace | Usado por |
|---------|----------|-----------|
| `lib/types.ts` | Interfaces TypeScript del dominio (`Pallet`, `ActivityEntry`, `ConfigFIFO`, etc.) | Todo el proyecto |
| `lib/constants.ts` | Constantes de negocio: grid, zonas, temperaturas, FIFO | Todo el proyecto |
| `lib/fifo.ts` | Motor FIFO: calcula horas restantes, estado, colores por estilo | Vistas de alertas, inventario, detalle |
| `lib/apilado.ts` | Reglas de apilado: validación de posición, inserción, compactación, movimiento | `CamaraView`, `NuevoIngresoModal`, `PalletDetailPanel`, `mock-store` |
| `lib/api.ts` | Cliente HTTP centralizado con tipado | Hooks SWR |
| `lib/mock-data.ts` | Datos iniciales para desarrollo sin backend | `mock-store`, hooks como fallback |
| `lib/mock-store.ts` | Store en memoria que simula el backend Express | API Routes |
| `lib/notifications.ts` | Wrapper de Sonner para notificaciones de dominio | `AppProvider` |

### API Routes (Mock Backend)

| Archivo | Endpoints | Operaciones |
|---------|-----------|-------------|
| `api/pallets/route.ts` | `GET /api/pallets`, `POST /api/pallets` | Listar pallets, crear pallet |
| `api/pallets/[id]/route.ts` | `PATCH /api/pallets/:id`, `POST /api/pallets/:id/despacho` | Actualizar/mover pallet, despachar |
| `api/actividad/route.ts` | `GET /api/actividad`, `POST /api/actividad` | Listar y crear entradas de actividad |
| `api/config/route.ts` | `GET /api/config`, `PUT /api/config` | Leer/actualizar configuración FIFO |
| `api/temperatura/route.ts` | `GET /api/temperatura` | Leer temperatura simulada |

### UI Base (shadcn/ui)

Los **48 componentes** en `components/ui/` son primitivos de shadcn/ui (Radix UI + TailwindCSS). Funcionan como la librería base de diseño del sistema. Los más utilizados en el proyecto son:

| Componente | Uso principal |
|------------|---------------|
| `button.tsx` | Botones en formularios y acciones |
| `card.tsx` | Contenedores de secciones |
| `dialog.tsx` | Modales (base para los dialogs custom) |
| `table.tsx` | Tabla de inventario |
| `tabs.tsx` | Filtros por pestaña en alertas |
| `select.tsx` | Selectores en formularios |
| `badge.tsx` | Tags de estilo y estado |
| `sidebar.tsx` | Base para la barra lateral |
| `sonner.tsx` | Integración con el sistema de toasts |
| `chart.tsx` | Gráficos (preparado para informes) |

> **Nota**: El proyecto no usa todos los 48 componentes aún. Muchos están instalados por defecto con shadcn/ui y quedan disponibles para uso futuro.

---

## 3. Capa 1 — Presentación (Vistas de Usuario)

Esta capa corresponde a las **8 vistas** del diagrama. Cada una es una ruta de Next.js que renderiza un componente de vista.

### 3.1 UI Login y Autenticación

**Estado**: Mock implementado con un `<select>` en el `Sidebar.tsx`.

No existe una página de login real. El sistema usa un selector de roles en la barra lateral que alterna entre `JEFE_PLANTA` y `PERSONAL_REPARTO`. El hook `useRequireRole` protege las vistas según el rol activo.

```
Sidebar.tsx → AppProvider (setRole) → useRequireRole (guard en cada vista)
```

### 3.2 UI Panel Principal (Dashboard)

**Ruta**: `/dashboard` → **Componente**: `DashboardView.tsx`

Muestra:
- **3 tarjetas KPI** (`KPICard`): Capacidad de cámara, Alertas críticas, Stock en tránsito
- **Grid de cámara** (`CamaraGrid`): Vista compacta del layout, tocable para ver detalle
- **Lista de despacho** (`AlertasList`): Pallets con alertas FIFO (ordenados por criticidad)
- **Botón "Nuevo Ingreso"**: Abre el modal global `NuevoIngresoModal`

### 3.3 UI Organización de Cámara

**Ruta**: `/camara` → **Componente**: `CamaraView.tsx`

Muestra:
- **Grid completo** (`CamaraGrid`) con labels de fila/columna
- **Modo Reorganizar**: Arrastra pallets entre celdas; los cambios quedan pendientes hasta confirmar
- **Indicador de temperatura** (`TemperaturaIndicator`): Polling cada 4s
- Al tocar un pallet → abre `PalletDetailPanel` (panel lateral)
- Si la celda tiene pallets apilados → `PalletStackModal` (muestra niveles)

### 3.4 UI Alertas FIFO y Despacho

**Ruta**: `/alertas` → **Componente**: `AlertasView.tsx`

Muestra:
- **Pills de resumen**: Contadores de críticos, preventivos, óptimos
- **Tabs de filtro**: Todos / Crítico / Preventivo / Óptimo
- **Tarjetas** con barra de progreso FIFO, acciones "Ver en Cámara" y "Despachar"

### 3.5 UI Administración de Ingresos

**Ruta**: `/ingresos` → **Componente**: `ListaIngresosView.tsx`

Muestra:
- **Barra de búsqueda** por lote, estilo o posición
- **Selector de ordenamiento**: Más reciente, más antiguo, por estilo, por prioridad FIFO
- **Cards de ingreso** con badges de estilo y FIFO
- **Paginación** (6 por página)
- Acciones placeholder: Ver detalle, Editar, Eliminar

> **Nota**: Esta vista usa datos mock locales (`MOCK[]`), no el store compartido del API.

### 3.6 UI Inventario y Mapa de Cámara

**Ruta**: `/inventario` → **Componente**: `InventarioTable.tsx`

Muestra:
- **5 tarjetas resumen**: Total pallets, En cámara, En tránsito, Reservados, Total cajas
- **Filtros básicos**: Búsqueda por lote, filtro por estilo, por estado, ordenamiento
- **Filtros avanzados** (colapsables): Por vencimiento FIFO, rango de fechas
- **Vista dual**: Cards en móvil / Tabla en desktop
- Acciones: "Ver en Cámara" y "Despachar"

### 3.7 UI Ingreso y Despacho (Registro de Actividad)

**Ruta**: `/registro` → **Componente**: `RegistroActividad.tsx`

Muestra:
- **Selector de fecha** para filtrar por día
- **3 tarjetas resumen**: Ingresos, Despachos, Movimientos del día
- **Tabs de filtro**: Todos / Ingresos / Despachos / Movimientos
- **Timeline vertical** con nodos y cards por movimiento

> **Nota**: Usa datos mock locales; solo muestra datos para la fecha de "hoy".

### 3.8 UI Configuración y Auditoría

**Ruta**: `/config` → **Componente**: Inline en `config/page.tsx`

Muestra:
- Parámetros del sistema en solo lectura, agrupados en secciones:
  - **Temperatura de Cámara**: Mín 1.0°C, Máx 4.0°C, Alerta 5.0°C
  - **Límites FIFO por Estilo**: Lager/IPA 24h, Ámbar/Stout 72h
  - **Alertas**: Crítica <6h, Preventiva <12h

---

## 4. Capa 2 — Lógica y Estado (Cliente)

### 4.1 Control de Roles y Permisos

| Archivo | Descripción |
|---------|-------------|
| `AppProvider.tsx` | Define el type `AppRole = 'JEFE_PLANTA' \| 'PERSONAL_REPARTO'` y expone `currentRole` + `setRole` |
| `Sidebar.tsx` | Filtra `menuItems` según `currentRole` → solo muestra las rutas permitidas |
| `useRequireRole.ts` | Hook guard: si el rol no está en `allowedRoles`, redirect a `/inventario` |

**Qué puede ver cada rol:**

| Vista | JEFE_PLANTA | PERSONAL_REPARTO |
|-------|:-----------:|:----------------:|
| Dashboard | ✅ | ❌ |
| Cámara | ✅ | ✅ |
| Alertas FIFO | ✅ | ✅ |
| Lista Ingresos | ✅ | ❌ |
| Inventario | ✅ | ✅ |
| Registro | ✅ | ❌ |
| Configuración | ✅ | ❌ |

### 4.2 Motor FIFO · Sugerencia Ubicación Óptima

| Archivo | Función |
|---------|---------|
| `lib/fifo.ts` | `calcularHorasRestantes()` — Horas hasta que vence un pallet según su estilo |
| `lib/fifo.ts` | `calcularEstadoFIFO()` — Retorna `'critico'` / `'preventivo'` / `'activo'` |
| `lib/fifo.ts` | `estiloColors` — Mapa de clases CSS por estilo de cerveza |
| `NuevoIngresoModal.tsx` | `sugerirUbicacion()` — Algoritmo de scoring que encuentra la mejor celda para un nuevo pallet |

**Algoritmo de sugerencia de ubicación** (en `NuevoIngresoModal.tsx`):
1. Itera todas las posiciones válidas del grid
2. Asigna puntos: +20 si está vacía, +10 por cada vecino del mismo estilo
3. Prioriza filas superiores (+3 por fila) y columnas centrales (+2)
4. Retorna la posición con mayor score

### 4.3 Validador de Ruptura FIFO

| Archivo | Función |
|---------|---------|
| `RegistroDespachoForm.tsx` | Detecta si al despachar un pallet, hay lotes más antiguos del mismo estilo en cámara |
| `AlertaFIFODialog.tsx` | Muestra la advertencia y permite confirmar o cancelar |

### 4.4 Gestor de Estado en Tiempo Real (SWR)

| Archivo | Función |
|---------|---------|
| `hooks/usePallets.ts` | SWR contra `/api/pallets`, con `fallbackData` para funcionar sin backend |
| `hooks/useActividad.ts` | SWR contra `/api/actividad`, con fallback |
| `hooks/useTemperatura.ts` | SWR contra `/api/temperatura`, con `refreshInterval: 4000` (polling cada 4s) |
| `AppProvider.tsx` | Orquesta `revalidate()` tras cada mutación (ingreso, despacho, movimiento, nota) |

---

## 5. Capa 3 — Servicios (Backend API)

### Estado actual

El backend real (Express + Prisma + MySQL) **no está implementado aún**. Las API Routes de Next.js (`src/app/api/`) actúan como mock del backend usando un store en memoria (`mock-store.ts`).

### 5.1 API Autenticación y Usuarios

**No implementada**. El mock usa `USUARIO_ACTUAL = 'Yanet C.'` como constante.

### 5.2 API Ingresos y Producción

| Endpoint | Método | Handler |
|----------|--------|---------|
| `/api/pallets` | `GET` | `mockStore.listPallets()` |
| `/api/pallets` | `POST` | `mockStore.createPallet(data)` |
| `/api/pallets/:id` | `PATCH` | `mockStore.updatePallet(id, data)` |
| `/api/pallets/:id/despacho` | `POST` | `mockStore.despacharPallet(id, destino)` |

### 5.3 API Inventario y Cámara

Compartido con la API de pallets. El endpoint `GET /api/pallets` retorna todos los pallets; el frontend filtra por estado.

### 5.4 API Movimientos y Despachos

| Endpoint | Método | Handler |
|----------|--------|---------|
| `/api/actividad` | `GET` | `mockStore.listActividad()` |
| `/api/actividad` | `POST` | `mockStore.createActividad(data)` |

### 5.5 API Configuración

| Endpoint | Método | Handler |
|----------|--------|---------|
| `/api/config` | `GET` | `mockStore.getConfig()` |
| `/api/config` | `PUT` | `mockStore.updateConfig(data)` |

### 5.6 API Temperatura (Sensor)

| Endpoint | Método | Handler |
|----------|--------|---------|
| `/api/temperatura` | `GET` | `mockStore.getTemperatura()` — Simula deriva suave ±0.4°C |

### 5.7 Cliente HTTP (`lib/api.ts`)

El cliente centralizado decide dónde apuntar:
- **Desarrollo**: `/api` (API Routes de Next.js → mock store)
- **Producción**: `NEXT_PUBLIC_API_URL` (backend Express real)

```typescript
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';
```

---

## 6. Capa 4 — Datos

### Estado actual

- **Mock Store** (`lib/mock-store.ts`): Store en memoria colgado de `globalThis` para sobrevivir al HMR de Next.js.
- **Mock Data** (`lib/mock-data.ts`): Datos iniciales (pallets y actividad) para desarrollo sin backend.
- **Base de datos**: MySQL (planificada), accedida vía Prisma ORM.

### Tipos del dominio (`lib/types.ts`)

```typescript
Pallet {
  id, lote, estilo, fechaEnvasado, posicion, estado, cantidad, envase, notasCalidad?
}

ActivityEntry {
  id, tipo, lote, estilo, fechaHora, descripcion, usuario, cantidad?
}

ConfigFIFO {
  temperatura: { min, max, alerta }
  limitesPorEstilo: Record<string, number>
  alertas: { critico, preventivo }
}
```

---

## 7. Componentes Reutilizables

Estos componentes aparecen en **más de una vista** o son instanciados globalmente.

### 7.1 `CamaraGrid` — Grid de Cámara de Frío

**Archivo**: `components/camara/CamaraGrid.tsx`

El componente más complejo y central del sistema. Renderiza un grid 4×6 con pallets coloreados por estilo, estados FIFO, y soporte de drag & drop.

| Vista que lo usa | Modo |
|------------------|------|
| `DashboardView` | Solo lectura, compacto |
| `CamaraView` | Interactivo, con reorganización y drag |

**Props principales**: `pallets`, `onPalletClick`, `selectedPallet`, `showLabels`, `modoReorganizar`, `draggingPallet`, `onCellDrop`, etc.

### 7.2 `AlertasList` — Lista de Lotes para Despachar

**Archivo**: `components/alertas/AlertasList.tsx`

Lista vertical de pallets con alertas FIFO (crítico/preventivo), ordenados por urgencia.

| Vista que lo usa | Contexto |
|------------------|----------|
| `DashboardView` | Columna lateral junto al grid |

### 7.3 `PalletDetailPanel` — Panel de Detalle de Pallet

**Archivo**: `components/pallets/PalletDetailPanel.tsx`

Panel lateral fijo (desktop) / bottom-sheet (móvil) con:
- Estado FIFO con barra de progreso
- Info del lote (estilo, cantidad, envase, fecha)
- Mini-mapa tocable para mover el pallet
- Historial de notas de calidad
- Campo para nueva nota
- Botones: Registrar Despacho, Guardar Cambios

**Instanciado globalmente** en `AppShell.tsx` → `GlobalOverlays`. Se abre desde cualquier vista que llame `selectPallet()`.

### 7.4 `NuevoIngresoModal` — Modal de Registro de Ingreso

**Archivo**: `components/pallets/NuevoIngresoModal.tsx`

Wizard de 5 pasos:
1. Seleccionar estilo de cerveza (Lager, IPA, Ámbar, Stout)
2. Datos del lote (ID, cantidad)
3. Tipo de envase (Barril, Lata)
4. Fotos del pallet (drag & drop, max 5)
5. Ubicación sugerida/manual con mini-grid interactivo

**Instanciado globalmente** en `AppShell.tsx`. Se abre desde `DashboardView` y `CamaraView`.

### 7.5 `RegistroDespachoForm` — Formulario de Despacho

**Archivo**: `components/pallets/RegistroDespachoForm.tsx`

Formulario de despacho con campo de destino obligatorio. Valida violaciones FIFO antes de confirmar.

**Instanciado globalmente** en `AppShell.tsx`. Se abre desde: `AlertasView`, `InventarioTable`, `PalletDetailPanel`.

### 7.6 `KPICard` — Tarjeta de KPI

**Archivo**: `components/dashboard/KPICard.tsx`

Tarjeta genérica con ícono, valor, trend y status cromático.

| Uso | Props |
|-----|-------|
| Capacidad de cámara | status: `normal` / `warning` |
| Alertas críticas | status: `critical` / `normal` |
| Stock en tránsito | status: `blue` |

### 7.7 `TemperaturaIndicator` — Indicador de Temperatura

**Archivo**: `components/dashboard/TemperaturaIndicator.tsx`

Chip con punto pulsante + ícono + temperatura + label. Cambia de color según umbrales:
- **Normal** (1.0–4.0°C): Verde
- **Warning** (4.0–5.0°C): Ámbar
- **Critical** (<1.0°C o >5.0°C): Rojo con `animate-ping`

### 7.8 `AlertaFIFODialog` — Diálogo de Ruptura FIFO

**Archivo**: `components/pallets/AlertaFIFODialog.tsx`

Diálogo de confirmación que se muestra cuando un despacho rompe el orden FIFO. Lista los lotes más antiguos del mismo estilo y sugiere cuál despachar primero.

### 7.9 `PalletStackModal` — Modal de Pila

**Archivo**: `components/camara/PalletStackModal.tsx`

Modal que muestra los niveles de una celda apilada (hasta `MAX_NIVELES = 4`). Permite tocar un nivel para abrir el detalle del pallet.

---

## 8. Flujos de Datos

### 8.1 Flujo: Registrar un Nuevo Ingreso

```
1. Usuario → Botón "Nuevo Ingreso" (DashboardView / CamaraView)
2. → AppProvider.openNuevoIngreso() → showNuevoIngreso = true
3. → AppShell.GlobalOverlays renderiza <NuevoIngresoModal>
4. → Usuario completa el wizard de 5 pasos y confirma
5. → NuevoIngresoModal.onConfirm(data) → AppProvider.registrarIngreso(data)
6. → usePallets.crear(dto) → api.pallets.create(dto)
7. → fetch POST /api/pallets → mockStore.createPallet(data)
8.     ├── insertarEnCelda() — desplaza pallets si ocupa un nivel existente
9.     ├── prependActividad() — registra el ingreso en el log
10.    └── retorna Pallet creado
11. → revalidate() — SWR re-fetch de /api/pallets y /api/actividad
12. → notify.ingreso(lote) — toast de confirmación
```

### 8.2 Flujo: Despachar un Pallet

```
1. Usuario → Botón "Despachar" (AlertasView / InventarioTable / PalletDetailPanel)
2. → AppProvider.despacharPallet(pallet) → palletDespachoId = pallet.id
3. → AppShell.GlobalOverlays renderiza <RegistroDespachoForm>
4. → Usuario ingresa destino y confirma
5. → RegistroDespachoForm verifica si hay lotes más antiguos del mismo estilo
6.     ├── SI hay → muestra <AlertaFIFODialog>
7.     │            └── Usuario confirma "Despachar de todos modos"
8.     └── NO hay → continúa directo
9. → AppProvider.confirmarDespacho(destino)
10. → usePallets.despachar(id, destino) → api.pallets.despachar(id, destino)
11. → fetch POST /api/pallets/:id/despacho → mockStore.despacharPallet(id, destino)
12.    ├── estado cambia a 'En Camión'
13.    └── prependActividad() — registra el despacho
14. → revalidate() + notify.despacho()
```

### 8.3 Flujo: Reorganizar Pallets en Cámara

```
1. Usuario → Botón "Reorganizar" (CamaraView, solo JEFE_PLANTA)
2. → modoReorganizar = true
3. → Usuario toca un pallet → movingPallet = pallet
4. → Usuario arrastra o toca celda destino
5. → CamaraView.applyDrop() valida:
   ├── esPosicionValida(row, col, envase) — zona correcta para el tipo
   ├── puedeApilar(stack, nuevo, row, col) — reglas de apilado
   └── Agrega movimiento a moves[]
6. → Grid se actualiza con projected (aplicarMovimiento en cascada)
7. → Al salir del modo → diálogo "¿Desea guardar los cambios?"
8. → handleConfirmAceptar():
   └── Ejecuta actualizarPallet() para cada movimiento pendiente → API → revalidate
```

### 8.4 Flujo: Polling de Temperatura

```
1. useTemperatura() → SWR con refreshInterval: 4000
2. → fetch GET /api/temperatura cada 4s
3. → mockStore.getTemperatura() — deriva ±0.4°C respecto al valor anterior
4. → TemperaturaIndicator renderiza con colores según umbrales
```

---

## 9. Reglas de Negocio Implementadas en Código

### 9.1 FIFO — First In, First Out (`lib/fifo.ts` + `lib/constants.ts`)

| Regla | Implementación | Constante |
|-------|----------------|-----------|
| Tiempo máximo por estilo | `FIFO_LIMITES_HORAS`: Lager 24h, IPA 24h, Ámbar 72h, Stout 72h | `constants.ts:6-11` |
| Alerta crítica | `< 6h restantes` → estado `'critico'` | `ALERTA_CRITICA_HORAS = 6` |
| Alerta preventiva | `< 12h restantes` → estado `'preventivo'` | `ALERTA_PREVENTIVA_HORAS = 12` |
| Ruptura FIFO | Al despachar, si hay lotes más antiguos del mismo estilo en cámara → alerta | `RegistroDespachoForm.tsx` |

### 9.2 Apilado de Pallets (`lib/apilado.ts`)

| Regla | Función | Descripción |
|-------|---------|-------------|
| Máximo niveles | `puedeApilar()` | `MAX_NIVELES = 4` por defecto, con overrides por posición |
| Lata no se apila | `puedeApilar()` | Si `envase === 'Lata'` y `stack.length > 0` → false |
| Lata nunca debajo | `puedeApilar()` | Si algún pallet en la torre es Lata → no se puede apilar encima |
| Desplazamiento al insertar | `insertarEnCelda()` | Al ingresar en nivel ocupado, los pallets superiores se desplazan +1 |
| Compactación al sacar | `compactarCelda()` | Al sacar un pallet, los niveles se re-numeran sin huecos |
| Movimiento completo | `aplicarMovimiento()` | Compacta origen + desplaza destino + reubica el pallet |

### 9.3 Zonas de la Cámara (`lib/constants.ts`)

```
Grid 4×6 (A1-D6):
┌──────────────────────────────────────┐
│  Cols 1-3 (idx 0-2)  │  Cols 4-6 (idx 3-5)  │
│  ZONA LATAS           │  ZONA BARRILES        │
│  Filas A-C (idx 0-2) │  Filas A-C (idx 0-2) │
├──────────────────────────────────────┤
│  D1: BLOQUEADO        │  D4: BLOQUEADO        │
│  (Estante Lúpulos)    │  D5: BLOQUEADO        │
│  D2: SOLO LATAS       │  D6: BLOQUEADO        │
│  D3: MULTI-USO        │                       │
└──────────────────────────────────────┘
```

| Regla | Constantes |
|-------|------------|
| Lata solo en cols 1-3, filas A-C | `LATAS_COL_MIN=0`, `LATAS_COL_MAX=2`, `LATAS_ROW_MAX=2` |
| Barril solo en cols 4-6, filas A-C | `BARRILES_COL_MIN=3`, `BARRILES_COL_MAX=5` |
| Zona multi-uso: fila D, cols 1-3 | `MULTI_USO_ROW=3`, `MULTI_USO_COL_MIN=0`, `MULTI_USO_COL_MAX=2` |
| D1 bloqueada (Lúpulos) | `POSICIONES_BLOQUEADAS` incluye `{row:3, col:0}` |
| D4, D5, D6 no existen | `POSICIONES_BLOQUEADAS` incluye `{row:3, col:3..5}` |
| D2 solo latas | `POSICION_SOLO_LATAS = [{row:3, col:1}]` |
| Overrides de niveles | B4→max 3, C4→max 2, D3→max 2 | `MAX_NIVELES_POSICION` |

### 9.4 Temperatura de Cámara (`lib/constants.ts`)

| Parámetro | Valor |
|-----------|-------|
| Rango operativo | 1.0°C – 4.0°C |
| Umbral de alerta | > 5.0°C |
| Simulación | Deriva ±0.4°C por petición, clampea entre 0.5°C y 6.0°C |

---

> **Siguiente paso**: Cuando se implemente el backend Express real, las API Routes de Next.js dejan de usarse. El cliente `lib/api.ts` apuntará a `NEXT_PUBLIC_API_URL` (Express), y Prisma ORM conectará con MySQL.
