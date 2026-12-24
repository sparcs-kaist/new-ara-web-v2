import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient();

// 게시글 작성/수정/삭제 후 목록·상세 캐시를 무효화한다.
// 목록 쿼리에 staleTime이 있어서, 이걸 부르지 않으면 방금 쓴 글이 목록에 바로 안 보인다.
//
// refetchActive: false 이면 지금 화면에 떠 있는 쿼리도 다시 요청하지 않고 stale 표시만 한다.
// 글 삭제처럼 "현재 화면의 데이터가 서버에서 사라진" 경우에 쓴다. (바로 refetch하면 404 → 에러 페이지)
// stale 표시된 쿼리는 다음에 그 화면이 마운트될 때 다시 받아온다.
export const invalidateArticleQueries = ({ refetchActive = true } = {}) => {
  const refetchType = refetchActive ? "active" : "none";
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["articles"], refetchType }),
    queryClient.invalidateQueries({ queryKey: ["article"], refetchType }),
    queryClient.invalidateQueries({ queryKey: ["posterArticles"], refetchType }),
    queryClient.invalidateQueries({ queryKey: ["home"], refetchType }),
    queryClient.invalidateQueries({ queryKey: ["majorArticles"], refetchType }),
    // ["courses"](과목 목록)와 겹치지 않도록 과목 게시글 목록(["courses", courseId, ...])만 대상으로 한다.
    queryClient.invalidateQueries({
      predicate: (q) => q.queryKey[0] === "courses" && q.queryKey.length > 1,
      refetchType,
    }),
  ]);
};
