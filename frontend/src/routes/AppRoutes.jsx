import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import Signup from "@/features/auth/pages/SignupPage";
import Login from "@/features/auth/pages/LoginPage";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoutes from "./PublicRoutes";
import Home from "@/components/Home";
import Profile from "@/features/profile/MyProfile";
import PostDetailPage from "@/features/post/PostDetailPage";
import FriendContainer from "@/features/friend/FriendContainer";
import Messanger from "@/features/message/Messanger";
import OtherProfile from "@/features/profile/OtherProfile";
import ForgetPassword from "@/features/auth/pages/ForgetPasswordPage";
import ResetPassword from "@/features/auth/pages/ResetPasswordPage";
import CheckEmailPage from "@/features/auth/pages/CheckEmailPage";
import VerifyEmailPage from "@/features/auth/pages/VerifyEmailPage";
import ConfirmEmailChangePage from "@/features/auth/pages/ConfirmEmailChangePage";
import LegacyResetPage from "@/features/auth/pages/LegacyResetPage";
import NotificationPage from "@/features/notification/NotificationPage";

import SettingLayout from "@/features/settings/components/SettingLayout";
import Account from "@/features/settings/pages/Account";
import Privacy from "@/features/settings/pages/Privacy";
import Security from "@/features/settings/pages/Security";
import Notification from "@/features/settings/pages/Notification";

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Protected Routes */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          {/* Nested routes inside Layout */}
          <Route element={<Navigate to="/home" replace />} />
          <Route index path="/home" element={<Home />} />
          <Route path="profile" element={<Profile />} />
          <Route path="/friend" element={<FriendContainer />} />
          <Route path="/newsfeeds" element={<Home />} />
          <Route path="/post/:postId" element={<PostDetailPage />} />

          <Route path="/user/profile/:Id" element={<OtherProfile />} />
          <Route
            path="/notification"
            element={<NotificationPage></NotificationPage>}
          />
          {/* Add more protected routes here */}
        </Route>
        <Route
          path="/messanger"
          element={
            <ProtectedRoute>
              <Messanger />
            </ProtectedRoute>
          }
        />
        <Route
          path="/setting"
          element={
            <ProtectedRoute>
              <SettingLayout />
            </ProtectedRoute>
          }
        >
          <Route path="account" element={<Account />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="security" element={<Security />} />
          <Route path="notification" element={<Notification />} />
        </Route>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicRoutes>
              <Login />
            </PublicRoutes>
          }
        />
        <Route
          path="/forget-password"
          element={
            <PublicRoutes>
              <ForgetPassword />
            </PublicRoutes>
          }
        />
        <Route path="/reset/:id/:token" element={<LegacyResetPage />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/check-email" element={<CheckEmailPage />} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
        <Route
          path="/confirm-email-change/:token"
          element={<ConfirmEmailChangePage />}
        />

        <Route
          path="/signup"
          element={
            <PublicRoutes>
              <Signup />
            </PublicRoutes>
          }
        />

        {/* Fallback route */}
        <Route
          path="*"
          element={
            <ProtectedRoute>
              <Navigate to="/home" replace />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;
