import { Link } from "react-router-dom";
import MemoryManager from "../components/MemoryManager";

function MyJourney() {
  return (
    <main className="page-shell journey-shell">
      <section className="journey-panel">
        <header className="journey-topbar">
          <Link to="/chat" className="journey-back-link">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M12.5 4.5 7 10l5.5 5.5" />
            </svg>
            <span>Back to chat</span>
          </Link>
          <span className="journey-topbar-label">YOUR PERSONAL SPACE</span>
        </header>

        <section className="journey-hero">
          <div className="journey-hero-copy">
            <span className="journey-eyebrow">A little more about you</span>
            <h1>My Journey</h1>
            <p>
              A thoughtful collection of things you’ve shared with Sakhi.
              Review, edit, or remove anything whenever you like.
            </p>
          </div>
          <div className="journey-hero-art" aria-hidden="true">
            <span className="journey-hero-orbit" />
            <span className="journey-hero-spark journey-hero-spark-one">✦</span>
            <span className="journey-hero-spark journey-hero-spark-two">✧</span>
            <svg viewBox="0 0 92 92">
              <path d="M46 69c-2-14 3-30 20-42 2 17-3 31-20 42Z" />
              <path d="M46 70c2-13-3-24-17-33-2 13 3 25 17 33Z" />
              <path d="M46 70V45" />
            </svg>
          </div>
        </section>

        <MemoryManager />
      </section>
    </main>
  );
}

export default MyJourney;
