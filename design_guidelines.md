# Burn Permit Management System - Design Guidelines

## Design Approach

**System**: Material Design 3 principles adapted for government/civic tech, drawing inspiration from modern administrative platforms like Linear (clean dashboards), Stripe (excellent forms), and successful government portals.

**Philosophy**: Prioritize clarity, trustworthiness, and efficiency. This is a mission-critical safety tool where information hierarchy and quick decision-making are paramount.

## Typography System

**Font Families**:
- Primary: Inter or System UI stack for maximum readability
- Monospace: JetBrains Mono for permit IDs, coordinates, technical data

**Hierarchy**:
- Page Headers: text-3xl to text-4xl, font-semibold
- Section Headers: text-xl to text-2xl, font-semibold  
- Card Titles: text-lg, font-medium
- Body Text: text-base, font-normal
- Captions/Labels: text-sm, font-medium
- Technical Data: text-sm, font-mono

## Layout & Spacing

**Spacing Scale**: Use Tailwind units of **2, 4, 6, 8, 12, 16** consistently
- Component padding: p-4 to p-6
- Card spacing: p-6 to p-8
- Section gaps: gap-6 to gap-8
- Page margins: px-4 md:px-8 lg:px-12

**Container Widths**:
- Dashboard content: max-w-7xl mx-auto
- Forms: max-w-2xl mx-auto
- Maps: Full width with contained controls

## Core Page Layouts

### Public Landing/Check Status Page
- **Hero Section** (h-[500px]): Split layout - Left side has bold headline "Check Burn Status" with subtitle, location input, and prominent CTA button. Right side features a simplified map preview or safety illustration.
- **Status Card** (after search): Large, centered result card with clear "CAN BURN" or "CANNOT BURN" indicator, current weather snapshot (temp, wind, humidity icons with values), and secondary action to apply for permit
- **How It Works**: 3-column grid (lg:grid-cols-3) with numbered steps, icons, brief descriptions

### Permit Application Form
- Single column layout, max-w-2xl
- Grouped sections with clear headers: Property Details, Burn Details, Contact Information
- Progress indicator at top showing steps (1/3, 2/3, 3/3)
- Sticky footer with Previous/Next/Submit buttons
- Field groups use space-y-6, individual inputs space-y-2

### Burn Admin Dashboard
- **Top Bar**: Breadcrumb navigation, jurisdiction selector dropdown, admin name/avatar
- **Stats Row**: 4-column grid (md:grid-cols-4) showing key metrics in cards - Active Permits, Pending Reviews, High Risk Zones, Active Admins. Each card: icon + large number + label
- **Main Content**: 2-column layout (md:grid-cols-3, main content spans 2 cols)
  - Left 2/3: Permit queue table/cards with filters, search, bulk actions
  - Right 1/3: Zone quick-toggle panel and weather alerts sidebar
- **Map View**: Full-width map with layer controls overlay (top-right), zone legend (bottom-left)

### App Admin Panel  
- Side navigation (w-64) with menu items: Dashboard, Burn Admins, Audit Logs, System Settings
- Main content area with data tables using striped rows, sortable headers, action buttons per row
- "Add Admin" modal: centered, max-w-lg, with role selection radio group and jurisdiction multi-select

## Component Specifications

### Burn Status Indicator
- Large badge component: rounded-lg, px-6 py-3
- Icon + Status Text side by side
- Success state: Checkmark icon + "CAN BURN"
- Danger state: X icon + "CANNOT BURN"  
- Warning state: Alert icon + "CONDITIONAL - CHECK DETAILS"

### Permit Card (for lists/history)
- Bordered card with subtle shadow, p-6
- Header row: Permit ID (mono font) + Status badge (sm size)
- Grid layout for details: 2 columns on desktop (grid-cols-2 gap-4)
  - Left: Property address, Burn type, Size
  - Right: Requested date, Approved by, Valid until
- Footer: View Details link + Download PDF button (if approved)

### Zone Management Card
- Compact card, p-4
- Top row: Zone name (font-semibold) + Toggle switch (large)
- Weather conditions row: Grid of 3-4 small metric chips (icon + value)
- Footer: "Last updated" timestamp (text-xs) + "Configure Rules" link

### Weather Widget
- Horizontal card or sidebar module, p-4
- Icon representing conditions + Large temperature
- Grid below (grid-cols-2 gap-2): Humidity %, Wind speed/direction, AQI value, Fire danger level
- Each metric: Icon + Label + Value in compact layout

### Map Component
- Full container width/height (min-h-[600px])
- Controls overlay (absolute positioning):
  - Top-left: Search location input (w-80)
  - Top-right: Layer toggles (stack vertically), View controls (zoom in/out)
  - Bottom-left: Legend card with zone color meanings
- Map markers: Custom pins for active burns, permit locations with permit ID tooltip on hover

### Data Tables
- Striped rows for readability (alternate row treatment)
- Header row: font-semibold, slightly elevated/separated
- Columns: Consistent padding (px-4 py-3)
- Action column (right-aligned): Icon buttons in horizontal group
- Pagination controls at bottom-right
- Bulk selection: Checkboxes in first column

### Forms
- Label above input pattern consistently
- Input fields: h-10 to h-12, rounded-md, with focus ring
- Required field indicator: Asterisk after label
- Helper text below field: text-sm
- Error messages: text-sm with alert icon
- Radio groups/checkboxes: Use card-style selectors for better visibility (border, p-4, selectable state)
- Date pickers: Calendar popup component
- Location input: Autocomplete dropdown with "Use Current Location" button inline

### Modal Dialogs  
- Centered overlay, max-w-md to max-w-2xl depending on content
- Header: Title (text-xl) + Close button (top-right)
- Body: p-6, scrollable if needed
- Footer: Action buttons right-aligned (Cancel + Primary action)

### Navigation
- **Public Header**: Logo left, main nav center (Home, Check Status, Apply), Login/Register right
- **Admin Header**: Logo + App name left, jurisdiction context center, user menu right (notifications bell icon + avatar dropdown)
- **Mobile**: Hamburger menu, slide-out drawer

### Notifications/Alerts
- Toast notifications: Fixed position top-right, slide-in animation (only animation allowed)
- Alert banners: Full-width, p-4, icon + message + dismiss button
- Types: Success (checkmark), Error (X), Warning (alert triangle), Info (i)

## Icons

**Library**: Lucide React (via Shadcn)
- Navigation: Home, Map, FileText, Users, Settings
- Actions: Plus, Edit, Trash, Download, Send
- Status: CheckCircle, XCircle, AlertTriangle, Info
- Weather: Cloud, Wind, Droplet, Thermometer, Flame
- Map: MapPin, Navigation, Layers

## Images

**Hero Section Image**: Right side of split hero - Use abstract aerial/map imagery or illustrated safety graphics (firefighters, safety equipment). Size: ~600x500px, rounded corners.

**Empty States**: Illustrations for "No permits found", "No zones configured" - Simple line drawings, centered in container.

**No stock photos of people** - This is a government utility app, keep visuals functional.

## Responsive Behavior

- Mobile (<768px): Single column layouts, full-width cards, collapsible sections, bottom navigation
- Tablet (768-1024px): 2-column grids, side-by-side forms where appropriate
- Desktop (>1024px): 3-4 column grids, sidebar layouts, full data table visibility

**Map on Mobile**: Fullscreen with bottom sheet for details, swipeable.

## Accessibility Standards

- Maintain WCAG AA contrast ratios minimum
- Focus indicators on all interactive elements (ring-2 ring-offset-2)
- ARIA labels on icon-only buttons
- Keyboard navigation support throughout
- Form validation messages announced to screen readers
- Skip to main content link