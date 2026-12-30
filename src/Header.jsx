import React from "react";
import { NavLink } from "react-router-dom";
import "./Header.css";
import { useContent } from "./ContentProvider";
import { resized } from "./lib/content";
import Marquee from "./Marquee";
import PlayButton from "./PlayButton";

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

/** The bar at the top of every page. NavLink tells screen readers the current page. */
function Header() {
  return (
    <header className="navbar">
      <Logo />
      <nav className="nav-links">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/Schedule">Schedule</NavLink>
        <NavLink to="/Archive">Archive</NavLink>
      </nav>
      <PlayButton />
      <Marquee />
    </header>
  );
}

export default Header;
