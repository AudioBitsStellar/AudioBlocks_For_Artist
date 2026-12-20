import { useEffect, useRef } from "react";
import { USER_ENDPOINTS } from "@/api/api-endpoint";
import { useGet, usePut } from "@/api/queryClient";
import { DASHBOARD_CACHE, DASHBOARD_QUERY_KEYS } from "@/api/cachePolicy";
import { useHandleError, useHandleSuccess } from "@/hooks/useToastHandler";
import { TOAST_IDS } from "@/lib/toastIds";
import { extractApiError, ApiError } from "@/api/axios";
import { updateProfilePayload, AuthUser } from "@/types";
import type { ProfileResponse } from "@/types/api";

/**
 * Normalizes an unknown error into the `ApiError` shape we standardize on.
 *
 * Why this exists: the axios response interceptor (see `@/api/axios`) already
 * runs `extractApiError` once and rejects with a plain `{status, message, code}`
 * object. That object is **not** an `Error` instance, so passing it back
 * through `extractApiError` a second time falls through to the
 * `return { status: 0, message: "Unknown error" }` fallback and silently
 * strips the HTTP status (which `useHandleError` needs in order to map
 * 400/401/403/404/422/500 to user-friendly copy).
 *
 * This wrapper is idempotent: if the value already has the `{status: number,
 * message: string}` shape produced by the interceptor, it is passed through
 * unchanged; otherwise it is funneled through `extractApiError` as usual.
 *
 * TODO(issue #104 follow-up): the same double-normalization bug affects
 * every service that consumes the axios response interceptor. Move this
 * helper (or its equivalent idempotency guard) into `app/src/api/axios.ts`
 * so all services benefit from a single source of truth.
 */
export interface MappedArtistProfile {
  id: string;
  username: string;
  name: string;
  email: string;
  bio: string;
  profileImage: string;
  website: string;
  twitter: string;
  stellarPublicKey: string;
  stellarArtistId: string;
  stellarArtistTokenId: string;
  isVerified: boolean;
  verificationStatus: "unverified" | "pending" | "verified";
  createdAt: string;
}

/**
 * Maps the backend user profile response (from GET /api/users/profile or GET /api/account/profile)
 * to the dashboard's profile type, including Stellar fields and verification status.
 */
export function mapBackendUserProfile(response: unknown): MappedArtistProfile {
  const raw =
    response && typeof response === "object" && "data" in response
      ? (response as { data: any }).data
      : response && typeof response === "object" && "user" in response
        ? (response as { user: any }).user
        : (response as any) || {};

  const isVerified = Boolean(raw.isVerified ?? raw.emailVerified ?? false);

  return {
    id: raw.id || "",
    username: raw.username || "",
    name: raw.name || "",
    email: raw.email || "",
    bio: raw.bio || "",
    profileImage: raw.profileImage || raw.profileImageUrl || raw.avatarIpfsHash || "",
    website: raw.website || "",
    twitter: raw.twitter || raw.twitterUsername || "",
    stellarPublicKey: raw.stellarPublicKey || raw.walletAddress || "",
    stellarArtistId: raw.stellarArtistId || "",
    stellarArtistTokenId: raw.stellarArtistTokenId || "",
    isVerified,
    verificationStatus: raw.verificationStatus || (isVerified ? "verified" : "unverified"),
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

function normalizeError(error: unknown): ApiError {
  if (
    error !== null &&
    typeof error === "object" &&
    // Only treat plain object literals as already-normalized Axios-interceptor
    // rejections. This narrows the over-broad `in` checks so things like
    // arrays, `Error` subclasses, or class instances are still routed through
    // `extractApiError` (which knows how to unwrap them properly).
    Object.getPrototypeOf(error) === Object.prototype &&
    "status" in error &&
    typeof (error as Record<string, unknown>).status === "number" &&
    "message" in error &&
    typeof (error as Record<string, unknown>).message === "string"
  ) {
    return error as ApiError;
  }
  return extractApiError(error);
}

const useArtistServices = () => {
  const handleSuccess = useHandleSuccess();
  const handleError = useHandleError();

  /**
   * Fetches the signed-in artist's profile. A server-prefetched profile is kept
   * fresh briefly to avoid an immediate duplicate request; without one, the
   * profile is refetched on every mount.
   *
   * Errors from the GET are normalized to the `ApiError` shape produced by
   * `normalizeError` (issue #104) and surfaced through `useHandleError`,
   * which maps HTTP status codes to user-friendly messages. To avoid spamming
   * toasts on every background refetch (e.g. on window focus), the error
   * toast fires at most once per failed response value.
   *
   * @param enabled - Whether the query should run.
   * @param initialData - Optional profile response fetched by the Server Component.
   * @returns A React Query result: `{ data: { user: AuthUser } | undefined, isLoading, isError, error, refetch, ... }`.
   * @throws Never throws directly — failures surface via the returned `error`/`isError` fields and a single toast per failure.
   */
  const useGetArtistProfile = (enabled: boolean, initialData?: ProfileResponse) => {
    const query = useGet<ProfileResponse>(
      DASHBOARD_QUERY_KEYS.profile,
      `${USER_ENDPOINTS.PROFILE}`,
      {
        enabled,
        staleTime: initialData ? 30_000 : DASHBOARD_CACHE.profile,
        initialData,
      }
    );

    // Track the last error fingerprint we already toasted so React Query
    // background refetches (window focus / mount) for the same failure
    // don't re-fire the same toast. A genuine new failure has a different
    // `.status`/`.message` and passes this guard.
    const lastErrorRef = useRef<string | null>(null);

    useEffect(() => {
      // Only clear the dedup fingerprint when the error genuinely
      // resolves (a successful recovery or a fresh refetch resets the
      // error back to a successful or pending state). We deliberately
      // do NOT clear on `!query.isError` alone while `query.error` is
      // still set: that would cause the same toast to re-fire on every
      // query transition.
      if (!query.error) {
        lastErrorRef.current = null;
      }
      if (!query.isError) return;

      let apiError: ApiError;
      try {
        apiError = normalizeError(query.error);
      } catch {
        // Last-resort fallback so a broken normalizer never produces
        // an unhandled error in artist-related flows.
        apiError = {
          status: 0,
          message: "An unexpected error occurred while loading your profile.",
        };
      }

      const fingerprint = `${apiError.status}:${apiError.message}`;
      if (lastErrorRef.current === fingerprint) return;
      lastErrorRef.current = fingerprint;

      handleError(apiError);
    }, [query.isError, query.error, handleError]);

    return query;
  };

  /**
   * Updates the signed-in artist's profile. Shows a success/error toast
   * automatically. Failure errors are normalized through `normalizeError`
   * so the status-aware switch inside `useHandleError` works (issue #104).
   *
   * Note: unlike `useGetArtistProfile`, this mutation intentionally does NOT
   * dedupe the error toast. Each `.mutate()`/`mutateAsync()` call is a
   * deliberate, user-initiated retry, so a fresh toast on each failure gives
   * the user immediate feedback for their most recent attempt.
   *
   * @returns A React Query mutation: call `.mutate(payload)` or `.mutateAsync(payload)` with an `updateProfilePayload`.
   * @throws Never throws directly — failures surface via the `onError` toast and the mutation's `error`/`isError` fields.
   */
  const useUpdateArtistProfile = () => {
    return usePut<updateProfilePayload>(USER_ENDPOINTS.UPDATE_PROFILE, {
      onSuccess(response: { message?: string }) {
        handleSuccess(response?.message || "Profile updated successfully!", {
          id: TOAST_IDS.profileSave,
        });
      },
      onError(error: unknown) {
        let apiError: ApiError;
        try {
          apiError = normalizeError(error);
        } catch {
          apiError = {
            status: 0,
            message: "An unexpected error occurred while updating your profile.",
          };
        }
        handleError(apiError, undefined, { id: TOAST_IDS.profileSave });
      },
    });
  };

  return {
    useGetArtistProfile,
    useUpdateArtistProfile,
  };
};

export default useArtistServices;
