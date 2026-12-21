import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTagSuggestions, SUGGESTION_DEBOUNCE_MS } from "@/hooks/useTagSuggestions";
const mutate = vi.hoisted(()=>vi.fn());
vi.mock("@/services/uploadService",()=>({default:()=>({useSuggestTags:()=>({mutateAsync:mutate})})}));
beforeEach(()=>{vi.useFakeTimers(); mutate.mockReset();});
afterEach(()=>{cleanup(); vi.useRealTimers();});
const tick=async()=>{await act(async()=>{await vi.advanceTimersByTimeAsync(SUGGESTION_DEBOUNCE_MS);});};
describe("useTagSuggestions",()=>{
 it("debounces, normalizes and caches suggestions",async()=>{mutate.mockResolvedValue({data:{tags:[" Rock ","rock",""],genres:["Pop","Pop"]}}); const {result,rerender}=renderHook(({title})=>useTagSuggestions(title,""),{initialProps:{title:" Song "}}); expect(mutate).not.toHaveBeenCalled(); await tick(); expect(result.current.tags).toEqual(["rock"]); expect(result.current.genres).toEqual(["Pop"]); rerender({title:"Other"}); await tick(); rerender({title:"Song"}); await tick(); expect(mutate).toHaveBeenCalledTimes(2);});
 it("skips short and disabled titles",async()=>{const {rerender}=renderHook(({title,enabled})=>useTagSuggestions(title,"",enabled),{initialProps:{title:"ab",enabled:true}}); await tick(); rerender({title:"Song",enabled:false}); await tick(); expect(mutate).not.toHaveBeenCalled();});
 it("handles ordinary failures",async()=>{mutate.mockRejectedValue(new Error("network")); const {result}=renderHook(()=>useTagSuggestions("Song","")); await tick(); expect(result.current).toEqual({tags:[],genres:[],isLoading:false,unavailable:false});});
 it("disables requests after quota errors",async()=>{mutate.mockRejectedValue({status:429}); const {result,rerender}=renderHook(({title})=>useTagSuggestions(title,""),{initialProps:{title:"Song"}}); await tick(); expect(result.current.unavailable).toBe(true); rerender({title:"Other"}); await tick(); expect(mutate).toHaveBeenCalledOnce();});
 it("cancels pending debounce on unmount",async()=>{const {unmount}=renderHook(()=>useTagSuggestions("Song","")); unmount(); await tick(); expect(mutate).not.toHaveBeenCalled();});
});
