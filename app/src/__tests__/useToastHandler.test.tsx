import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToast } from "@/hooks/useToastHandler";
const m=vi.hoisted(()=>({info:vi.fn(),success:vi.fn(),error:vi.fn(),loading:vi.fn(),dismiss:vi.fn()}));
vi.mock("sonner",()=>({toast:Object.assign(m.info,{success:m.success,error:m.error,loading:m.loading,dismiss:m.dismiss})}));
beforeEach(()=>vi.clearAllMocks());
describe("useToast",()=>{
 it("shows custom and default success",()=>{const {result}=renderHook(()=>useToast()); result.current.success("Saved"); result.current.success(); expect(m.success).toHaveBeenNthCalledWith(1,"Saved",{duration:4000}); expect(m.success).toHaveBeenNthCalledWith(2,"Operation completed successfully",{duration:4000});});
 it.each([[400,"Invalid request. Please check your input."],[401,"Authentication required. Please log in."],[403,"Access denied. You don't have permission."],[404,"Resource not found."],[422,"Validation failed. Please check your input."],[500,"Server error. Please try again later."]] as const)("maps status %s",(status,message)=>{const {result}=renderHook(()=>useToast()); result.current.error({status,message:"raw"}); expect(m.error).toHaveBeenCalledWith(message,{duration:5000});});
 it("preserves custom messages and request references",()=>{const {result}=renderHook(()=>useToast()); result.current.error({status:500,message:"raw",requestId:"abc"},"Custom"); expect(m.error).toHaveBeenCalledWith("Custom (reference: abc)",{duration:5000}); result.current.error("offline"); expect(m.error).toHaveBeenCalledWith("offline",{duration:5000});});
 it("supports info, loading and dismissal",()=>{m.loading.mockReturnValue("id"); const {result}=renderHook(()=>useToast()); result.current.info("Info"); expect(m.info).toHaveBeenCalledWith("Info",{duration:4000}); expect(result.current.loading("Wait")).toBe("id"); result.current.dismiss("id"); expect(m.dismiss).toHaveBeenCalledWith("id");});
});
