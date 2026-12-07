import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { daysUntilEndDate, matchesExpiringSoon } from "../src/lib/agreementExpiry.js";

describe("agreementExpiry", () => {
  it("counts days until end date", () => {
    const asOf = new Date("2026-11-30T12:00:00Z");
    assert.equal(daysUntilEndDate("2026-12-22", asOf), 22);
  });

  it("matches expiring soon for renewal attention and status flag", () => {
    assert.equal(
      matchesExpiringSoon({ status: "expiring_soon", endDate: "2028-01-01" }),
      true,
    );
    assert.equal(
      matchesExpiringSoon({ status: "active", endDate: "2027-06-01", renewalAttention: true }),
      true,
    );
    assert.equal(
      matchesExpiringSoon({ status: "draft", endDate: "2026-12-15", renewalAttention: true }),
      false,
    );
  });
});