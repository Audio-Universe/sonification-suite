# Sonification Suite - Frontend

The frontend is built using React, TypeScript and Vite, with Chakra UI for the user interface.

## Getting Started

### Prerequisites

* [Node.js](https://nodejs.org/)
* npm (included with Node.js)

### Installation

Navigate to the frontend directory:

```bash
cd src/frontend
```

Install the project dependencies:

```bash
npm install
```

### Running in Development

Start the Vite development server:

```bash
npm run dev
```

Vite will provide a local URL (`http://localhost:5173`) where you can access the frontend in your browser.

The development server uses file watching (similar to the backend), so changes to your source files are reflected in the browser as you work.

## Building for Production

To create a production build:

```bash
npm run build
```

The generated files will be placed in the `dist` directory.

## Frontend Tests

The frontend test suite uses Vitest, React Testing Library, user-event, MSW, and
vitest-axe. Tests run in jsdom with the same Chakra UI provider and in-memory
router used by the app's components. MSW intercepts backend calls, and
unhandled requests fail tests so the suite does not depend on a running backend.

```bash
npm test                 # Run tests once
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Run tests with V8 coverage
```

### Current test coverage

1. **Data Composer:** layer creation, duplication, deletion, reuse, validation,
   upload, and navigation, including the shared Composer context.
2. **Planetaria and navigation:** card activation, keyboard behavior,
   breadcrumbs, and workflow navigation state.
3. **Backend-backed page behaviors:** Light Curves suggestions and filtering,
   Constellations discovery and navigation, Night Sky coordinate submission,
   Refine skip navigation, Style preset selection, and Sonify generation and
   spectrogram controls. API request helper tests cover successful responses,
   HTTP errors, and network failures.
4. **Upload and configuration forms:** file and data validation, style mapping,
   sonification settings, and relevant dialogs.
5. **Accessibility-critical UI:** the shared page shell, skip navigation,
   breadcrumbs, menus, dialogs, accessible names, keyboard interaction, and
   axe scans.
6. **Refine menus and shared UI:** all four refine menus cover a representative
   API-backed workflow. UI component tests cover navigation, dialogs, uploads,
   downloads, tooltips, style/audio controls, constellation ordering,
   validation, notifications, color mode, and layer volume controls.

Coverage is behavioral but not exhaustive: loading, empty, and error states
still need page-specific tests where applicable, and keyboard/focus and
accessibility scans do not yet cover every UI component.

