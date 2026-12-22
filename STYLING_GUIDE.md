# StayHere styling guide: CSS, Tailwind, and MUI

Use this as a quick reference while building the frontend. The current StayHere client is **not yet configured with Tailwind or MUI**. These examples show how to use them when you add them; adding this guide does not install either library.

## 1. CSS you need to remember

CSS describes how an element looks. In React, ordinary HTML uses `className` instead of `class`.

```tsx
<div className="card">A place to stay</div>
```

```css
.card {
  padding: 1rem;
  border-radius: 0.75rem;
  background: white;
}
```

The box model goes **content → padding → border → margin**. Padding is inside the border; margin is outside it. With `box-sizing: border-box`, a declared width includes padding and border.

| Goal | CSS property | Example |
| --- | --- | --- |
| Space inside | `padding` | `padding: 16px` |
| Space outside | `margin` | `margin: 16px` |
| Width limit | `max-width` | `max-width: 1200px` |
| Center a block | `margin-inline: auto` | after giving it a width/max-width |
| Round corners | `border-radius` | `border-radius: 12px` |
| Change text size | `font-size` | `font-size: 20px` |
| Control line height | `line-height` | `line-height: 1.5` |
| Hide overflow | `overflow: hidden` | useful for image cards |

`rem` follows the root font size; `px` is a fixed CSS pixel. `1rem` is commonly 16px with the browser default, but users can change that default. Prefer `rem` for text and spacing.

### Flex versus grid

Use **flexbox** for a row or column of items. Use **grid** for a two-dimensional layout, such as listing cards.

```css
.header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.listings { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem; }
```

Start from the small screen, then add wider layouts:

```css
.listings { grid-template-columns: 1fr; }
@media (min-width: 768px) { .listings { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1200px) { .listings { grid-template-columns: repeat(3, 1fr); } }
```

## 2. Tailwind CSS quick reference

Tailwind gives you small utility classes. You compose them in `className`. The current Tailwind Next.js guide uses Tailwind v4 with `@tailwindcss/postcss` and `@import "tailwindcss"`. [Official Next.js setup](https://tailwindcss.com/docs/installation/framework-guides/nextjs).

When you are ready to install it **inside `frontend`**:

```powershell
cd frontend
npm install tailwindcss @tailwindcss/postcss postcss
```

Create `frontend/postcss.config.mjs`:

```js
export default { plugins: { '@tailwindcss/postcss': {} } }
```

At the top of `frontend/src/app/globals.css`, add `@import "tailwindcss";`. Review the existing global CSS so its starter styles do not conflict. The older `@tailwind base; @tailwind components; @tailwind utilities;` setup belongs to earlier Tailwind versions.

| CSS idea | Tailwind example | Meaning |
| --- | --- | --- |
| `display: flex` | `flex` | one-dimensional layout |
| `display: grid` | `grid` | grid layout |
| `flex-direction: column` | `flex-col` | stack children |
| `align-items: center` | `items-center` | align cross axis |
| `justify-content: space-between` | `justify-between` | spread items |
| `gap: 16px` | `gap-4` | gap on the default spacing scale |
| `padding: 16px` | `p-4` | all sides |
| horizontal padding | `px-4` | left and right |
| vertical padding | `py-4` | top and bottom |
| `margin-top` | `mt-4` | top margin |
| full width | `w-full` | 100% width |
| max width | `max-w-7xl` | cap container width |
| center block | `mx-auto` | automatic left/right margins |
| rounded corners | `rounded-xl` | large radius |
| dark text | `text-slate-900` | text color |
| bold text | `font-semibold` | font weight |
| image crop | `object-cover` | fill frame and crop |
| subtle shadow | `shadow-sm` | box shadow |

**Responsive prefixes:** unprefixed classes apply to all widths; `sm:`, `md:`, and `lg:` apply from their breakpoint upward. Tailwind's defaults differ from MUI's breakpoints, so check the docs before assuming they match. [Tailwind responsive design](https://tailwindcss.com/docs/responsive-design).

```tsx
<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
  {/* listing cards */}
</div>
```

**States:** `hover:`, `focus:`, `focus-visible:`, `disabled:` and `dark:` change styles in those states. Keep a visible keyboard focus style.

```tsx
<button className="rounded-xl bg-rose-600 px-4 py-2 text-white hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600">
  Search
</button>
```

**Conditional styles:** write complete class names so Tailwind can detect them. Avoid constructing fragments such as `bg-${color}-600`.

```tsx
<button className={selected ? 'bg-rose-600 text-white' : 'bg-white text-slate-900'}>
  Filter
</button>
```

## 3. MUI quick reference

MUI provides ready-made React components such as `Button`, `TextField`, `Dialog`, `Chip`, and `Card`. Use component props for behavior and `sx` for local styles. Its default install is: [MUI installation](https://mui.com/material-ui/getting-started/installation/).

```powershell
cd frontend
npm install @mui/material @emotion/react @emotion/styled
```

For this Next.js App Router project, also follow the [official MUI Next.js integration](https://mui.com/material-ui/integrations/nextjs/) and install `@mui/material-nextjs @emotion/cache`. Use the App Router cache provider import for your installed Next.js major version. The provider collects MUI styles during server rendering.

```tsx
'use client'

import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Stack from '@mui/material/Stack'

export function SearchForm() {
  return <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
    <TextField label="Where" fullWidth />
    <Button variant="contained">Search</Button>
  </Stack>
}
```

`sx` is MUI's styling prop. Numbers in spacing properties (`p`, `m`, `gap`) use the theme spacing scale; with the default theme, `p: 2` means 16px. Responsive values can be objects. [MUI `sx` documentation](https://mui.com/system/getting-started/the-sx-prop/).

```tsx
<Card sx={{ p: 2, borderRadius: 3, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
  {/* content */}
</Card>
```

| Need | MUI choice |
| --- | --- |
| Action | `Button` or `IconButton` |
| Input | `TextField`, `Select`, `Checkbox` |
| Dialog | `Dialog` |
| Small label | `Chip` |
| Status message | `Alert` or `Snackbar` |
| Layout | `Box`, `Stack`, `Grid`, `Container` |
| Consistent branding | `ThemeProvider` with `createTheme` |

MUI's default breakpoints are `xs: 0`, `sm: 600`, `md: 900`, `lg: 1200`, and `xl: 1536` pixels. [MUI breakpoints](https://mui.com/material-ui/customization/breakpoints/).

## 4. Using Tailwind and MUI together

For StayHere, a practical division is **Tailwind for page layout and listing cards**, **MUI for complex controls** such as date pickers, dialogs, and form fields. Pick one styling method for each component so overrides stay understandable.

When both libraries are installed, follow [MUI's Tailwind v4 integration guide](https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4/): enable MUI's CSS layer in `AppRouterCacheProvider`, then put this before the Tailwind import in `globals.css`:

```css
@layer theme, base, mui, components, utilities;
@import 'tailwindcss';
```

That layer order lets Tailwind utilities override MUI styles predictably. If a style still appears wrong, inspect the element in browser DevTools and check which rule wins. Avoid adding `!important` as a first fix.

## 5. A StayHere listing card in Tailwind

```tsx
type Listing = { title: string; city: string; price: number; imageUrl: string }

export function ListingCard({ listing }: { listing: Listing }) {
  return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <img className="aspect-[4/3] w-full object-cover" src={listing.imageUrl} alt={listing.title} />
    <div className="space-y-1 p-4">
      <h2 className="text-lg font-semibold text-slate-900">{listing.title}</h2>
      <p className="text-sm text-slate-600">{listing.city}</p>
      <p className="text-sm"><strong>₹{listing.price}</strong> / night</p>
    </div>
  </article>
}
```

For the real Next.js app, use `next/image` once image hosts and sizing are configured. Keep useful `alt` text, labels for form inputs, and visible focus states.

## 6. When you get stuck

1. Check whether the element has the class or `sx` value you expected.
2. Inspect **Computed** styles in browser DevTools to see the winning rule.
3. Check whether a parent is setting `display`, width, overflow, or positioning.
4. Check the viewport width and the active responsive breakpoint.
5. For MUI in Next.js, check the cache provider setup if styles flash or differ during hydration.

Official references: [Tailwind documentation](https://tailwindcss.com/docs), [MUI documentation](https://mui.com/material-ui/), and [MDN CSS](https://developer.mozilla.org/en-US/docs/Web/CSS).
