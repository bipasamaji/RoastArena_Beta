import React from "react";
import Header from "../../components/layout/header/Header";
import HeroSection from "./sections/HeroSection/HeroSection";
import BattleCard from "./sections/BattlePreview/BattleCard";
import "./Home.css";

const Home: React.FC = () => {
  return (
    <div className="home">
      <Header />

      <main className="home-main">
        <HeroSection />
        <BattleCard />
      </main>
    </div>
  );
};

export default Home;
