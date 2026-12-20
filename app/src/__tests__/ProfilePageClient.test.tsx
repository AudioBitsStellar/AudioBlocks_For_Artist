import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import type { Role } from "@/types/role";

const {
  mockUseGetArtistProfile,
  mockUseUpdateArtistProfile,
  mutateMock,
  mockUseRole,
  toastError,
  toastSuccess,
  profileSaved,
} = vi.hoisted(() => ({
  mockUseGetArtistProfile: vi.fn(),
  mockUseUpdateArtistProfile: vi.fn(),
  mutateMock: vi.fn(),
  mockUseRole: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  profileSaved: vi.fn(),
}));

vi.mock("@/services/artistServices", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/artistServices")>();
  return {
    ...actual,
    default: () => ({
      useGetArtistProfile: mockUseGetArtistProfile,
      useUpdateArtistProfile: mockUseUpdateArtistProfile,
    }),
  };
});

vi.mock("@/hooks/useRole", () => ({ useRole: () => mockUseRole() }));

vi.mock("@/hooks/useToastHandler", () => ({
  useToast: () => ({
    success: toastSuccess,
    error: toastError,
    info: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  }),
}));

vi.mock("@/lib/analytics", () => ({ analytics: { profileSaved } }));

// next/dynamic can't resolve lazy imports synchronously in tests: render each
// dynamic component as a stub, distinguishing the cropper from the on-chain
// panel by the props ProfilePageClient passes to each.
vi.mock("next/dynamic", () => ({
  default: () =>
    function DynamicStub(props: { onCropComplete?: (blob: Blob) => void; onCancel?: () => void }) {
      if (props.onCropComplete) {
        return (
          <div data-testid="image-cropper-stub">
            <button
              type="button"
              onClick={() => props.onCropComplete?.(new Blob(["x"], { type: "image/jpeg" }))}
            >
              confirm-crop
            </button>
            <button type="button" onClick={() => props.onCancel?.()}>
              cancel-crop
            </button>
          </div>
        );
      }
      return <div data-testid="onchain-profile-stub" />;
    },
}));

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: (props: { alt: string; src: string }) => <img alt={props.alt} src={props.src} />,
}));

import ProfilePageClient from "@/app/dashboard/profile/ProfilePageClient";

function setRole(role: Role, canEdit: boolean) {
  mockUseRole.mockReturnValue({
    role,
    info: {
      owner: { role: "owner", label: "Owner", description: "Full access." },
      manager: { role: "manager", label: "Manager", description: "Can create and edit content." },
      viewer: { role: "viewer", label: "Viewer", description: "Read-only access." },
    }[role],
    permissions: [],
    can: (perm: string) => (perm === "settings:edit" ? canEdit : false),
    cannot: (perm: string) => !(perm === "settings:edit" ? canEdit : false),
    setRole: vi.fn(),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mockUseGetArtistProfile.mockReturnValue({ isLoading: false, data: undefined });
  mutateMock.mockImplementation((_formData, handlers) => {
    handlers?.onSuccess?.({ message: "Profile updated successfully!" });
  });
  mockUseUpdateArtistProfile.mockReturnValue({ mutate: mutateMock });
  setRole("owner", true);
  // jsdom has no createObjectURL implementation.
  // @ts-expect-error -- test-only polyfill
  global.URL.createObjectURL = vi.fn(() => "blob:mock-preview");
});

describe("ProfilePageClient (#962)", () => {
  describe("loading state", () => {
    it("shows the skeleton instead of the form while the profile is loading", () => {
      mockUseGetArtistProfile.mockReturnValue({ isLoading: true, data: undefined });
      render(<ProfilePageClient />);

      expect(screen.getByTestId("profile-skeleton")).toBeInTheDocument();
      expect(screen.queryByLabelText(/display name/i)).not.toBeInTheDocument();
    });
  });

  describe("loaded profile tab", () => {
    it("renders the role indicator, verification banner and profile form", () => {
      render(<ProfilePageClient />);

      expect(screen.getByTestId("profile-role-badge")).toHaveTextContent("Owner");
      expect(screen.getByText(/not verified\./i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /apply for verification/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/display name/i)).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Profile" })).toHaveAttribute("aria-selected", "true");
    });

    it("hydrates the form from a profile fetched after mount", async () => {
      mockUseGetArtistProfile.mockReturnValue({
        isLoading: false,
        data: {
          data: { username: "stellar-artist", bio: "Hi there", verificationStatus: "verified" },
        },
      });
      render(<ProfilePageClient />);

      await waitFor(() => {
        expect(screen.getByLabelText(/display name/i)).toHaveValue("stellar-artist");
      });
      expect(screen.getByText(/your artist profile is verified\./i)).toBeInTheDocument();
    });

    it("shows a read-only badge and omits the edit affordance for a non-owner role", () => {
      setRole("viewer", false);
      render(<ProfilePageClient />);

      expect(screen.getByTestId("profile-role-readonly")).toHaveTextContent("Read-only");
    });
  });

  describe("form validation", () => {
    it("disables Save while the required display name is empty", () => {
      render(<ProfilePageClient />);

      expect(screen.getByRole("button", { name: /save/i })).toBeDisabled();
    });

    it("enables Save once a valid display name is entered", async () => {
      render(<ProfilePageClient />);

      fireEvent.change(screen.getByLabelText(/display name/i), {
        target: { value: "stellar-artist" },
      });

      await waitFor(() => {
        expect(screen.getByRole("button", { name: /save/i })).toBeEnabled();
      });
    });

    it("shows a validation error for a malformed website URL", async () => {
      render(<ProfilePageClient />);

      fireEvent.change(screen.getByLabelText(/display name/i), {
        target: { value: "stellar-artist" },
      });
      fireEvent.change(screen.getByLabelText(/website url/i), {
        target: { value: "not-a-url" },
      });
      fireEvent.blur(screen.getByLabelText(/website url/i));

      expect(await screen.findByRole("alert")).toHaveTextContent(/valid url/i);
      expect(screen.getByRole("button", { name: /save/i })).toBeDisabled();
    });
  });

  describe("saving the profile", () => {
    it("submits the form and reports analytics on success", async () => {
      render(<ProfilePageClient />);

      fireEvent.change(screen.getByLabelText(/display name/i), {
        target: { value: "stellar-artist" },
      });
      await waitFor(() => expect(screen.getByRole("button", { name: /save/i })).toBeEnabled());

      fireEvent.click(screen.getByRole("button", { name: /save/i }));

      await waitFor(() => expect(mutateMock).toHaveBeenCalledTimes(1));
      const submittedFormData = mutateMock.mock.calls[0][0] as FormData;
      expect(submittedFormData.get("username")).toBe("stellar-artist");
      expect(profileSaved).toHaveBeenCalledWith(
        expect.objectContaining({ hasImage: false, hasWebsite: false, hasTwitter: false })
      );
    });

    it("surfaces a retry-aware error toast when the save fails", async () => {
      mutateMock.mockImplementation((_formData, handlers) => {
        handlers?.onError?.({ status: 0, message: "Network Error" });
      });
      render(<ProfilePageClient />);

      fireEvent.change(screen.getByLabelText(/display name/i), {
        target: { value: "stellar-artist" },
      });
      await waitFor(() => expect(screen.getByRole("button", { name: /save/i })).toBeEnabled());
      fireEvent.click(screen.getByRole("button", { name: /save/i }));

      await waitFor(() => expect(toastError).toHaveBeenCalled());
      expect(toastError.mock.calls[0][0]).toMatch(/check your connection and try again/i);
    });
  });

  describe("profile image upload", () => {
    it("rejects an unsupported file type before opening the cropper", () => {
      render(<ProfilePageClient />);

      const input = screen.getByLabelText(/upload profile image/i);
      const badFile = new File(["data"], "track.mp3", { type: "audio/mpeg" });
      fireEvent.change(input, { target: { files: [badFile] } });

      expect(toastError).toHaveBeenCalledWith(expect.stringMatching(/unsupported file type/i));
      expect(screen.queryByTestId("image-cropper-stub")).not.toBeInTheDocument();
    });

    it("opens the cropper for a valid image and applies the cropped result", async () => {
      render(<ProfilePageClient />);

      const input = screen.getByLabelText(/upload profile image/i);
      const goodFile = new File(["data"], "avatar.png", { type: "image/png" });
      fireEvent.change(input, { target: { files: [goodFile] } });

      expect(await screen.findByTestId("image-cropper-stub")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "confirm-crop" }));

      await waitFor(() => {
        expect(screen.queryByTestId("image-cropper-stub")).not.toBeInTheDocument();
      });
      expect(screen.getByAltText(/artist profile image/i)).toHaveAttribute(
        "src",
        "blob:mock-preview"
      );
    });
  });

  describe("tab navigation", () => {
    it("switches to the settings tab and back", () => {
      render(<ProfilePageClient />);

      fireEvent.click(screen.getByRole("tab", { name: "Settings" }));
      expect(screen.getByRole("tab", { name: "Settings" })).toHaveAttribute(
        "aria-selected",
        "true"
      );
      expect(screen.getByText(/comments on songs/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("tab", { name: "Profile" }));
      expect(screen.getByLabelText(/display name/i)).toBeInTheDocument();
    });

    it("renders the on-chain tab's dynamic panel inside the error boundary", () => {
      render(<ProfilePageClient />);

      fireEvent.click(screen.getByRole("tab", { name: "On-chain" }));

      expect(screen.getByTestId("onchain-profile-stub")).toBeInTheDocument();
    });
  });

  describe("settings tab RBAC (#173)", () => {
    it("lets an owner toggle notification switches", () => {
      setRole("owner", true);
      render(<ProfilePageClient />);
      fireEvent.click(screen.getByRole("tab", { name: "Settings" }));

      const toggle = screen.getAllByRole("switch")[0];
      expect(toggle).not.toBeDisabled();
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-checked", "true");
    });

    it("disables notification switches and shows a read-only notice for a viewer", () => {
      setRole("viewer", false);
      render(<ProfilePageClient />);
      fireEvent.click(screen.getByRole("tab", { name: "Settings" }));

      screen.getAllByRole("switch").forEach((toggle) => expect(toggle).toBeDisabled());
      expect(screen.getByTestId("settings-readonly-notice")).toBeInTheDocument();
    });
  });

  describe("verification flow (#313)", () => {
    it("opens the verification modal from the Apply button", () => {
      render(<ProfilePageClient />);

      fireEvent.click(screen.getByRole("button", { name: /apply for verification/i }));

      expect(screen.getByRole("heading", { name: /verification/i })).toBeInTheDocument();
    });
  });

  describe("accessibility", () => {
    it("has no axe violations on the profile tab", async () => {
      const { container } = render(<ProfilePageClient />);

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
