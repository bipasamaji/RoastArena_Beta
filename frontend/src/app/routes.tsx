import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

import Home from "../pages/Home/Home";
import AuthPage from "../pages/Auth/AuthPage";
import NotFound from "../pages/NotFound";

export const AppRoutes = () => {
  return (
    <BrowserRouter>
      <LayoutWithHome />
    </BrowserRouter>
  );
};

/* 👇 THIS IS STEP 2
   SAME FILE: routes.tsx
*/
const LayoutWithHome = () => {
  const location = useLocation();

  const isAuthRoute =
    location.pathname === "/login" ||
    location.pathname === "/signup";

  return (
    <>
      {/* Home always stays behind */}
      <Home />

      <Routes>
        {isAuthRoute && (
          <>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/signup" element={<AuthPage />} />
          </>
        )}

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
};
