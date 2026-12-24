"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";

interface PaginationProps {
    onPageChange: (page: number) => void;
    currentPage: number;
    totalPages: number;
}

// 640px(Tailwind sm) 미만에서는 페이지 번호를 5개씩, 그 이상에서는 10개씩 묶는다.
// 10개(35px)를 한 줄에 넣으면 약 490px라 폰 화면을 넘치고, 버튼을 줄이면 누르기 어려워진다.
const SMALL_SCREEN_QUERY = "(max-width: 639px)";

const subscribe = (onChange: () => void) => {
    const mql = window.matchMedia(SMALL_SCREEN_QUERY);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
};
const getIsSmallScreen = () => window.matchMedia(SMALL_SCREEN_QUERY).matches;
const getServerIsSmallScreen = () => false;

export const Pagination = ({ onPageChange, currentPage, totalPages }: PaginationProps) => {
    const isSmallScreen = useSyncExternalStore(subscribe, getIsSmallScreen, getServerIsSmallScreen);
    const groupSize = isSmallScreen ? 5 : 10;

    // 현재 페이지가 속한 묶음의 시작 직전 페이지 번호 (예: 10개 묶음에서 13페이지 → 10)
    const groupStart = Math.floor((currentPage - 1) / groupSize) * groupSize;
    const pageCount = Math.min(groupSize, totalPages - groupStart);
    const isFirstGroup = groupStart === 0;
    const isLastGroup = groupStart + groupSize >= totalPages;

    return (
        <div className="flex justify-center items-center gap-2 mt-4 select-none">
            <button
                className="px-2 py-1 rounded"
                // 이전 묶음의 마지막 페이지로 이동
                onClick={() => onPageChange(Math.max(1, groupStart))}
                disabled={isFirstGroup}
                aria-label={`이전 ${groupSize}페이지`}
            >
                <Image
                    src="/Right_Chevron.svg"
                    alt="이전"
                    width={8}
                    height={8}
                    className={`rotate-180 transition
                        ${isFirstGroup ? 'grayscale brightness-100' : 'grayscale brightness-50'}`}
                />
            </button>

            {
                Array.from({ length: pageCount }).map((_, idx) => {
                    const page = groupStart + idx + 1;
                    return (
                        <button
                            key={page}
                            className={`w-[35px] py-1 text-lg rounded ${page === currentPage ? 'text-ara_red font-bold' : 'text-gray-700 hover:bg-gray-100'}`}
                            onClick={() => onPageChange && onPageChange(page)}
                            disabled={page > totalPages}
                        >
                            {page}
                        </button>
                    );
                })
            }

            <button
                className="px-2 py-1 rounded"
                // 다음 묶음의 첫 페이지로 이동
                onClick={() => onPageChange(Math.min(totalPages, groupStart + groupSize + 1))}
                disabled={isLastGroup}
                aria-label={`다음 ${groupSize}페이지`}
            >
                <Image
                    src="/Right_Chevron.svg"
                    alt="다음"
                    width={8}
                    height={8}
                    className={`transition
                        ${isLastGroup ? 'grayscale brightness-100' : 'grayscale brightness-50'}`}
                />
            </button>
        </div >
    )
}
