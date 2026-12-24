/* eslint-disable */

"use client";
import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import SmallBoardMyInfo from "@/app/myinfo/components/SmallBoardMyInfo";
import { MyActivity } from "@/app/myinfo/components/MyActivity";
import PostSetting from "@/app/myinfo/components/PostSetting";
import BlockedUser from "@/app/myinfo/components/BlockedUser";
import Profile from "@/app/myinfo/components/Profile";
import { ProfileRecentArticleList } from "../../containers/ArticleList";
import { ProfileBookmarkedArticlesList } from "../../containers/ArticleList";
import { ProfileMyArticleList } from "../../containers/ArticleList";
import { ProfileNotificationList } from "../../containers/NotificationList";

import clsx from "clsx";

const TABS = ["내가 쓴 글", "최근 본 글", "담아둔 글", "알림"] as const;
type TabType = (typeof TABS)[number];

const MyInfo = () => {
  const searchParams = useSearchParams();
  const initialTab: TabType = useMemo(() => {
    const q = (searchParams?.get("tab") || "").toLowerCase();
    if (q === "notification" || q === "알림") return "알림";
    if (q === "recent" || q === "최근" || q === "recent-view")
      return "최근 본 글";
    if (q === "bookmark" || q === "bookmarked" || q === "담아둔 글")
      return "담아둔 글";
    if (q === "mine" || q === "my" || q === "내가 쓴 글") return "내가 쓴 글";
    return "내가 쓴 글";
  }, [searchParams]);

  const [tab, setTab] = useState<TabType>(initialTab);
  const [pages, setPages] = useState<Record<TabType, number>>({
    "내가 쓴 글": 1,
    "최근 본 글": 1,
    "담아둔 글": 1,
    알림: 1,
  });

  const [searches, setSearches] = useState<Record<TabType, string>>({
    "내가 쓴 글": "",
    "최근 본 글": "",
    "담아둔 글": "",
    알림: "",
  });

  const [filters, setFilters] = useState({
    seeSexual: false,
    seeSocial: false,
  });

  const handleSearchChange = (newSearch: string) => {
    setSearches((prev) => ({ ...prev, [tab]: newSearch }));
    setPages((prev) => ({ ...prev, [tab]: 1 }));
  };

  const currentSearch = searches[tab];

  return (
    <div className="flex flex-col lg:flex-row px-4 sm:px-8 lg:px-[120px] py-4 gap-10">
      {/* 좌측 프로필 + 설정 (모바일에서는 위에 쌓아서 보여 준다. 이전에는 lg 미만에서 숨겨져 설정·차단 목록에 들어갈 방법이 없었다) */}
      <div className="flex flex-col w-full lg:w-[270px] flex-shrink-0 gap-4 items-center">
        <Profile />
        <SmallBoardMyInfo title="활동 기록">
          <MyActivity />
        </SmallBoardMyInfo>
        <SmallBoardMyInfo title="설정">
          <PostSetting onSettingChange={setFilters} />
        </SmallBoardMyInfo>
        <SmallBoardMyInfo title="차단한 유저">
          <BlockedUser />
        </SmallBoardMyInfo>
      </div>

      {/* 우측 게시글 리스트 */}
      <div className="flex flex-col flex-1">
        <div className="flex justify-between items-end border-b border-gray-200 pb-3 mt-[17px]">
          {/* 탭 네비게이션 */}
          <div className="relative flex gap-4 sm:gap-8 whitespace-nowrap">
            {TABS.map((t) => (
              <button
                key={t}
                className={clsx(
                  "relative pb-1  text-md font-semibold transition-colors duration-200",
                  tab === t ? "text-red-600" : "text-black hover:text-red-500",
                )}
                onClick={() => setTab(t)}
              >
                {t}
                {tab === t && (
                  <div className="absolute left-1/2 -bottom-[2px] -translate-x-1/2 w-[20px] h-[4px] rounded bg-[#ED3A3A] transition-all duration-200" />
                )}
              </button>
            ))}
          </div>

          {/* 검색창 임시 disable 
          <div className="flex items-center space-x-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search"
                className="w-[300px] h-[40px] pl-10 pr-[10px] py-[10px] rounded-[15px] bg-gray-100 text-sm outline-none"
                value={currentSearch}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <svg width="16" height="16" fill="none" viewBox="0 0 16 16">
                  <path d="M11.5 11.5L15 15M7 12A5 5 0 1 1 7 2a5 5 0 0 1 0 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </span>
            </div>
          </div>
          */}
        </div>

        <div>
          {tab === "내가 쓴 글" && (
            <ProfileMyArticleList filters={filters} search={currentSearch} />
          )}
          {tab === "최근 본 글" && (
            <ProfileRecentArticleList
              filters={filters}
              search={currentSearch}
            />
          )}
          {tab === "담아둔 글" && (
            <ProfileBookmarkedArticlesList
              filters={filters}
              search={currentSearch}
            />
          )}
          {tab === "알림" && <ProfileNotificationList search={currentSearch} />}
        </div>
      </div>
    </div>
  );
};

export default MyInfo;
