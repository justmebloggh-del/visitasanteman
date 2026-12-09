import { describe, expect, it } from "vitest";
import { resourceMap } from "@/config/admin-resources";
import { parseResourceForm } from "@/lib/admin/parse";

const form = (extra: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ name: "Test festival", kind: "festival", attendance: "public", status: "published", verification_status: "awaiting_verification", ...extra })) fd.set(k, v);
  return fd;
};
const parse = (extra: Record<string, string>) => parseResourceForm(resourceMap.ceremonies, form(extra), { isAdmin: true, canApprove: true });

describe("ceremonies celebrated by all districts", () => {
  it("saves 'all' as all_districts with no single district, and allows publishing", () => {
    const r = parse({ administrative_area_id: "all" });
    expect(r.values.all_districts).toBe(true);
    expect(r.values.administrative_area_id).toBeNull();
    expect(r.errors.administrative_area_id).toBeUndefined();
  });
  it("clears the flag when one district or none is chosen", () => {
    const id = "11111111-1111-1111-1111-111111111111";
    expect(parse({ administrative_area_id: id }).values).toMatchObject({ all_districts: false, administrative_area_id: id });
    const none = parse({ administrative_area_id: "" });
    expect(none.values.all_districts).toBe(false);
    expect(none.errors.administrative_area_id).toBeTruthy();
  });
  it("does not offer 'all' on other content", () => {
    expect(resourceMap.attractions.fields.some((f) => f.allOption)).toBe(false);
  });
});
