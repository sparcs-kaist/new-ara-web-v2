import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import NavBarMore from "./NavBarMore";
import { usePathname } from "next/navigation";
import Image from "next/image";

export default function NavBarHamburger() {
  const [isOpen, setIsOpen] = useState(false);
  // 메뉴가 시작할 y 좌표 (= NavBar 아래쪽 끝). 고정값(77px)을 쓰면 모바일 NavBar 높이(60px)와 달라 틈이 생긴다.
  const [menuTop, setMenuTop] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // 메뉴가 열려 있는 동안 뒤 페이지가 스크롤되지 않게 막고, Esc로 닫을 수 있게 한다.
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const toggle = () => {
    if (!isOpen) {
      const nav = wrapperRef.current?.closest("nav");
      setMenuTop(Math.max(0, nav?.getBoundingClientRect().bottom ?? 0));
    }
    setIsOpen((open) => !open);
  };

  return (
    <div
      ref={wrapperRef}
      style={{ marginRight: "clamp(20px, 5vw, 150px)" }}
      className="flex justify-center items-center space-x-[10px] z-50"
    >
      {/*z-50 : 최상단*/}
      {/*글쓰기 버튼*/}
      <Link href="/write">
        <Image src="/write.png" width={24} height={24} alt="글쓰기" />
      </Link>
      {/*메뉴 버튼*/}
      <div>
        <button
          onClick={toggle}
          className="p-2"
          aria-label={isOpen ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={isOpen}
        >
          <Image
            src={isOpen ? "/NavBarClose.png" : "/NavBarHamburger.png"}
            width={24}
            height={24}
            alt=""
          />
        </button>
        {isOpen && <NavBarMore top={menuTop} onClose={() => setIsOpen(false)} />}
      </div>
    </div>
  );
}
