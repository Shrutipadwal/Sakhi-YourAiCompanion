import { Link } from "react-router-dom";
import MemoryManager from "../components/MemoryManager";

function MyJourney() {
  return (
    <main className="page-shell journey-shell">
      <section className="journey-panel">
        <header className="journey-header">
          <div className="journey-heading-copy">
            <span className="journey-eyebrow">🌱 My Journey</span>
            <h1>Here is what Sakhi remembers about you.</h1>
            <p>
              This space is your personal growth profile — a calm view of what
              Sakhi has learned about your goals, focus, motivation, and
              preferences. Edit or remove anything that doesn’t feel right.
            </p>
          </div>
          <Link to="/chat" className="journey-back-link">
            Back to chat
          </Link>
        </header>
        <MemoryManager />
      </section>
    </main>
  );
}

export default MyJourney;
