import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { describe, it } from "https://deno.land/std@0.224.0/testing/bdd.ts";
import { swamp, textResult } from "../src/main.ts";

describe("textResult", () => {
  it("wraps string data", () => {
    const result = textResult("hello");
    assertEquals(result, { content: [{ type: "text", text: "hello" }] });
  });

  it("wraps object data as JSON", () => {
    const result = textResult({ key: "value" });
    assertEquals(result, { content: [{ type: "text", text: '{\n  "key": "value"\n}' }] });
  });

  it("wraps null", () => {
    const result = textResult(null);
    assertEquals(result, { content: [{ type: "text", text: "null" }] });
  });
});

describe("swamp helper", () => {
  it("runs swamp version successfully", async () => {
    const result = await swamp(["version"]);
    assertEquals(typeof result, "object");
  });

  it("throws on invalid command", async () => {
    await assertRejects(
      () => swamp(["nonexistent-command-that-does-not-exist"]),
      Error,
    );
  });
});

describe("swamp model tools (integration)", () => {
  it("model_search returns results from aws-exploration repo", async () => {
    const originalDir = Deno.env.get("SWAMP_REPO_DIR");
    Deno.env.set("SWAMP_REPO_DIR", "/home/sme/src/webframp/aws-exploration");
    try {
      const result = await swamp(["model", "search"]) as Record<string, unknown>;
      assertEquals("results" in result, true);
    } finally {
      if (originalDir) Deno.env.set("SWAMP_REPO_DIR", originalDir);
      else Deno.env.delete("SWAMP_REPO_DIR");
    }
  });

  it("model_type_search finds aws types", async () => {
    const originalDir = Deno.env.get("SWAMP_REPO_DIR");
    Deno.env.set("SWAMP_REPO_DIR", "/home/sme/src/webframp/aws-exploration");
    try {
      const result = await swamp(["model", "type", "search", "aws"]) as Record<string, unknown>;
      assertEquals("results" in result || Array.isArray(result), true);
    } finally {
      if (originalDir) Deno.env.set("SWAMP_REPO_DIR", originalDir);
      else Deno.env.delete("SWAMP_REPO_DIR");
    }
  });
});
