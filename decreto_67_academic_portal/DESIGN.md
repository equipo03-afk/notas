---
name: Decreto 67 Academic Portal
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#444651'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#757682'
  outline-variant: '#c5c5d3'
  surface-tint: '#4059aa'
  primary: '#00236f'
  on-primary: '#ffffff'
  primary-container: '#1e3a8a'
  on-primary-container: '#90a8ff'
  inverse-primary: '#b6c4ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#5c0008'
  on-tertiary: '#ffffff'
  tertiary-container: '#860011'
  on-tertiary-container: '#ff8a83'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dce1ff'
  primary-fixed-dim: '#b6c4ff'
  on-primary-fixed: '#00164e'
  on-primary-fixed-variant: '#264191'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3ad'
  on-tertiary-fixed: '#410004'
  on-tertiary-fixed-variant: '#930013'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display:
    fontFamily: Manrope
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Manrope
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Manrope
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
  headline-sm:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  grade-display:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '800'
    lineHeight: 28px
    letterSpacing: -0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1rem
  margin-tablet: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style
This design system provides an authoritative, modern, and reassuring academic ecosystem tailored specifically for Chilean high school students (*enseñanza media* in *colegios* and *liceos*). It demystifies academic evaluations and national promotion regulations under Decreto 67, transforming potentially stressful institutional criteria into clear, empowering progress milestones.

The design movement combines modern minimalism with subtle tactile elevation. It rejects bureaucratic coldness in favor of crisp surfaces, focused hierarchy, and high legibility. By pairing structural authority with energetic feedback accents, the interface delivers clarity, encourages autonomy, and diminishes grade-related anxiety while upholding rigorous national standards.

## Colors
The palette is built around an institutional deep royal blue that commands respect and stability. Functional colors carry direct cultural and regulatory meaning:
- **Primary (`#1E3A8A`)**: Anchor tone for primary navigation, academic terms, institutional headers, and weighted averages.
- **Secondary / Success (`#10B981`)**: Dedicated to passing thresholds (marks equal to or above 4,0) and safe promotion status (*Aprobado / Promovido*).
- **Tertiary / Critical (`#EF4444`)**: Culturally recognized as the Chilean "nota roja" (marks below 4,0) and acute non-promotion risks under Decreto 67.
- **Warning (`#F59E0B`)**: Alert indicator reserved for marginal averages (between 4,0 and 4,5), single failing subjects, or attendance rates nearing the 85% mandatory limit.
- **Neutral Canvas (`#F8FAFC`)**: Soft slate ground ensuring sustained readability during prolonged study and grade review sessions.
- **Surfaces (`#FFFFFF`)**: Pure white card planes that elevate content above the background layer.

## Typography
The system balances the geometric authority of **Manrope** for primary headers, overall averages, and status overviews with the neutral, high-density legibility of **Hanken Grotesk** for curriculum lists, criteria breakdowns, and body copy.

All numeric academic scores strictly follow the Chilean notation standard using the decimal comma (e.g., `6,8`, `5,4`, `3,9`). Scores must never use decimal points. The dedicated `grade-display` role ensures grades are instantly scannable, visually weighted, and paired directly with semantic status colors.

## Layout & Spacing
Designed primarily for vertical handheld orientation (portrait mobile), the layout utilizes a strict 4-column fluid structure on mobile devices, expanding to 8 columns on tablets. 

- **Outer Margins**: Fixed at `1rem` (16px) on mobile viewports to maximize usable screen real estate, increasing to `2rem` (32px) on tablets.
- **Vertical Flow**: A modular 8px baseline rhythm dictates flow. Related grade elements (e.g., subject title, coefficient indicators, and score) use `space-xs` and `space-sm`. Structural cards, promotion rules panels, and semester dividers separate with `space-md` and `space-lg`.
- **Form-factor Adaptation**: On smaller devices (width < 360px), subject rows wrap secondary metadata below the title, maintaining the grade badge pinned to the top-right corner.

## Elevation & Depth
Depth separates structural context from interactive input:
- **Canvas Base**: Flat, matte `#F8FAFC` slate ground with zero elevation.
- **Card Surfaces**: Pure `#FFFFFF` surfaces lifted with an ultra-subtle, ambient shadow: `box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05)`. This creates separation without adding visual clutter.
- **Interactive Sheets & Modals**: Contextual evaluation detail sheets and simulation popovers use `box-shadow: 0 12px 32px rgba(30, 58, 138, 0.12)`, gently tinted with the deep blue primary shade.
- **Overlays**: Translucent backdrop blur (`backdrop-filter: blur(8px)`) beneath navigation bars and bottom action sheets, preserving student spatial context while focusing attention.

## Shapes
A roundedness level of `2` provides balanced, contemporary geometry suited to high school students without feeling juvenile.
- **Base Components**: Standard controls, inputs, dropdowns, and cards utilize `0.5rem` (8px) rounding.
- **Large Cards & Summary Banners**: Subject cards, Decreto 67 promotion diagnostics, and semester overview containers feature `rounded-lg` (`1rem` / 16px) corner radii.
- **Badges & Tags**: Status pills (*Aprobado*, *Riesgo*), grade chips, and coefficient tags (`P1`, `P2`) take a fully rounded pill shape (`9999px`) to create distinction against rectangular cards.

## Components

### Buttons
- **Primary**: Solid `#1E3A8A` fill, white text (`label-lg`), height `48px`, border radius `0.5rem`. Tactile scale press feedback (`transform: scale(0.98)`).
- **Secondary**: Tinted blue background (`#EEF2FF`), `#1E3A8A` text.
- **Tertiary / Text**: Ghost style with bold text for inline secondary actions (e.g., *Ver detalle de ponderación*).

### Grade Badges & Status Chips
- **Passing Mark (>= 4,0)**: Emerald tint background (`#ECFDF5`), bold emerald text (`#047857`), pill border `1px solid #A7F3D0`.
- **Failing Mark (< 4,0)**: Coral tint background (`#FEF2F2`), bold crimson text (`#B91C1C`), pill border `1px solid #FECACA`.
- **Promotion Status Banner**: Card containing Decreto 67 criteria analysis (attendance >= 85%, general average >= 4,5 or >= 5,0 depending on failing count), framed with an interior left accent line (4px width).

### Lists & Subject Cards
- Subjects are structured as distinct cards with `rounded-lg` borders and subtle ambient shadow.
- Left column hosts subject name, teacher metadata, and coefficient indicators; right column hosts the cumulative average badge formatted to one Chilean decimal place.
- Expandable accordion reveals chronological grades, assessment weights, and required final marks for guaranteed promotion.

### Input Fields & Segmented Controls
- **Grade Input**: Numeric keypad inputs with large, centered text, auto-inserting the Chilean comma separator. Border default `#CBD5E1`, focusing to `#1E3A8A` with a 2px ring.
- **Segmented Control**: Semester switchers (*1° Semestre*, *2° Semestre*, *Anual*) enclosed in a `#F1F5F9` track with a floating `#FFFFFF` active indicator pill.

### Decreto 67 Simulator Gauge
- Interactive slider or dial letting students simulate prospective marks to calculate the exact threshold required to prevent repeating under the Chilean promotion formula.