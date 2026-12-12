//LoginPageButton.tsx
//로그인 페이지에서 공통적으로 사용되는 버튼 컴포넌트

"use client";

import { ReactNode } from "react";

interface LoginPageButtonProps {
    icon ?: ReactNode | null;
    fontSize ?: number; // px 단위
    redirectUrl : string;
    children : string; // Text inside the button
}

export default function LoginPageButton({
  icon = null,
  fontSize = 16,
  redirectUrl,
  children,
}: LoginPageButtonProps) {
  // next/link 를 쓰면 안 된다: prod 에선 sso_login URL 이 프론트와 같은 origin 이라
  // Link 가 내부 페이지로 보고 RSC fetch(+prefetch)로 sso_login 을 한 번 더 호출한다.
  // 그러면 session state 가 덮어써져 sso_login_callback 이 401 을 낼 수 있다.
  return (
    <a
      href={redirectUrl}
      className={`
        inline-flex items-center justify-center gap-2 px-4 py-2
        rounded-lg bg-white text-[#ed3a3a] border border-[#dbdbdb]
        font-normal transition-shadow duration-300
        hover:shadow-[0_2px_6px_0_#d1d5db]
        text-[${fontSize}px]
      `}
    >
      {icon && <span>{icon}</span>}
      {children}
    </a>
  );
}