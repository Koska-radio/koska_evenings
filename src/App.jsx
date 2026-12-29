import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import PlayButton from "./PlayButton";
import Home from "./Home";
import Schedule from "./Schedule"
import Archive from "./Archive"
import catface from "./images/koska.webp";
import KoskaRadioMarquee from "./KoskaRadioMarquee";
import { NowPlayingProvider } from "./NowPlayingProvider";
import { PlayerProvider } from "./PlayerProvider";

function App() {
  return (
    <NowPlayingProvider>
      <PlayerProvider>
        <BrowserRouter>
          <div className="app">
            <header className="navbar">
              <img src={catface} alt="Koska Logo" className="koska-logo" />
              <nav className="nav-links">
                <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''}>
                  Home
                </NavLink>
                <NavLink to="/Schedule" className={({ isActive }) => isActive ? 'active' : ''}>
                  Schedule
                </NavLink>
                <NavLink to="/Archive" className={({ isActive }) => isActive ? 'active' : ''}>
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
                <Route path="/Gallery" element={<Navigate to="/Schedule" replace />} />
                <Route path="/Archive" element={<Archive />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </PlayerProvider>
    </NowPlayingProvider>
  );
}

export default App;