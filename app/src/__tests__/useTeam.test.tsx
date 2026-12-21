import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTeam } from "@/hooks/useTeam";
import { MAX_TEAM_SEATS, OWNER_MEMBER_ID, clearTeamRoster, inviteTeamMember } from "@/services/teamService";
const role=vi.hoisted(()=>vi.fn());
vi.mock("@/hooks/useRole",()=>({useRole:()=>({role:role()})}));
vi.mock("@/utils/jwt",()=>({getDisplayNameFromToken:(fallback:string)=>fallback,getEmailFromToken:()=>null}));
beforeEach(()=>{localStorage.clear(); clearTeamRoster(); role.mockReturnValue("owner");});
afterEach(()=>{cleanup(); clearTeamRoster();});
describe("useTeam",()=>{
 it("includes the owner and empty roster",()=>{const {result}=renderHook(()=>useTeam()); expect(result.current.owner).toEqual({id:OWNER_MEMBER_ID,name:"You",email:"",role:"owner"}); expect(result.current.staff).toEqual([]); expect(result.current.seatsUsed).toBe(1); expect(result.current.seatsRemaining).toBe(MAX_TEAM_SEATS-1); expect(result.current.canManage).toBe(true);});
 it("updates live roster and seat counts",()=>{const {result}=renderHook(()=>useTeam()); act(()=>{const invited=inviteTeamMember({name:"Staff",email:"staff@example.com",role:"viewer"},result.current.owner); expect(invited.ok).toBe(true);}); expect(result.current.staff).toHaveLength(1); expect(result.current.staff[0].email).toBe("staff@example.com"); expect(result.current.seatsUsed).toBe(2); expect(result.current.seatsRemaining).toBe(MAX_TEAM_SEATS-2);});
 it.each(["viewer","manager"])("restricts %s",value=>{role.mockReturnValue(value); const {result}=renderHook(()=>useTeam()); expect(result.current.canManage).toBe(false); expect(result.current.restrictionReason).not.toBe("");});
});
