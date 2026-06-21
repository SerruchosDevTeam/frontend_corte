# Resultados — Auditoría del Wireframe (Heurísticas Nielsen)
### Sistema de Gestión de Inventario y Flujo FIFO · Cervecería Cuello Negro (UACh Informática)

**Evaluador:** Consultor UX Senior (auditoría asistida)
**Fecha:** 2026-06-21
**Artefacto evaluado:** Prototipo / wireframe funcional en `src/app/` (React + Tailwind)
**Referencia de hallazgos:** tabla de heurísticas de `TablasHeuristicas.md`
**Método:** Contraste de cada solución de la tabla ↔ implementación real en el código del wireframe.
**Contexto crítico de uso:** Operario con guantes gruesos, baja visibilidad / pantalla húmeda, ambiente a 2 °C, urgencia operativa.

---

## 1. Validación de consistencia: ¿el wireframe mitiga la violación? (Tareas 2 y 3)

> Leyenda: ✅ Implementado · 🟡 Parcial · ❌ No implementado en el código

| # | Pantalla | Heurística | Solución esperada | Estado en el wireframe | Evidencia (archivo:línea) |
|---|----------|-----------|--------------------|------------------------|----------------------------|
| 1 | Dashboard | H1 Visibilidad del estado | Temp. 16pt/Bold, contraste ≥4.5:1, tinte ámbar/rojo dinámico | ❌ | [App.tsx:134-138](src/app/App.tsx#L134-L138) · [CamaraGrid.tsx:77-80](src/app/components/CamaraGrid.tsx#L77-L80) |
| 2 | Ingreso · Paso 1 | H6 Reconocer > recordar | Microcopy *"Máx. 24h fuera de cámara desde el envasado"* | 🟡 | [NuevoIngresoModal.tsx:15-18](src/app/components/NuevoIngresoModal.tsx#L15-L18) |
| 3 | Ingreso · Paso 3 | H3 Control · H8 Minimalismo | Botón "Elegir otra ubicación" + simplificar celdas del mapa | ❌ | [NuevoIngresoModal.tsx:271-286](src/app/components/NuevoIngresoModal.tsx#L271-L286) · [CamaraGrid.tsx:132-162](src/app/components/CamaraGrid.tsx#L132-L162) |
| 4 | Alertas FIFO | H1 Visibilidad del estado | Desacoplar color: texto MAYÚS + iconografía distintiva | ✅ | [AlertasView.tsx:44-63](src/app/components/AlertasView.tsx#L44-L63) · [AlertasList.tsx:40-89](src/app/components/AlertasList.tsx#L40-L89) |
| 5 | Form. Ingreso | H5 Prevención de error | Caps duros, bloquear 0, deshabilitar CTA, subtexto de error | 🟡 | [NuevoIngresoModal.tsx:166-178](src/app/components/NuevoIngresoModal.tsx#L166-L178) · [:279-285](src/app/components/NuevoIngresoModal.tsx#L279-L285) |
| 6 | Detalle de Lote | H7 Flexibilidad y eficiencia | Mini-mapa tocable para auto-rellenar coordenadas | ❌ | [PalletDetailPanel.tsx:155-174](src/app/components/PalletDetailPanel.tsx#L155-L174) |
| 7 | Sidebar / Navegación | H4 Consistencia y estándares | Reemplazar gota por icono Grid/Mapa/Bodega | ❌ | [Sidebar.tsx:13](src/app/components/Sidebar.tsx#L13) |

### Análisis crítico por hallazgo

**#1 Dashboard — H1 · ❌ NO mitiga.**
El indicador es `text-sm` (≈14 px) y color fijo `text-emerald-300` ([App.tsx:137](src/app/App.tsx#L137)); en la
vista de cámara baja a `text-xs` (≈12 px) ([CamaraGrid.tsx:79](src/app/components/CamaraGrid.tsx#L79)). No hay 16pt/Bold
ni cambio dinámico ámbar/rojo: el valor `"2.1°C"` está **hardcodeado** como string, no es dato vivo.
En contexto de pantalla húmeda a 2 °C la legibilidad sigue comprometida. *Nota:* el ícono usado es `Thermometer`
(no una gota de agua), pero su tamaño/contraste no resuelve la visibilidad.

**#2 Ingreso Paso 1 — H6 · 🟡 Mitiga a medias.**
La tarjeta muestra *"Delicada · Máx 24h fuera"* pero **omite el ancla temporal** *"desde el envasado"*.
La ambigüedad (¿desde envasado o desde llegada?) **persiste**. Falta el microcopy explícito.

**#3 Ingreso Paso 3 — H3 + H8 · ❌ NO mitiga (crítico).**
El footer del modal sólo tiene **"Cancelar"** y **"Confirmar Ingreso"**; **no existe "Elegir otra ubicación"**.
`handleConfirm` ([:66-77](src/app/components/NuevoIngresoModal.tsx#L66-L77)) usa la sugerencia automática sin permitir
override → el operario **no tiene control** sobre la posición (violación H3 intacta). En H8, las celdas del grid
siguen apilando borde + icono Beer + ID lote + estilo + overlay de alerta simultáneamente
([CamaraGrid.tsx:157-161](src/app/components/CamaraGrid.tsx#L157-L161)); no se movió metadata a bottom-sheet.

**#4 Alertas FIFO — H1 · ✅ Mitiga.** Único hallazgo bien resuelto: estado expresado por **texto en mayúsculas**
(CRÍTICO/PREVENTIVO/ÓPTIMO) **+ icono distinto** (`AlertTriangle` vs `Clock` vs `CheckCircle`), no sólo por color.
Apto para daltónicos / luz dura.

**#5 Formulario — H5 · 🟡 Mitiga a medias.**
El botón "–" usa `Math.max(1, q-1)` → no se puede llegar a 0 (bien), pero el botón "+" es
`setCantidad(q => q + 1)` **sin tope superior** ([:173-178](src/app/components/NuevoIngresoModal.tsx#L173-L178)): admite
cantidades irreales. No hay subtexto de error ni la CTA se deshabilita por cantidad inválida (sólo por
`!estilo || !sugerencia`, [:281](src/app/components/NuevoIngresoModal.tsx#L281)).

**#6 Detalle de Lote — H7 · ❌ NO mitiga (crítico para el contexto).**
"Mover a otra posición" exige tipear **"Nueva Fila (0–4)"** y **"Nueva Col (0–4)"** numéricas
([:155-174](src/app/components/PalletDetailPanel.tsx#L155-L174)) — exactamente lo inviable con guantes gruesos. No hay
mini-mapa tocable. *Inconsistencia H4 extra:* aquí se indexa **0–4**, mientras el resto de la app usa filas **A–E**
y columnas **1–5** ([CamaraGrid.tsx:35](src/app/components/CamaraGrid.tsx#L35)): doble estándar que aumenta la carga de recuerdo.

**#7 Sidebar — H4 · ❌ NO mitiga.**
El ítem 'camara' usa `Thermometer` ([Sidebar.tsx:13](src/app/components/Sidebar.tsx#L13)), no un icono de
Grid/Mapa/Bodega. Sigue evocando clima/temperatura, no distribución espacial.

**Resultado de la validación:** de 7 soluciones esperadas, **1 implementada (✅)**, **2 parciales (🟡)**,
**4 no implementadas (❌)** en el wireframe.

---

## 2. Reporte de brechas del wireframe antes de testing (Tarea 4)

Elementos del prototipo que faltan o impiden una prueba de usabilidad realista:

- **Datos hardcodeados:** la temperatura `"2.1°C"` es un string fijo en
  [App.tsx:137](src/app/App.tsx#L137) y [CamaraGrid.tsx:79](src/app/components/CamaraGrid.tsx#L79); no varía, así que
  no se puede observar el comportamiento de la alerta H1 en un test.
- **Sin control de ubicación (#3, H3):** no hay forma en la UI de rechazar/cambiar la posición sugerida en el ingreso.
- **Sin mini-mapa para mover lotes (#6, H7):** el único camino es entrada numérica manual, inviable con guantes.
- **Indexado de posición inconsistente (H4):** conviven "0–4" (panel de detalle) y "A–E / 1–5" (grid).
- **Cobertura de heurísticas en la UI:** las pantallas evaluadas no abordan **H9** (recuperación de errores:
  no hay confirmación/undo tras un despacho) ni **H10** (ayuda contextual). Conviene revisarlas antes de testear.
- **Mapeo hallazgo → tarea de prueba:** definir, por cada hallazgo crítico, la tarea que el operario ejecutará en el test.

---

## 3. Checklist de tareas pendientes (wireframe)

### A. Cerrar brechas de implementación
- [x] **#1 H1:** temperatura ≥16 px/bold, alto contraste y tinte dinámico normal/ámbar/rojo; conectada a dato simulado en vivo. → `TemperaturaIndicator.tsx`, [App.tsx](src/app/App.tsx), [CamaraGrid.tsx](src/app/components/CamaraGrid.tsx)
- [x] **#2 H6:** microcopy *"Máx. 24h fuera de cámara desde el envasado"* en las tarjetas de estilo. → [NuevoIngresoModal.tsx:18-23](src/app/components/NuevoIngresoModal.tsx#L18-L23)
- [x] **#3 H3:** botón **"Elegir otra ubicación"** + selección tocable de celda en el mini-mapa del modal. → [NuevoIngresoModal.tsx](src/app/components/NuevoIngresoModal.tsx)
- [x] **#3 H8:** celdas del grid simplificadas (color de estilo + estado FIFO); metadata al panel al tocar. → [CamaraGrid.tsx](src/app/components/CamaraGrid.tsx)
- [x] **#5 H5:** tope superior de cantidad (máx. 60), subtexto de error y CTA deshabilitada si es inválida. → [NuevoIngresoModal.tsx](src/app/components/NuevoIngresoModal.tsx)
- [x] **#6 H7:** mini-mapa tocable en "Mover a otra posición" para fijar el destino sin tipear. → [PalletDetailPanel.tsx](src/app/components/PalletDetailPanel.tsx)
- [x] **#6/H4:** indexado unificado a A–E / 1–5 (selects + mapa); eliminado el "0–4". → [PalletDetailPanel.tsx](src/app/components/PalletDetailPanel.tsx)
- [x] **#7 H4:** ícono de "Vista de Cámara" cambiado a `LayoutGrid`. → [Sidebar.tsx:13](src/app/components/Sidebar.tsx#L13)

### B. Preparación para la fase de testing
- [x] Reemplazar valores hardcodeados (temperatura) por dato simulado variable (deriva cada 4 s). → [App.tsx](src/app/App.tsx)
- [ ] Revisar cobertura de H9 (confirmación/undo de despacho) y H10 (ayuda contextual) en la UI.
- [ ] Definir tareas de prueba derivadas de cada hallazgo crítico (#3 y #6 prioritarios por contexto con guantes).
- [ ] Priorizar correcciones por severidad antes de testear con operarios reales.

> **Estado de build:** `vite build` compila sin errores tras los cambios (1611 módulos, ✓).

---

## 4. Resumen ejecutivo

El wireframe está **sólido en estructura** y resuelve correctamente la accesibilidad de las alertas FIFO (#4),
pero la mayoría de las soluciones esperadas **aún no están implementadas en el código**. Los dos hallazgos más
críticos para el contexto real de uso — **falta de control sobre la ubicación (#3, H3)** y **entrada numérica manual
para mover lotes con guantes (#6, H7)** — siguen **sin mitigar**. Antes de pasar a testing conviene cerrar al menos
esas dos brechas y reemplazar los datos hardcodeados por valores simulados.
