import React, { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";

import EmailVerificationBanner from "@/features/auth/components/EmailVerificationBanner";

import Navbar from "../NavBar/Navbar";
import MobileNav from "../NavBar/MobileNav";
import LeftSideBar from "../LeftSideBar";
import RightSideBar from "../RightSideBar";

const Layout = () => {
  const { pathname } = useLocation();
  const showRightSidebar = pathname === "/home" || pathname === "/newsfeeds";

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-white border-b">
        <Navbar />
      </header>

      {/* Main Layout */}
      <div className="mx-auto flex w-full max-w-7xl flex-1">
        {/* Left Sidebar */}
        <aside className="hidden shrink-0 border-r bg-white md:block md:w-[240px]">
          <LeftSideBar />
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 bg-gray-50 px-3 pb-24 pt-3 sm:px-4 sm:pt-4 md:pb-6">
          <div className="mx-auto w-full max-w-7xl">
            <EmailVerificationBanner />
          </div>
          <Suspense
            fallback={
              <div className="flex justify-center items-center py-20">
                <div className="w-10 h-10 border-4 border-blue-400 border-dashed rounded-full animate-spin" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>

        {/* Right Sidebar */}
        {showRightSidebar && (
          <aside className="hidden w-[300px] shrink-0 border-l bg-white xl:block">
            <RightSideBar />
          </aside>
        )}
      </div>

      {/* Mobile Navigation */}
      <footer className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t z-50">
        <MobileNav />
      </footer>
    </div>
  );
};

export default Layout;
