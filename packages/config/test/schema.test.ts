import { describe, expect, it } from "vitest";
import { describeIssues, isHttpUrl, storedConfigSchema } from "../src/schema.js";

describe("isHttpUrl", () => {
  it("accepts http and https URLs", () => {
    expect(isHttpUrl("http://127.0.0.1:11434/v1")).toBe(true);
    expect(isHttpUrl("https://api.openai.com/v1")).toBe(true);
    expect(isHttpUrl("HTTPS://example.com")).toBe(true);
  });

  it("rejects other schemes", () => {
    expect(isHttpUrl("ftp://example.com/file")).toBe(false);
    expect(isHttpUrl("file:///etc/passwd")).toBe(false);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
  });

  it("rejects values that are not URLs", () => {
    expect(isHttpUrl("")).toBe(false);
    expect(isHttpUrl("example.com")).toBe(false);
    expect(isHttpUrl("localhost:11434")).toBe(false);
    expect(isHttpUrl("not a url")).toBe(false);
  });
});

describe("storedConfigSchema base URLs", () => {
  it("accepts an http base URL for the model and trims it", () => {
    const parsed = storedConfigSchema.parse({ model: { preset: "custom", model: "m", baseUrl: "  http://box:8080/v1  " } });
    expect(parsed.model?.baseUrl).toBe("http://box:8080/v1");
  });

  it("rejects a non-http model base URL and names the field", () => {
    const result = storedConfigSchema.safeParse({ model: { preset: "custom", model: "m", baseUrl: "ftp://box/v1" } });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(describeIssues(result.error)).toBe('"model.baseUrl": must be an http:// or https:// URL');
    }
  });

  it("rejects a non-http base URL for an openai-compatible transcription server", () => {
    const result = storedConfigSchema.safeParse({
      transcription: { kind: "openai-compatible", baseUrl: "localhost:8000", model: "large-v3" },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(describeIssues(result.error)).toBe('"transcription.baseUrl": must be an http:// or https:// URL');
    }
  });

  it("never puts the rejected value in the message", () => {
    const result = storedConfigSchema.safeParse({ model: { preset: "custom", model: "m", baseUrl: "ftp://secret-host/v1" } });
    expect(result.success).toBe(false);
    if (!result.success) expect(describeIssues(result.error)).not.toContain("secret-host");
  });
});
