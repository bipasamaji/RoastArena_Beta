import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "../pages/Home/Home";
// import RoastPage from "../pages/Roast";
// import LivePage from "../pages/Live";
// import Leaderboard from "../pages/Leaderboard";
import NotFound from "../pages/NotFound";

export const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        {/* <Route path="/roast" element={<RoastPage />} />
        <Route path="/live" element={<LivePage />} />
        <Route path="/leaderboard" element={<Leaderboard />} /> */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};
