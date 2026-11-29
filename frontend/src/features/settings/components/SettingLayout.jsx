import React from "react";
import { Outlet } from "react-router-dom";

import Navbar from "@/components/NavBar/Navbar";

import ASidebar from "./ASidebar";

const SettingLayout = () => (
  <div className="min-h-screen bg-gray-50">
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white">
      <Navbar />
    </header>

    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:px-4 md:flex-row md:gap-6 md:py-6">
      <ASidebar />
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  </div>
);

export default SettingLayout;
