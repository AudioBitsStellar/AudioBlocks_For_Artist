import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";
const m = vi.hoisted(() => ({ expiry: vi.fn(), end: vi.fn(), active: vi.fn(), subscribe: vi.fn(), unsubscribe: vi.fn() }));
vi.mock("@/api/session", () => ({ endSession: m.end }));
vi.mock("@/utils/jwt", () => ({ getSessionExpiryMs: m.expiry }));
vi.mock("@/hooks/useLeaveGuard", () => ({ isLeaveGuardActive: m.active, subscribeLeaveGuard: m.subscribe }));
beforeEach(() => { vi.resetAllMocks(); vi.useFakeTimers(); m.expiry.mockReturnValue(Date.now()+60000); m.active.mockReturnValue(false); m.subscribe.mockReturnValue(m.unsubscribe); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
describe("useSessionTimeout", () => {
 it("warns and counts down", () => { const {result}=renderHook(()=>useSessionTimeout()); expect(result.current.showWarning).toBe(true); expect(result.current.secondsRemaining).toBe(60); act(()=>vi.advanceTimersByTime(1000)); expect(result.current.secondsRemaining).toBe(59); });
 it("handles unknown expiry",()=>{m.expiry.mockReturnValue(null); const {result}=renderHook(()=>useSessionTimeout()); expect(result.current.secondsRemaining).toBeNull(); expect(result.current.showWarning).toBe(false);});
 it("logs out only once on expiry",()=>{m.expiry.mockReturnValue(Date.now()); const onLogout=vi.fn(); renderHook(()=>useSessionTimeout({onLogout})); act(()=>vi.advanceTimersByTime(3000)); expect(onLogout).toHaveBeenCalledTimes(1); expect(m.end).toHaveBeenCalledTimes(1);});
 it("refreshes successfully",async()=>{const onRefresh=vi.fn(async()=>{m.expiry.mockReturnValue(Date.now()+600000); return true;}); const {result}=renderHook(()=>useSessionTimeout({onRefresh})); await act(async()=>{await result.current.extendSession();}); expect(result.current.showWarning).toBe(false); expect(m.end).not.toHaveBeenCalled();});
 it("ends session on failed refresh",async()=>{const onLogout=vi.fn(); const {result}=renderHook(()=>useSessionTimeout({onLogout,onRefresh:async()=>false})); await act(async()=>{await result.current.extendSession();}); expect(onLogout).toHaveBeenCalledOnce(); expect(result.current.isRefreshing).toBe(false);});
 it("defers interruption during uploads and cleans up",()=>{m.active.mockReturnValue(true); const onRefresh=vi.fn().mockResolvedValue(true); const {result,unmount}=renderHook(()=>useSessionTimeout({onRefresh})); act(()=>vi.advanceTimersByTime(2000)); expect(result.current.showWarning).toBe(false); expect(onRefresh).toHaveBeenCalledOnce(); unmount(); expect(m.unsubscribe).toHaveBeenCalledOnce(); m.expiry.mockClear(); act(()=>vi.advanceTimersByTime(3000)); expect(m.expiry).not.toHaveBeenCalled();});
});
