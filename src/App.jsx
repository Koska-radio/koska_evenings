import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import Archive from "./Archive";
import CollectivePage from "./CollectivePage";
import { ContentProvider, useContent } from "./ContentProvider";
import Header from "./Header";
import Home from "./Home";
import { resized } from "./lib/content";
import { NowPlayingProvider } from "./NowPlayingProvider";
import { PlayerProvider } from "./PlayerProvider";
import Schedule from "./Schedule";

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

function App() {
  return (
    <ContentProvider>
      <NowPlayingProvider>
        <PlayerProvider>
          <BrowserRouter>
            <div className="app">
              <PageBackground />
              <Header />
              <main className="main-content">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/Schedule" element={<Schedule />} />
                  <Route path="/Archive" element={<Archive />} />
                  <Route path="/Archive/:slug" element={<CollectivePage />} />
                  {/* The Schedule's old address */}
                  <Route
                    path="/Gallery"
                    element={<Navigate to="/Schedule" replace />}
                  />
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
