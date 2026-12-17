import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RoyaltyTemplateService,
  type RoyaltyTemplateInput,
} from "@/services/royaltyTemplateService";

const fetchMock = vi.fn();

function mockResponse(ok: boolean, body: unknown = {}) {
  return { ok, json: vi.fn().mockResolvedValue(body) };
}

const input: RoyaltyTemplateInput = {
  name: "Band split",
  recipients: [
    { address: "GAAA", role: "artist", percentage: 70 },
    { address: "GBBB", role: "producer", percentage: 30 },
  ],
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RoyaltyTemplateService.getTemplates", () => {
  it("returns templates on success", async () => {
    const data = [{ id: "1", ...input }];
    fetchMock.mockResolvedValue(mockResponse(true, data));

    await expect(RoyaltyTemplateService.getTemplates()).resolves.toEqual(data);
    expect(fetchMock).toHaveBeenCalledWith("/api/backend/royalty-templates");
  });

  it("returns an empty list when there are no templates", async () => {
    fetchMock.mockResolvedValue(mockResponse(true, []));

    await expect(RoyaltyTemplateService.getTemplates()).resolves.toEqual([]);
  });

  it("throws when the response is not ok", async () => {
    fetchMock.mockResolvedValue(mockResponse(false));

    await expect(RoyaltyTemplateService.getTemplates()).rejects.toThrow(
      "Failed to fetch royalty templates"
    );
  });

  it("propagates network failures", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    await expect(RoyaltyTemplateService.getTemplates()).rejects.toThrow("network down");
  });
});

describe("RoyaltyTemplateService.createTemplate", () => {
  it("POSTs the input as JSON and returns the created template", async () => {
    const created = { id: "9", ...input };
    fetchMock.mockResolvedValue(mockResponse(true, created));

    await expect(RoyaltyTemplateService.createTemplate(input)).resolves.toEqual(created);
    expect(fetchMock).toHaveBeenCalledWith("/api/backend/royalty-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  });

  it("throws the server message on failure", async () => {
    fetchMock.mockResolvedValue(mockResponse(false, { message: "Percentages must total 100" }));

    await expect(RoyaltyTemplateService.createTemplate(input)).rejects.toThrow(
      "Percentages must total 100"
    );
  });

  it("falls back to a default message when the server gives none", async () => {
    fetchMock.mockResolvedValue(mockResponse(false, {}));

    await expect(RoyaltyTemplateService.createTemplate(input)).rejects.toThrow(
      "Failed to create royalty template"
    );
  });

  it("rejects when the error body is not valid JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: vi.fn().mockRejectedValue(new SyntaxError("Unexpected token")),
    });

    await expect(RoyaltyTemplateService.createTemplate(input)).rejects.toThrow("Unexpected token");
  });

  it("sends a template with no recipients as-is", async () => {
    const empty = { name: "Empty", recipients: [] };
    fetchMock.mockResolvedValue(mockResponse(true, { id: "1", ...empty }));

    await RoyaltyTemplateService.createTemplate(empty);

    const [, options] = fetchMock.mock.calls[0];
    expect(JSON.parse(options.body)).toEqual(empty);
  });
});

describe("RoyaltyTemplateService.updateTemplate", () => {
  it("PUTs the input to the template URL", async () => {
    const updated = { id: "42", ...input };
    fetchMock.mockResolvedValue(mockResponse(true, updated));

    await expect(RoyaltyTemplateService.updateTemplate("42", input)).resolves.toEqual(updated);
    expect(fetchMock).toHaveBeenCalledWith("/api/backend/royalty-templates/42", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  });

  it("throws the server message on failure", async () => {
    fetchMock.mockResolvedValue(mockResponse(false, { message: "Not found" }));

    await expect(RoyaltyTemplateService.updateTemplate("42", input)).rejects.toThrow("Not found");
  });

  it("falls back to a default message when the server gives none", async () => {
    fetchMock.mockResolvedValue(mockResponse(false, {}));

    await expect(RoyaltyTemplateService.updateTemplate("42", input)).rejects.toThrow(
      "Failed to update royalty template"
    );
  });
});

describe("RoyaltyTemplateService.deleteTemplate", () => {
  it("sends DELETE and resolves with no value", async () => {
    fetchMock.mockResolvedValue(mockResponse(true));

    await expect(RoyaltyTemplateService.deleteTemplate("42")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("/api/backend/royalty-templates/42", {
      method: "DELETE",
    });
  });

  it("throws when the response is not ok", async () => {
    fetchMock.mockResolvedValue(mockResponse(false));

    await expect(RoyaltyTemplateService.deleteTemplate("42")).rejects.toThrow(
      "Failed to delete royalty template"
    );
  });
});

describe("RoyaltyTemplateService.applyTemplateToTrack", () => {
  it("POSTs to the apply URL and returns the result", async () => {
    const result = { trackId: "t1", templateId: "42" };
    fetchMock.mockResolvedValue(mockResponse(true, result));

    await expect(RoyaltyTemplateService.applyTemplateToTrack("42", "t1")).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith("/api/backend/royalty-templates/42/apply/t1", {
      method: "POST",
    });
  });

  it("throws the server message on failure", async () => {
    fetchMock.mockResolvedValue(mockResponse(false, { message: "Track already has a template" }));

    await expect(RoyaltyTemplateService.applyTemplateToTrack("42", "t1")).rejects.toThrow(
      "Track already has a template"
    );
  });

  it("falls back to a default message when the server gives none", async () => {
    fetchMock.mockResolvedValue(mockResponse(false, {}));

    await expect(RoyaltyTemplateService.applyTemplateToTrack("42", "t1")).rejects.toThrow(
      "Failed to apply royalty template to track"
    );
  });
});
