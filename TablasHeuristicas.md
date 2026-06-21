# UI/UX Refactoring Instructions for Figma (Based on Nielsen Heuristics - C4 Report)

Implement the following design solutions directly into the mobile prototype (Figma components and screens) to resolve usability violations identified during the heuristic evaluation.

---

## 1. Screen: General Dashboard
* **Heuristic Violated:** H1 - Visibility of system state.
* **Problem:** Temperature indicator (2.1°C) and "Normal" status text are too small and blend with the droplet icon, making it unsafe for low-light or wet-screen operations inside the cold chamber.
* **Figma UI Solution:**
  - Increase the font size of the temperature value to at least **16pt / Bold**.
  - Increase the contrast ratio between the text color and the dashboard background (ensure minimum 4.5:1 ratio).
  - Add dynamic styling: visual markers or container tint shifts to amber/red if the temperature drifts close to the warning thresholds.

---

## 2. Screen: Batch Ingress (Step 1 - Style Selection)
* **Heuristic Violated:** H6 - Recognition rather than recall.
* **Problem:** Beer style cards (Lager, IPA, Ambar, Stout) state the maximum allowable hours outside the cold room, but fail to specify if this count begins from packaging or from arrival, causing ambiguity.
* **Figma UI Solution:**
  - Inject explicit microcopy to clear ambiguity.
  - **Exact text string to add:** *"Máx. 24h fuera de cámara desde el envasado"* (or the exact rule applicable). Place this right below the time limit indicator inside each style card component.

---

## 3. Screen: Batch Ingress (Step 3 - Position Suggestion / Cold Room Visual Map)
* **Heuristic Violated:** H3 - User control and freedom & H8 - Aesthetic and minimalist design.
* **Problems:** 
  1. No visible secondary option to reject the system's automated cell suggestion.
  2. Grid cells are over-saturated on mobile layouts (combining border color, an icon, batch ID, style string, and alert overlays simultaneously).
* **Figma UI Solutions:**
  - **Control:** Add a highly visible secondary button labeled **"Elegir otra ubicación"** directly adjacent to the primary **"Confirmar ingreso"** action button in the recommendation modal.
  - **Aesthetics (Cell Optimization):** Strip down the visual noise of the map grid. Simplify each grid cell component to display only **Status + Fill Color**. Move comprehensive meta-data (ID, exact style name, detailed alerts) exclusively into an overlay/bottom sheet modal that triggers when a cell is tapped.

---

## 4. Screen: FIFO Alerts Module
* **Heuristic Violated:** H1 - Visibility of system state.
* **Problem:** The distinction between "CRITICAL" and "PREVENTIVE" alerts relies entirely on red/yellow color hues, violating accessibility constraints for colorblind operators or harsh lighting conditions.
* **Figma UI Solution:**
  - Decouple semantics from color alone by enforcing typographic and iconographic variation.
  - **Visual updates:** Ensure text remains uppercase (**CRÍTICO** vs. **PREVENTIVO**). Integrate high-contrast distinctive iconography:
    - 🛑 (or custom shape icon) for CRITICAL alerts.
    - ⚠️ (or distinct warning icon) for PREVENTIVE alerts.

---

## 5. Screen: Ingress Registration (General Form)
* **Heuristic Violated:** H5 - Error prevention.
* **Problem:** The "Quantity (Boxes)" field allows editing via +/- buttons but has no hard caps, maximum visual boundaries, or active validation blocking a '0' value or unrealistic entries.
* **Figma UI Solution:**
  - Build active visual validation boundaries. If the field drops to 0 or exceeds practical pallet capacities, trigger an immediate error sub-text state below the input field stating maximum constraints. Disable the primary CTA ("Next/Confirm") while the field is invalid.

---

## 6. Screen: Batch Details Panel
* **Heuristic Violated:** H7 - Flexibility and efficiency of use.
* **Problem:** "Mover a otra posición" forces manual numerical input of Row and Column keys. This is highly inefficient for a hurried operator wearing thick protective gloves.
* **Figma UI Solution:**
  - Build a shorthand visual bypass. Keep the numerical inputs, but add an interactive mini-map icon/button that allows the user to open a layout overlay and simply tap the destination cell directly to auto-populate the coordinates.

---

## 7. Component: Sidebar / Main Navigation Menu
* **Heuristic Violated:** H4 - Consistency and standards.
* **Problem:** The icon for "Vista de Cámara" uses a water droplet icon, which causes confusion with climate control/humidity metrics instead of map visualization.
* **Figma UI Solution:**
  - Swap the component icon glyph. Replace the droplet asset with a standardized **Grid, Map, or Warehouse layout icon** asset to align with user mental models regarding spatial distribution.