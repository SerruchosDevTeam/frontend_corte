# Cervecería Cuello Negro — Sistema FIFO de Cámara de Frío

Sistema de gestión de inventario con lógica **FIFO (First In, First Out)** para la cámara de frío de Cervecería Cuello Negro. Permite al operario visualizar, ingresar, mover y despachar pallets de cerveza en tiempo real, con alertas automáticas según el tiempo transcurrido desde el envasado.

> **Origen:** Prototipo diseñado en [Figma](https://www.figma.com/design/0955ljFb1BOJKSOcYenG60/Redise%C3%B1ar-sidebar-y-requisitos-UX), migrado a Next.js 14 con App Router para preparar su integración con un backend Express.js.

---

## Índice

- [Quick Start](#quick-start)
- [Stack Tecnológico](#stack-tecnológico)
- [Arquitectura General](#arquitectura-general)
- [Estructura de Carpetas](#estructura-de-carpetas)
- [Capas del Sistema](#capas-del-sistema)
  - [1. Páginas (App Router)](#1-páginas-app-router)
  - [2. Componentes](#2-componentes)
  - [3. Hooks](#3-hooks)
  - [4. Capa de Datos (lib/)](#4-capa-de-datos-lib)
  - [5. API Routes (Mock Backend)](#5-api-routes-mock-backend)
  - [6. Estilos](#6-estilos)
- [Reglas de Negocio FIFO](#reglas-de-negocio-fifo)
- [API Reference](#api-reference)
- [Flujos de Datos](#flujos-de-datos)
- [Variables de Entorno](#variables-de-entorno)
- [Integración con Backend Express](#integración-con-backend-express)
- [Contexto de Uso y Decisiones UX](#contexto-de-uso-y-decisiones-ux)

---

## Quick Start

### Con Node.js / npm

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo (http://localhost:3000)
npm run dev

# Build de producción
npm run build

# Servir build de producción
npm start
```

### Con Docker

```bash
# 1. Construir la imagen de Docker
docker build -t frontend-corte .

# 2. Correr el contenedor en segundo plano (puerto 3000)
docker run -p 3000:3000 --name frontend-corte-app frontend-corte
```

No se requiere backend externo. Las API routes de Next.js incluyen un **mock store en memoria** que simula todas las operaciones CRUD con datos de ejemplo.

---

## Stack Tecnológico

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Framework | Next.js (App Router) | 14.2 |
| UI | React | 18.3 |
| Lenguaje | TypeScript | 5.6 |
| Estilos | Tailwind CSS | 4.1 |
| Componentes UI | shadcn/ui (Radix primitives) | — |
| Iconos | Lucide React | 0.487 |
| Animaciones | Motion (Framer Motion) | 12.23 |
| Data Fetching | SWR | 2.3 |
| Toasts | Sonner | 2.0 |
| Formularios | React Hook Form | 7.55 |

---

## Arquitectura General

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                             │
│                                                             │
│  ┌──────────┐  ┌──────────────────────────────────────────┐ │
│  │ Sidebar  │  │                  <main>                  │ │
│  │ (Links)  │  │  ┌─────────────────────────────────────┐ │ │
│  │          │  │  │        Page Component               │ │ │
│  │ /dashb.  │  │  │  (usa useApp() para datos globales) │ │ │
│  │ /camara  │  │  └────────────────┬────────────────────┘ │ │
│  │ /alertas │  │                   │                      │ │
│  │ /invent. │  │  ┌────────────────▼────────────────────┐ │ │
│  │ /regist. │  │  │      AppProvider (Context)          │ │ │
│  │ /config  │  │  │  pallets · actividad · temperatura  │ │ │
│  │          │  │  │  selectedPallet · showNuevoIngreso   │ │ │
│  └──────────┘  │  └────────────────┬────────────────────┘ │ │
│                │                   │                      │ │
│  ┌─────────────────────────────────▼──────────────────┐   │ │
│  │            Hooks (SWR + fallback mock)             │   │ │
│  │  usePallets · useActividad · useTemperatura        │   │ │
│  └─────────────────────────┬──────────────────────────┘   │ │
│                            │ fetch()                      │ │
└────────────────────────────┼──────────────────────────────┘ │
                             │                                │
                ┌────────────▼────────────────┐               │
                │   Next.js API Routes        │               │
                │   /api/pallets              │               │
                │   /api/actividad            │  ← DESARROLLO │
                │   /api/temperatura          │    (mock)      │
                │   /api/config               │               │
                └────────────┬────────────────┘               │
                             │                                │
                ┌────────────▼────────────────┐               │
                │   Mock Store (en memoria)   │  ← Se reemplaza
                │   globalThis.__mockStore    │    por Express │
                └─────────────────────────────┘               │
```

**Flujo de datos:** las páginas consumen datos del `AppProvider` (Context), que internamente usa hooks con **SWR** para hacer fetch a las API routes. En desarrollo, las API routes devuelven datos del mock store en memoria. En producción, `NEXT_PUBLIC_API_URL` apunta al backend Express y las API routes no se usan.

---

## Estructura de Carpetas

```
src/
├── app/                          ← Next.js App Router
│   ├── layout.tsx                   Root layout (HTML, metadata, AppShell)
│   ├── page.tsx                     Redirect / → /dashboard
│   ├── dashboard/page.tsx           Vista: Dashboard General
│   ├── camara/page.tsx              Vista: Cámara de Frío (grid 5×5)
│   ├── alertas/page.tsx             Vista: Alertas FIFO
│   ├── inventario/page.tsx          Vista: Tabla de Inventario
│   ├── registro/page.tsx            Vista: Registro de Actividad
│   ├── config/page.tsx              Vista: Configuración (Server Component)
│   └── api/                         API routes mock
│       ├── pallets/route.ts            GET (list) · POST (crear)
│       ├── pallets/[id]/route.ts       PATCH (actualizar/mover)
│       ├── pallets/[id]/despacho/route.ts  POST (despachar)
│       ├── actividad/route.ts          GET (list) · POST (crear)
│       ├── temperatura/route.ts        GET (lectura simulada)
│       └── config/route.ts             GET · PUT
│
├── components/                   ← Componentes React organizados por dominio
│   ├── layout/                      Shell de la aplicación
│   │   ├── AppProvider.tsx             Context global (estado compartido)
│   │   ├── AppShell.tsx                Layout visual (sidebar + main + overlays)
│   │   └── Sidebar.tsx                 Navegación lateral con next/link
│   ├── dashboard/                   Componentes del dashboard
│   │   ├── DashboardView.tsx           Vista completa del dashboard
│   │   ├── KPICard.tsx                 Tarjeta de indicador clave
│   │   └── TemperaturaIndicator.tsx    Indicador de temperatura con semáforo
│   ├── camara/                      Vista de cámara de frío
│   │   ├── CamaraGrid.tsx             Grid 5×5 interactivo de pallets
│   │   └── CamaraView.tsx             Wrapper de la página /camara
│   ├── alertas/                     Sistema de alertas FIFO
│   │   ├── AlertasList.tsx             Lista compacta (usada en dashboard)
│   │   └── AlertasView.tsx             Vista completa de alertas con filtros
│   ├── inventario/
│   │   └── InventarioTable.tsx         Tabla con búsqueda, filtros y acciones
│   ├── registro/
│   │   └── RegistroActividad.tsx       Timeline de ingresos/despachos/movimientos
│   ├── pallets/                     Componentes compartidos entre vistas
│   │   ├── PalletDetailPanel.tsx       Panel lateral de detalle + mini-mapa
│   │   └── NuevoIngresoModal.tsx       Modal multi-step para nuevo ingreso
│   ├── ui/                          shadcn/ui (48 componentes Radix)
│   │   ├── button.tsx, dialog.tsx, select.tsx, tabs.tsx, ...
│   │   └── utils.ts                    cn() helper (clsx + tailwind-merge)
│   └── figma/                       Assets exportados de Figma
│
├── hooks/                        ← Custom hooks (data fetching con SWR)
│   ├── usePallets.ts                CRUD de pallets
│   ├── useActividad.ts              Registro de actividad
│   └── useTemperatura.ts            Polling de temperatura (4s)
│
├── lib/                          ← Lógica de negocio y datos
│   ├── types.ts                     Interfaces TypeScript (contrato con backend)
│   ├── constants.ts                 Constantes FIFO (límites, grid, temperatura)
│   ├── fifo.ts                      Cálculos FIFO (horas restantes, estados)
│   ├── api.ts                       Cliente HTTP centralizado
│   ├── mock-data.ts                 Datos mock (fallback del SWR en el cliente)
│   └── mock-store.ts               Store en memoria (usado por API routes)
│
├── styles/                       ← Estilos globales
│   ├── index.css                    Entry point (importa los demás)
│   ├── tailwind.css                 Config de Tailwind CSS 4 + tw-animate
│   ├── theme.css                    Design tokens (custom properties, dark theme)
│   ├── fonts.css                    Tipografías
│   └── globals.css                  Estilos base adicionales
│
└── imports/                      ← Assets importados (imágenes)
```

---

## Capas del Sistema

### 1. Páginas (App Router)

Cada archivo `page.tsx` en `src/app/` define una ruta. Son componentes delgados que delegan a un componente de vista:

| Ruta | Archivo | Componente | Tipo |
|------|---------|-----------|------|
| `/` | `app/page.tsx` | — | Server (redirect → `/dashboard`) |
| `/dashboard` | `app/dashboard/page.tsx` | `DashboardView` | Client |
| `/camara` | `app/camara/page.tsx` | `CamaraView` | Client |
| `/alertas` | `app/alertas/page.tsx` | `AlertasView` | Client |
| `/inventario` | `app/inventario/page.tsx` | `InventarioTable` | Client |
| `/registro` | `app/registro/page.tsx` | `RegistroActividad` | Client |
| `/config` | `app/config/page.tsx` | *(inline)* | **Server** |

**`/config` es el único Server Component** — renderiza HTML estático sin JavaScript en el cliente. Cuando el backend esté disponible, puede hacer `fetch` directo desde el servidor.

#### Layout raíz (`app/layout.tsx`)

Define el `<html>`, metadatos SEO, viewport, y envuelve todo en `<AppShell>`:

```
<html lang="es">
  <body>
    <AppShell>         ← Client Component
      <Toaster />      ← Notificaciones
      <Sidebar />      ← Navegación
      <main>{children}</main>  ← Contenido de la página
      <GlobalOverlays />  ← PalletDetailPanel + NuevoIngresoModal
    </AppShell>
  </body>
</html>
```

---

### 2. Componentes

#### `components/layout/` — Shell de la aplicación

**`AppProvider.tsx`** — Context de React que centraliza el estado compartido entre páginas:

| Estado / Función | Descripción |
|-------------------|------------|
| `pallets` | Lista de pallets (vía `usePallets` hook) |
| `actividad` | Registro de actividad (vía `useActividad` hook) |
| `temperatura` | Lectura actual de la cámara (vía `useTemperatura` hook) |
| `selectedPallet` | Pallet seleccionado para ver detalle (derivado de `selectedPalletId`) |
| `selectPallet(p)` | Seleccionar/deseleccionar un pallet |
| `verEnCamara(p)` | Seleccionar un pallet y navegar a `/camara` |
| `showNuevoIngreso` | Boolean que controla el modal de nuevo ingreso |
| `openNuevoIngreso()` | Abrir el modal |
| `closeNuevoIngreso()` | Cerrar el modal |
| `registrarIngreso(dto)` | Crear pallet vía API + revalidar + toast |
| `actualizarPallet(p, nota)` | Actualizar posición/nota vía API + revalidar + toast |
| `despacharPallet(p)` | Marcar como "En Camión" vía API + revalidar + toast |

**`AppShell.tsx`** — Layout visual. Maneja el estado de colapso del sidebar (se inicializa en `false` para SSR y se ajusta tras montar con `window.innerWidth` para evitar hydration mismatch).

**`Sidebar.tsx`** — Navegación lateral. Usa `next/link` para las rutas y `usePathname()` para detectar el item activo. Al cambiar de sección, limpia el pallet seleccionado.

#### `components/dashboard/` — Dashboard

- **`DashboardView.tsx`** — Vista principal. Calcula KPIs (capacidad, alertas críticas, stock en tránsito) a partir de la lista de pallets. Muestra grid de cámara en miniatura + lista de alertas.
- **`KPICard.tsx`** — Tarjeta con título, valor, icono, trend y status (normal/warning/critical). Cambia el color del icono según el status.
- **`TemperaturaIndicator.tsx`** — Indicador con semáforo dinámico: verde (normal: 1–4°C), ámbar (advertencia: 4–5°C), rojo (alerta: >5°C). Tamaño `16pt/Bold` para visibilidad con pantalla húmeda (heurística H1 de Nielsen).

#### `components/camara/` — Cámara de frío

- **`CamaraGrid.tsx`** — Grid 5×5 interactivo. Cada celda muestra el color del estilo de cerveza + indicador FIFO (ícono `AlertTriangle` para crítico, `Clock` para preventivo). Celdas vacías muestran su coordenada (e.g., "A1"). Soporta prop `suggestedPosition` para el modal de ingreso. Las celdas son `<button>` para accesibilidad.
- **`CamaraView.tsx`** — Wrapper de página con header, indicador de temperatura y botón "Nuevo Ingreso".

#### `components/alertas/` — Alertas FIFO

- **`AlertasList.tsx`** — Lista compacta para el dashboard. Muestra las 5 alertas más urgentes.
- **`AlertasView.tsx`** — Vista completa con filtros por tipo (CRÍTICO/PREVENTIVO) y estilo. Cada alerta muestra: ícono distinguible por tipo (no solo color, cumpliendo heurística H1), lote, estilo, horas restantes, y acciones.

#### `components/inventario/`

- **`InventarioTable.tsx`** — Tabla con búsqueda en tiempo real, filtros por estilo/estado, y acciones por pallet (ver en cámara, despachar). Sorteo por columnas.

#### `components/registro/`

- **`RegistroActividad.tsx`** — Timeline cronológica con filtros por tipo (Ingreso/Despacho/Movimiento/Nota). Cada entrada muestra: ícono, tipo, lote, estilo, usuario, timestamp, y descripción.

#### `components/pallets/` — Compartidos entre vistas

- **`PalletDetailPanel.tsx`** — Panel lateral que se abre al seleccionar un pallet. Muestra toda la información del pallet + mini-mapa tocable para mover a otra posición (heurística H7: operario con guantes gruesos) + notas de calidad + botón de despacho. Usa coordenadas A–E / 1–5 (indexado unificado, heurística H4).
- **`NuevoIngresoModal.tsx`** — Modal de 3 pasos:
  1. **Selección de estilo** — Tarjetas con microcopy explícito: "Máx. 24h fuera de cámara desde el envasado" (heurística H6).
  2. **Cantidad y notas** — Input con `+/-` con tope superior de 60 cajas y validación (heurística H5). CTA deshabilitada si inválido.
  3. **Posición en cámara** — Sugerencia FIFO automática + botón "Elegir otra ubicación" + mini-mapa tocable (heurística H3).

#### `components/ui/` — shadcn/ui

48 componentes Radix-based preconfigurados. Se importan con `@/components/ui/...`. El helper `cn()` en `utils.ts` combina `clsx` + `tailwind-merge`.

---

### 3. Hooks

Los tres hooks usan **SWR** con `fallbackData` para que el frontend funcione sin backend:

#### `usePallets.ts`

```typescript
usePallets() → {
  pallets: Pallet[],     // Lista actual
  error: Error | undefined,
  mutate: KeyedMutator,  // Revalidación manual
  crear: (dto: CreatePalletDTO) => Promise<Pallet>,
  actualizar: (id: string, dto: UpdatePalletDTO) => Promise<Pallet>,
  despachar: (id: string) => Promise<Pallet>,
}
```

- **SWR key:** `/api/pallets`
- **Fallback:** `initialPallets` (18 pallets de ejemplo de `mock-data.ts`)
- Las mutaciones (`crear`, `actualizar`, `despachar`) llaman al API via `lib/api.ts` y luego ejecutan `mutate()` para revalidar el cache de SWR.

#### `useActividad.ts`

```typescript
useActividad() → {
  actividad: ActivityEntry[],
  error: Error | undefined,
  mutate: KeyedMutator,
}
```

- **SWR key:** `/api/actividad`
- **Fallback:** `initialActividad` (8 entradas de ejemplo)
- Solo lectura desde el hook; las escrituras ocurren implícitamente cuando el mock store registra un ingreso/despacho/movimiento.

#### `useTemperatura.ts`

```typescript
useTemperatura() → number  // e.g., 2.1
```

- **SWR key:** `/api/temperatura`
- **Fallback:** `2.1` (°C)
- **Polling:** `refreshInterval: 4000` (cada 4 segundos)
- Cada llamada al API devuelve un valor con deriva aleatoria simulada (±0.2°C por tick), permitiendo observar los cambios de estado del indicador.

---

### 4. Capa de Datos (`lib/`)

#### `types.ts` — Contratos TypeScript

Tipos compartidos con el futuro backend Express. Son el contrato de la API REST:

| Tipo | Descripción |
|------|-------------|
| `Pallet` | Entidad principal: id, lote, estilo, fechaEnvasado, posición, estado, cantidad, notas |
| `EstiloCerveza` | `'Lager' \| 'IPA' \| 'Ámbar' \| 'Stout'` |
| `EstadoPallet` | `'En Cámara' \| 'En Camión' \| 'Despachado' \| 'Entregado' \| 'Reservado'` |
| `Posicion` | `{ row: number, col: number }` (0-indexed internamente) |
| `CreatePalletDTO` | `Omit<Pallet, 'id'>` — el backend asigna el ID |
| `UpdatePalletDTO` | `{ posicion?: Posicion, nota?: string }` |
| `ActivityEntry` | Registro de actividad: tipo, lote, estilo, timestamp, descripción, usuario |
| `ConfigFIFO` | Configuración del sistema: umbrales de temperatura, límites por estilo, alertas |
| `FIFOStatus` | `'critico' \| 'preventivo' \| 'activo'` |

#### `constants.ts` — Constantes del sistema

| Constante | Valor | Uso |
|-----------|-------|-----|
| `FIFO_LIMITES_HORAS` | Lager/IPA: 24h, Ámbar/Stout: 72h | Cálculo de alertas FIFO |
| `ALERTA_CRITICA_HORAS` | 6 | Umbral para alerta roja |
| `ALERTA_PREVENTIVA_HORAS` | 12 | Umbral para alerta naranja |
| `GRID_ROWS` / `GRID_COLS` | 5 / 5 | Dimensiones de la cámara |
| `CAMARA_CAPACIDAD` | 25 | Máx. posiciones |
| `ROW_LABELS` | `['A','B','C','D','E']` | Etiquetas de fila |
| `TEMP_MIN` / `TEMP_MAX` | 1.0 / 4.0 °C | Rango normal |
| `TEMP_ALERTA` | 5.0 °C | Umbral de alerta |
| `USUARIO_ACTUAL` | `'Yanet C.'` | Operaria (hasta que exista auth) |
| `DEFAULT_CONFIG` | Objeto completo | Configuración por defecto |

#### `fifo.ts` — Lógica de negocio FIFO

| Función | Input | Output | Descripción |
|---------|-------|--------|-------------|
| `calcularHorasRestantes` | `(fechaEnvasado, estilo)` | `number` | Horas restantes antes de vencer según el estilo |
| `calcularEstadoFIFO` | `(pallet)` | `FIFOStatus` | `'critico'` / `'preventivo'` / `'activo'` |
| `fifoLabel` | `(status)` | `string` | `'CRÍTICO'` / `'PREVENTIVO'` / `'ÓPTIMO'` |
| `estiloColors` | — | `Record<string, string>` | Clases CSS de borde/fondo por estilo |

**Fórmula de cálculo:**
```
horasRestantes = FIFO_LIMITES_HORAS[estilo] - ((ahora - fechaEnvasado) / 3600000)
```

#### `api.ts` — Cliente HTTP centralizado

Encapsula todas las llamadas al API detrás de un objeto `api`:

```typescript
api.pallets.list()               // GET  /pallets
api.pallets.create(dto)          // POST /pallets
api.pallets.update(id, dto)      // PATCH /pallets/:id
api.pallets.despachar(id)        // POST /pallets/:id/despacho
api.actividad.list()             // GET  /actividad
api.actividad.create(data)       // POST /actividad
api.config.get()                 // GET  /config
api.config.update(config)        // PUT  /config
api.temperatura.current()        // GET  /temperatura
```

La base URL se toma de `NEXT_PUBLIC_API_URL` (default: `/api`). La función `fetcher` se exporta para SWR.

#### `mock-data.ts` — Datos de ejemplo

18 pallets y 8 entradas de actividad con fechas relativas al momento actual. Se usan como:
1. **`fallbackData`** de SWR en el cliente — el frontend renderiza inmediatamente sin esperar al API.
2. **Estado inicial** del mock store en las API routes.

#### `mock-store.ts` — Store en memoria para API routes

Simula el backend Express con operaciones CRUD completas. Se cuelga de `globalThis.__mockStore` para sobrevivir al HMR de Next.js en desarrollo.

Operaciones disponibles:
- `listPallets()` / `createPallet(dto)` / `updatePallet(id, dto)` / `despacharPallet(id)`
- `listActividad()` / `createActividad(entry)`
- `getConfig()` / `updateConfig(config)`
- `getTemperatura()` — simula deriva de sensor (±0.2°C por lectura)

Las operaciones de escritura (`create`, `update`, `despachar`) automáticamente generan entradas en el registro de actividad, replicando el comportamiento del wireframe original.

---

### 5. API Routes (Mock Backend)

Todas las rutas usan `dynamic = 'force-dynamic'` para evitar el caching estático de Next.js.

| Método | Ruta | Body | Response | Status |
|--------|------|------|----------|--------|
| `GET` | `/api/pallets` | — | `Pallet[]` | 200 |
| `POST` | `/api/pallets` | `CreatePalletDTO` | `Pallet` | 201 |
| `PATCH` | `/api/pallets/[id]` | `UpdatePalletDTO` | `Pallet` | 200 / 404 |
| `POST` | `/api/pallets/[id]/despacho` | — | `Pallet` | 200 / 404 |
| `GET` | `/api/actividad` | — | `ActivityEntry[]` | 200 |
| `POST` | `/api/actividad` | `Omit<ActivityEntry, 'id' \| 'fechaHora'>` | `ActivityEntry` | 201 |
| `GET` | `/api/temperatura` | — | `{ temperatura: number }` | 200 |
| `GET` | `/api/config` | — | `ConfigFIFO` | 200 |
| `PUT` | `/api/config` | `ConfigFIFO` | `ConfigFIFO` | 200 |

> **Nota:** Estas rutas solo se usan en desarrollo. En producción, `NEXT_PUBLIC_API_URL` apunta al backend Express y el frontend hace fetch directo.

---

### 6. Estilos

**`styles/index.css`** — Entry point que importa en orden:
1. `fonts.css` — Tipografías
2. `tailwind.css` — Tailwind CSS 4 + `tw-animate-css`
3. `theme.css` — Design tokens

**`styles/tailwind.css`** — Configuración de Tailwind v4:
```css
@import 'tailwindcss' source(none);
@source '../**/*.{js,ts,jsx,tsx}';
@import 'tw-animate-css';
```

**`styles/theme.css`** — Sistema de tokens CSS con custom properties:
- Tema dark por defecto (`:root` y `.dark`)
- Tokens para: background, foreground, card, primary, secondary, muted, accent, destructive, border, input, ring, chart, sidebar
- Tipografía base: 16px, heading weights: 500
- Border radius: `0.625rem`

**Paleta del tema dark principal:**
| Token | Valor | Uso |
|-------|-------|-----|
| Fondo app | `#0f0f0f` | `bg-[#0f0f0f]` en AppShell |
| Fondo cards | `#1a1a1a` | Sidebar, paneles, tarjetas |
| Bordes | `#2a2a2a` | Separadores y bordes |
| Acento | `amber-600` | Botones primarios, highlights |
| Texto principal | `white` | Títulos y valores |
| Texto secundario | `gray-400` | Descripciones, labels |

---

## Reglas de Negocio FIFO

El sistema FIFO asegura que los pallets más antiguos se despachen primero. Las reglas son:

### Límites por estilo de cerveza

| Estilo | Máx. horas fuera de cámara | Razón |
|--------|---------------------------|-------|
| Lager | 24h desde envasado | Alta sensibilidad térmica |
| IPA | 24h desde envasado | Alta sensibilidad térmica |
| Ámbar | 72h desde envasado | Mayor tolerancia |
| Stout | 72h desde envasado | Mayor tolerancia |

### Niveles de alerta

| Estado | Condición | Color | Ícono |
|--------|-----------|-------|-------|
| **CRÍTICO** | < 6h restantes | Rojo (`#EF4444`) | `AlertTriangle` (🛑) |
| **PREVENTIVO** | < 12h restantes | Naranja (`#F97316`) | `Clock` (⚠️) |
| **ÓPTIMO** | ≥ 12h restantes | Sin indicador | — |

### Temperatura de cámara

| Rango | Estado | Color del indicador |
|-------|--------|-------------------|
| 1.0°C – 4.0°C | Normal | Verde (`emerald`) |
| 4.0°C – 5.0°C | Advertencia | Ámbar (`amber`) |
| > 5.0°C | Alerta | Rojo (`red`) |

---

## Flujos de Datos

### Ingreso de pallet

```
Usuario abre modal "Nuevo Ingreso"
  → Selecciona estilo (Lager/IPA/Ámbar/Stout)
  → Ingresa cantidad (1–60 cajas, validado)
  → Sistema sugiere posición FIFO en el grid
  → Usuario confirma o elige otra ubicación
  → POST /api/pallets (CreatePalletDTO)
  → Mock store: crea pallet + registra actividad "Ingreso"
  → SWR revalida → UI se actualiza → toast "Ingreso registrado"
```

### Despacho de pallet

```
Usuario selecciona pallet → abre PalletDetailPanel
  → Click "Despachar"
  → POST /api/pallets/:id/despacho
  → Mock store: estado → "En Camión" + registra actividad "Despacho"
  → SWR revalida → KPI "Stock en Tránsito" se actualiza → toast
```

### Mover pallet

```
Usuario abre PalletDetailPanel → "Mover a otra posición"
  → Toca celda destino en mini-mapa (o ingresa coordenadas)
  → PATCH /api/pallets/:id { posicion: { row, col } }
  → Mock store: actualiza posición + registra actividad "Movimiento"
  → SWR revalida → grid se actualiza → toast
```

### Temperatura (polling)

```
useTemperatura hook → SWR refreshInterval: 4000ms
  → GET /api/temperatura cada 4s
  → Mock store: deriva ±0.2°C por lectura (simulación de sensor)
  → TemperaturaIndicator cambia de color si cruza umbrales
```

---

## Variables de Entorno

| Variable | Archivo | Valor | Descripción |
|----------|---------|-------|-------------|
| `NEXT_PUBLIC_API_URL` | `.env.local` | `/api` | Desarrollo: API routes de Next.js |
| `NEXT_PUBLIC_API_URL` | `.env.production` | `https://api.cerveceria-cuellonegro.cl` | Producción: backend Express |

---

## Integración con Backend Express

### Lo que ya está preparado

1. **Tipos TypeScript** en `lib/types.ts` — copiar al proyecto Express para compartir contratos.
2. **API routes** — las rutas y métodos HTTP ya definen la interfaz REST que Express debe implementar.
3. **Cliente HTTP** en `lib/api.ts` — solo cambiar `NEXT_PUBLIC_API_URL` para apuntar a Express.
4. **Mock store** — documenta la lógica de negocio que Express debe replicar (crear actividad al ingresar/despachar, etc.).

### Pasos para conectar Express

1. Implementar los endpoints en Express con los mismos paths y métodos:
   ```
   GET    /pallets
   POST   /pallets
   PATCH  /pallets/:id
   POST   /pallets/:id/despacho
   GET    /actividad
   POST   /actividad
   GET    /temperatura
   GET    /config
   PUT    /config
   ```

2. Configurar CORS en Express para aceptar requests desde el dominio de Next.js.

3. Cambiar `NEXT_PUBLIC_API_URL` en `.env.production` a la URL del backend Express.

4. Los datos del mock store (`mock-data.ts`) pueden servir como seed para la base de datos.

5. Las API routes de Next.js (`app/api/`) se pueden eliminar una vez que Express esté operativo, o mantener como proxy con `rewrite` en `next.config.mjs`.

---

## Contexto de Uso y Decisiones UX

> **Este sistema es para operarios en cámara de frío (2°C), con guantes gruesos y pantallas húmedas.**

Las decisiones de UX están respaldadas por una [evaluación heurística de Nielsen](TablasHeuristicas.md) y están documentadas en [resultados.md](resultados.md). Resumen:

| Decisión | Heurística | Razón |
|----------|-----------|-------|
| Indicador temperatura ≥16pt/Bold | H1 Visibilidad | Legibilidad con pantalla húmeda |
| Semáforo dinámico (verde→ámbar→rojo) | H1 Visibilidad | Feedback inmediato sin leer números |
| Iconos + texto para alertas (no solo color) | H1 Visibilidad | Accesibilidad para daltonismo / luz dura |
| Mini-mapa tocable para mover pallets | H7 Flexibilidad | Inviable tipear números con guantes |
| Botón "Elegir otra ubicación" | H3 Control | Operario puede rechazar sugerencia FIFO |
| Microcopy "desde el envasado" | H6 Reconocer > recordar | Eliminar ambigüedad del ancla temporal |
| Tope de 60 cajas + CTA deshabilitada | H5 Prevención error | Bloquear cantidades irreales |
| Ícono `LayoutGrid` para Vista de Cámara | H4 Consistencia | Evitar confusión con clima/humedad |
| Coordenadas A–E / 1–5 unificadas | H4 Consistencia | Eliminar doble estándar (0-indexado vs letras) |

**No modificar estas decisiones sin re-validar con la evaluación heurística.**

## HU-12 — Editar pallets y reorganizar

La edición actual requiere el backend Express de HU-12 con el esquema original de
`lote` y `pallet` (ver README del backend). Se abre desde **Editar pallet** en el detalle
o desde los lápices de **Patio** y **Bodega 2**. Los permisos actuales se consultan
al backend: editar y reorganizar dependen de los permisos que cada cargo tenga en Configuración.

- `EditarPalletButton.tsx`: puntos de entrada compartidos.
- `EditarPalletModal.tsx`: carga, guardado y actualización de vistas.
- `EditarPalletCampos.tsx`: permite escoger entre corregir un pallet o todos los pallets disponibles del lote. Cerveza se habilita con el alcance del lote.
- `ConfirmarEdicionPallet.tsx`: confirmación separada con resumen de los cambios antes de guardar.
- `pallet-edit-api.ts` / `usePalletPermissions.ts`: comunicación y permisos.
- `useReorganizarCamara.ts`: estado local, movimientos, guardado y salida de reorganización.
- `ConfirmarReorganizacion.tsx`: confirmación, cancelación y descarte.

Con **Solo pallet**, envase, cantidad, ingreso, vencimiento y nota cambian únicamente
en el pallet identificado en Detalles. Con **Todo el lote**, el formulario aplica
esos valores a todos sus pallets y permite corregir la cerveza compartida. La
confirmación explica el alcance antes de guardar. Envasado permanece en el lote. El estado y la
ubicación dependen del flujo operativo; para mover dentro de cámara se usa
**Reorganizar**. La edición no conserva fotos. Un conflicto de revisión solicita
cerrar y reabrir el formulario, evitando sobrescribir una edición ajena.
