//LoginPageButton.tsx
//로그인 페이지에서 공통적으로 사용되는 버튼 컴포넌트

"use client";

import { MouseEvent, ReactNode, useEffect, useRef, useState } from "react";

interface LoginPageButtonProps {
    icon ?: ReactNode | null;
    fontSize ?: number; // px 단위
    redirectUrl : string;
    children : string; // Text inside the button
    // true 면 첫 클릭 이후의 클릭을 무시한다 (SSO 로그인처럼 중복 요청이 문제가 되는 링크용)
    singleClick ?: boolean;
}

export default function LoginPageButton({
  icon = null,
  fontSize = 16,
  redirectUrl,
  children,
  singleClick = false,
}: LoginPageButtonProps) {
  // 같은 프레임의 연속 클릭도 막도록 state 가 아닌 ref 로 판정한다.
  const clickedRef = useRef(false);
  const [clicked, setClicked] = useState(false);

  // 뒤로가기로 bfcache 에서 복원되면 클릭 상태가 남아 버튼이 계속 막히므로 초기화한다.
  useEffect(() => {
    if (!singleClick) return;
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        clickedRef.current = false;
        setClicked(false);
      }
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [singleClick]);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!singleClick) return;
    // sso_login 은 호출될 때마다 session state 를 덮어쓰므로 연속 호출되면
    // sso_login_callback 에서 state 가 어긋나 401 이 날 수 있다.
    if (clickedRef.current) {
      e.preventDefault();
      return;
    }
    clickedRef.current = true;
    setClicked(true);
  };

  // next/link 를 쓰면 안 된다: prod 에선 sso_login URL 이 프론트와 같은 origin 이라
  // Link 가 내부 페이지로 보고 RSC fetch(+prefetch)로 sso_login 을 한 번 더 호출한다.
  // 그러면 session state 가 덮어써져 sso_login_callback 이 401 을 낼 수 있다.
  return (
    <a
      href={redirectUrl}
      onClick={onClick}
      aria-disabled={clicked || undefined}
      className={`
        inline-flex items-center justify-center gap-2 px-4 py-2
        rounded-lg bg-white text-[#ed3a3a] border border-[#dbdbdb]
        font-normal transition-shadow duration-300
        hover:shadow-[0_2px_6px_0_#d1d5db]
        text-[${fontSize}px]
        ${clicked ? "pointer-events-none opacity-60" : ""}
      `}
    >
      {icon && <span>{icon}</span>}
      {children}
    </a>
  );
}
