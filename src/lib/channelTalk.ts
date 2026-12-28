// 플러그인 키가 없으면 SDK를 로드하지 않고, 문의 버튼도 보여주지 않는다.
export const channelTalkPluginKey =
  process.env.NEXT_PUBLIC_CHANNELTALK_PLUGIN_KEY?.trim() || undefined;

// 환경변수는 문자열이라 "false"도 truthy다. "true"일 때만 숨긴다.
export const isChannelTalkButtonHidden =
  process.env.NEXT_PUBLIC_CHANNELTALK_BUTTON_HIDDEN?.trim().toLowerCase() === "true";

const STORAGE_PREFIX = "Channel.";
const isChannelTalkCookie = (name: string) =>
  name === "ch-veil-id" || name.startsWith("ch-session-");

/**
 * 이 브라우저에 남은 채널톡 익명 유저 정보를 지운다.
 *
 * ChannelService.shutdown()은 SDK 메모리만 초기화한다. 익명 유저 식별자(ch-veil-id)는 쿠키와
 * localStorage에 1년간 남아서, 지우지 않으면 같은 브라우저로 로그인한 다음 유저에게 이전 유저의
 * 대화가 보인다. 공식 API가 없어 SDK가 쓰는 이름을 직접 지운다.
 */
export const clearChannelTalkSession = () => {
  // 쿠키가 어느 상위 도메인에 저장됐는지 읽을 수 없으므로 가능한 도메인을 모두 시도한다.
  const labels = window.location.hostname.split(".");
  const domains = labels.map((_, i) => `; Domain=${labels.slice(i).join(".")}`);

  document.cookie
    .split("; ")
    .map((cookie) => cookie.split("=")[0])
    .filter(isChannelTalkCookie)
    .forEach((name) => {
      ["", ...domains].forEach((domain) => {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain}`;
      });
    });

  try {
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith(STORAGE_PREFIX))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // 저장소 접근이 막힌 브라우저에서는 SDK도 localStorage에 저장하지 못한다.
  }
};
