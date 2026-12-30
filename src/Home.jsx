import React from "react";
import "./Home.css";
import Footer from "./Footer";
import HomePlayer from "./HomePlayer";
import Showcase from "./Showcase";

function Home() {
  return (
    <div>
      <div className="home-container">
        <div className="home-panel">
          <HomePlayer />
          <Showcase />
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default Home;
