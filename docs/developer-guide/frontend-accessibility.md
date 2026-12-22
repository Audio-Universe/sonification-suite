# Frontend Accessibility

This page explains the basic accessibility patterns to follow when building
frontend components in the Sonification Suite.

Our current accessibility approach ensures components can be used with a keyboard and screen reader, important changes are announced clearly and the interface displays well on mobile devices/smaller screens.

The frontend uses React, TypeScript, and Chakra UI. When building a component,
prefer Chakra components and normal HTML elements rather than recreating a
button or form control yourself.

## Component checklist

Before finishing a new component, check that:

- [ ] It uses a button or link for an action or navigation.
- [ ] Icon-only buttons have an `aria-label`.
- [ ] It can be reached and used with the keyboard.
- [ ] Form fields have visible labels.
- [ ] Loading, success, and error states are communicated with text.
- [ ] It works on both narrow and wide screens.
- [ ] Important content moves into view or receives focus after an action.

## ARIA labels

ARIA labels give controls and objects a name for screen readers. Text on a
button is normally enough on its own, but icon-only controls need an explicit
label.

```tsx
<IconButton aria-label="Close" onClick={onClose}>
  <LuX />
</IconButton>
```

Describe the action and, if necessary, what it affects:

- `Go back`
- `Home button`
- `Preview Kepler Style`
- `Remove mapping`
- `Open Audio Universe website in new tab`

Form fields should use visible `Field.Label` text:

```tsx
<Field.Root>
  <Field.Label>Number of stars</Field.Label>
  <NumberInput.Root>
    <NumberInput.Input />
  </NumberInput.Root>
</Field.Root>
```

Some controls need `aria-labelledby` or `aria-valuetext`:

- Use `aria-labelledby` when a control has a label elsewhere in the component.
- Use `aria-valuetext` when a slider or number input should be described with
  useful words, such as `"5 seconds"` or `"10 days per second"`.

The volume mixer in `components/ui/sonify/VolumeMixer.tsx` is an example of
`aria-labelledby`. It gives each slider the name of the corresponding layer,
such as `"Layer 1 volume"`.

## Keyboard navigation

Buttons and links are keyboard accessible automatically. Use the existing Chakra
components wherever possible, rather than placing `onClick` on a plain `Box`,
`Text`, or `Card`.

Use a real link for navigation and a real button for actions. For example:

```tsx
<Button onClick={handleSonify}>
  Sonify
</Button>
```

If a component must behave like a button without being one, add both
`role="button"` and keyboard handling:

```tsx
<Card.Root
  onClick={handleOpen}
  tabIndex={0}
  role="button"
  aria-label={`Open ${module.label}`}
  onKeyDown={(event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpen();
    }
  }}
>
  {/* Card content */}
</Card.Root>
```

The usual keyboard rules are:

- Use Enter or Space to activate a button-like control.
- Use Tab to move through controls in the page.
- Use arrow keys for sliders and controls that work as lists or selections.
- Use Escape to close dialogs and menus.
- Keep the visible keyboard focus indicator; do not remove it with global CSS.

Chakra handles keyboard behaviour for dialogs, drawers, menus, and many form
controls. Let these components manage focus instead of adding extra
`tabIndex` values.

The shared `PageContainer` includes a **Skip to content** link and a main
content area, allowing keyboard users to skip the header by moving keyboard focus to `#main-content` when this link is
used. New pages should be placed inside a `PageContainer` to maintain the Skip to Content option.

When route navigation changes the page, `ScrollToTop` resets the browser scroll
position to the top. For actions within a page, scroll or focus the relevant
result only after it is ready.

## Feedback and live regions

Users should not need to watch the screen to understand that something is
loading or has completed. The Suite uses live regions for this purpose.

Use `role="status"` and `aria-live="polite"` for progress or successful updates:

```tsx
<VisuallyHidden>
  <div role="status" aria-live="polite" aria-atomic="true">
    {soniReady
      ? "Sonification generated successfully. Audio player is now available."
      : ""}
  </div>
</VisuallyHidden>
```

Use `role="alert"` and `aria-live="assertive"` for an error that needs immediate
attention:

```tsx
<ErrorMsg
  message="The sonification could not be generated."
  onClose={clearError}
/>
```

Existing shared components already follow these patterns:

- `LoadingMessage` announces loading updates and can include a cancel button.
- `ErrorMsg` announces errors and provides a dismiss button.
- `ValidationBadges` announces validation progress and completion.

Keep live-region messages short and update them only when something changes.
The following pattern is used for longer actions:

- Before starting, announce that the action is running.
- When it finishes, announce the result.
- Move focus or scroll to the new content if it is the next useful place to
  continue.

For example:

- A light curve search changes the live-region text to report the number of
  results.
- When the search results appear, the page scrolls to the results heading and
  moves focus there.
- After a sonification is generated, the page moves focus to the audio player
  and announces that the player is available.

Use `scrollIntoView` to bring a result into view and `focus()` to move keyboard
and screen-reader focus to the relevant heading or control. Give programmatic
focus targets a `tabIndex={-1}`.

The light curve search in `components/pages/Lightcurves.tsx` is a complete
example. When `resultsReady` changes, it scrolls to the results heading and
moves focus there:

```tsx
const searchResultsRef = useRef<HTMLHeadingElement>(null);

useEffect(() => {
  if (resultsReady && searchResultsRef.current) {
    searchResultsRef.current.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    searchResultsRef.current.focus();
  }
}, [resultsReady]);

<Heading ref={searchResultsRef} tabIndex={-1}>
  Search results for {searchTerm}
</Heading>
```

The same page also uses a visually hidden live region to announce the result:

```tsx
<VisuallyHidden>
  <div role="status" aria-live="polite" aria-atomic="true">
    {resultsReady
      ? `${lightcurves.length} results found for ${searchTerm}`
      : ""}
  </div>
</VisuallyHidden>
```

This means a sighted keyboard user sees the results move into view, while a
screen-reader user hears the result count and has focus moved to the heading
that introduces the results.

Do not move focus for every small change. For example, each character entered
in a search box should not trigger a scroll or announcement.

## Mobile layouts

We use Chakra layout props such as `base`, `sm`, `md`, and `lg` to adapt
components for screen size. `base` applies to the smallest screens, and larger
breakpoints apply as the screen grows.

The usual pattern is to stack content vertically on mobile and place it side by
side on larger screens:

```tsx
<Stack direction={{ base: "column", md: "row" }} gap="4">
  <Box width={{ base: "100%", md: "50%" }}>First</Box>
  <Box width={{ base: "100%", md: "50%" }}>Second</Box>
</Stack>
```

Common responsive patterns in the app include:

- Full-width components on mobile and 50% widths on medium or large screens.
- A mobile navigation drawer below the `md` breakpoint.
- Desktop navigation above the `md` breakpoint.
- Wrapped cards and buttons using `wrap="wrap"`.
- Horizontal scrolling for wide regions such as breadcrumbs and the volume mixer.
- A separate mobile view for layouts that cannot simply shrink.

For example, `PageContainer` renders `NavDrawer` on small screens and the desktop
header on medium screens and above.

Responsive behaviour must not remove keyboard access or make controls overlap.
Keep text, controls, and loading messages usable at narrow widths and when the
browser is zoomed.

<small>
  :octicons-light-bulb-16:
  You can test different display sizes in most browsers' developer tools.
</small>