"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import * as ChannelService from "@channel.io/channel-web-sdk-loader";
import { channelTalkPluginKey, isChannelTalkButtonHidden } from "@/lib/channelTalk";
import { useMe } from "@/lib/query/user";

export default function ChannelTalkProvider() {
  const { data: user } = useMe();
  const pathname = usePathname();
  // ref로 두면 부팅이 끝나도 아래 effect들이 다시 실행되지 않아 닉네임이 누락될 수 있다.
  const [isBooted, setIsBooted] = useState(false);
  const nickname = user?.nickname;
  // 채팅 화면은 입력창이 화면 맨 아래에 있어서 플로팅 버튼이 전송 버튼을 가린다.
  const isChatPage = pathname.startsWith("/chat");

  // 유저 정보를 의존성에 넣지 않는다. 넣으면 유저가 바뀔 때마다 shutdown과 boot가 반복된다.
  useEffect(() => {
    if (!channelTalkPluginKey) return;

    let isCancelled = false;

    ChannelService.loadScript();
    ChannelService.boot(
      {
        pluginKey: channelTalkPluginKey,
        hideChannelButtonOnBoot: isChannelTalkButtonHidden,
      },
      (error) => {
        if (isCancelled) return;
        if (error) {
          console.warn("채널톡 부팅 실패:", error);
          return;
        }
        setIsBooted(true);
      },
    );

    return () => {
      isCancelled = true;
      setIsBooted(false);
      ChannelService.shutdown();

      // 지우지 않으면 재마운트 시 loadScript()가 초기화를 건너뛴다. (StrictMode 포함)
      const w = window as unknown as Record<string, unknown>;
      delete w.ChannelIO;
      delete w.ChannelIOInitialized;
    };
  }, []);

  useEffect(() => {
    if (!isBooted || !nickname) return;
    // 채널톡에는 닉네임만 전달한다.
    ChannelService.updateUser({ profile: { name: nickname } });
  }, [isBooted, nickname]);

  useEffect(() => {
    if (!isBooted || isChannelTalkButtonHidden) return;
    if (isChatPage) ChannelService.hideChannelButton();
    else ChannelService.showChannelButton();
  }, [isBooted, isChatPage]);

  return null;
}
