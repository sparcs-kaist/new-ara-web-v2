import { NextResponse, type NextRequest } from "next/server";
import { apiUrl } from "@/lib/api/apiUrl";

const SESSION_COOKIE = "sessionid"; // Django 기본 세션 쿠키
const apiHostname = new URL(apiUrl).hostname;

/**
 * 비로그인 유저를 화면이 그려지기 전에 로그인 페이지로 보낸다.
 *
 * 쿠키가 있는지만 본다. 세션이 유효한지는 layout의 /me 요청이 확인하므로,
 * 로그인한 유저의 첫 화면은 느려지지 않는다.
 */
export function middleware(request: NextRequest) {
  // API와 도메인이 다르면(로컬 개발 등) 세션 쿠키가 여기로 오지 않아 로그인 여부를 알 수 없다.
  const hostname = request.headers.get("host")?.split(":")[0];
  if (hostname !== apiHostname) return NextResponse.next();

  // 앱 WebView는 로그인 화면이 따로 있어서 클라이언트가 처리한다.
  if (/AraNative/.test(request.headers.get("user-agent") ?? "")) return NextResponse.next();

  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // API, 로그인 과정, 앱 화면, 정적 파일(확장자가 있는 경로)은 제외한다.
  matcher: ["/((?!api(?:/|$)|_next/|login(?:/|$)|auth-handler(?:/|$)|web_view(?:/|$)|.*\\.).*)"],
};
