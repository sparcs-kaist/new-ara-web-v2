"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import React from "react";
import "./globals.css";
import NavBar from "@/components/NavBar/NavBar";
import Footer from "@/components/Footer/Footer";
import "@/i18n";
import { isCancelledError, QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { meQueryOptions } from "@/lib/query/user";
import { isInShell } from "@/app/web_view/_bridge/isInShell";
import { ShellBackHandler } from "@/app/web_view/_components/ShellBackHandler";

export default function RootLayout({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  // Vue -> Next.js 마이그레이션 : Vue의 Service Worker가 남아 있는 문제가 있음
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => {
          registration.unregister();
        });
      });
    }
  }, []);

  useEffect(() => setMounted(true), []);

  // 로그인 확인. 화면을 막지 않고 페이지와 동시에 진행하고, 실패하면 로그인 페이지로 보낸다.
  // /auth-handler 는 로그인을 처리하는 중이므로 확인하지 않는다.
  useEffect(() => {
    if (pathname === "/login" || pathname === "/auth-handler") return;

    // The WebView shell owns its own auth flow (Main page redirects to
    // /web_view/Login on 401). Bouncing /web_view/* into the desktop
    // /login here would pop the user out of the WebView entirely.
    if (pathname.startsWith("/web_view")) return;

    async function checkAuth() {
      try {
        await queryClient.fetchQuery(meQueryOptions);
      } catch (error) {
        if (isCancelledError(error)) return;
        console.error("인증 실패, 로그인 페이지로 리다이렉트합니다.");
        window.location.href = isInShell() ? "/web_view/Login" : "/login";
      }
    }

    checkAuth();
  }, [pathname]);

  const renderContent = () => {
    // 네비게이션 바의 /me 요청이 401 을 받으면 로그인 처리가 끊기므로 /auth-handler 도 본문만 그린다
    if (pathname === "/login" || pathname === "/auth-handler") {
      return (
        <QueryClientProvider client={queryClient}>
          <main className="h-full">{children}</main>
        </QueryClientProvider>
      );
    }

    // 페이지들은 브라우저에서만 렌더링한다 (서버 렌더링 시 hydration 불일치 방지)
    if (!mounted) {
      return (
        <QueryClientProvider client={queryClient}>
          <div className="flex items-center justify-center min-h-screen">
            <div className="w-10 h-10 border-4 border-[#ed3a3a]/30 border-t-[#ed3a3a] rounded-full animate-spin" />
          </div>
        </QueryClientProvider>
      );
    }

    if (pathname.startsWith("/web_view")) {
      return <main className="h-full">{children}</main>;
    }

    if (pathname.startsWith("/chat")) {
      return (
        <QueryClientProvider client={queryClient}>
          <NavBar />
          <main>{children}</main>
        </QueryClientProvider>
      );
    }

    return (
      <QueryClientProvider client={queryClient}>
        <NavBar />
        <main>{children}</main>
        <Footer />
      </QueryClientProvider>
    );
  };

  return (
    <html lang="ko">
      <head>
        <link
          href="https://fonts.googleapis.com/icon?family=Material+Icons"
          rel="stylesheet"
        />
      </head>
      <body className="h-screen">
        {!pathname.startsWith("/web_view") && <ShellBackHandler />}
        {renderContent()}
      </body>
    </html>
  );
}
