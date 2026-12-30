import React from "react";
import "./App.css";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
} from "react-router-dom";
import PlayButton from "./PlayButton";
import Home from "./Home";
import Schedule from "./Schedule";
import Archive from "./Archive";
import KoskaRadioMarquee from "./KoskaRadioMarquee";
import { NowPlayingProvider } from "./NowPlayingProvider";
import { PlayerProvider } from "./PlayerProvider";
import { ContentProvider, useContent } from "./ContentProvider";
import { resized } from "./lib/content";

function PageBackground() {
  const { background, loading } = useContent();
  if (loading || !background) return null;
  return (
    <div
      className="page-background"
      style={{ backgroundImage: `url("${resized(background, 2560)}")` }}
    />
  );
}

function Logo() {
  const { logo, loading } = useContent();
  return (
    <img
      src={resized(logo, 200)}
      alt="Koska Logo"
      className="koska-logo"
      style={loading ? { visibility: "hidden" } : undefined}
    />
  );
}

function App() {
  return (
    <ContentProvider>
      <NowPlayingProvider>
        <PlayerProvider>
          <BrowserRouter>
            <div className="app">
              <PageBackground />
              <header className="navbar">
                <Logo />
                <nav className="nav-links">
                  <NavLink
                    to="/"
                    className={({ isActive }) => (isActive ? "active" : "")}
                  >
                    Home
                  </NavLink>
                  <NavLink
                    to="/Schedule"
                    className={({ isActive }) => (isActive ? "active" : "")}
                  >
                    Schedule
                  </NavLink>
                  <NavLink
                    to="/Archive"
                    className={({ isActive }) => (isActive ? "active" : "")}
                  >
                    Archive
                  </NavLink>
                </nav>
                <PlayButton />
                <KoskaRadioMarquee />
              </header>

              <main className="main-content">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/Schedule" element={<Schedule />} />
                  <Route
                    path="/Gallery"
                    element={<Navigate to="/Schedule" replace />}
                  />
                  <Route path="/Archive" element={<Archive />} />
                </Routes>
              </main>
            </div>
          </BrowserRouter>
        </PlayerProvider>
      </NowPlayingProvider>
    </ContentProvider>
  );
}

export default App;
