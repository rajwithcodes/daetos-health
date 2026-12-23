import { lazy, Suspense } from "react";

import "./App.css";

const ComponentPlayground = import.meta.env.DEV
  ? lazy(() =>
    import(
      "./features/dev/ComponentPlayground/ComponentPlayground.jsx"
    )
  )
  : null;

function AppInitialization() {
  return (
    <main className="app-initialization">
      <div className="app-initialization__content">
        <span className="app-initialization__eyebrow">
          DAETOS HEALTH
        </span>

        <h1>Hospital Management System</h1>

        <p>
          A unified workspace for modern hospital operations.
        </p>

        <div className="app-initialization__status">
          <span
            className="app-initialization__status-dot"
            aria-hidden="true"
          />

          Frontend foundation
        </div>
      </div>
    </main>
  );
}

function App() {
  if (import.meta.env.DEV && ComponentPlayground) {
    return (
      <Suspense fallback={<AppInitialization />}>
        <ComponentPlayground />
      </Suspense>
    );
  }

  return <AppInitialization />;
}

export default App;