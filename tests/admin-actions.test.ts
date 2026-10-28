import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  updateFeedbackStatus: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/admin/require-admin", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/admin/data", () => ({ updateFeedbackStatus: mocks.updateFeedbackStatus }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const ID = "3f8f5a1e-6d2b-4c1a-9e7a-0d5b8c2a4f10";

describe("setFeedbackStatus", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockReset().mockResolvedValue("admin-1");
    mocks.updateFeedbackStatus.mockReset().mockResolvedValue(true);
    mocks.revalidatePath.mockClear();
  });

  it("changes the status and refreshes the list for an admin", async () => {
    const { setFeedbackStatus } = await import("@/app/admin/feedback/actions");
    await expect(setFeedbackStatus({ id: ID, status: "done" })).resolves.toEqual({ ok: true });
    expect(mocks.updateFeedbackStatus).toHaveBeenCalledWith(ID, "done");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/feedback");
  });

  it("stops before touching anything when the caller is not an admin", async () => {
    const { setFeedbackStatus } = await import("@/app/admin/feedback/actions");
    mocks.requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    await expect(setFeedbackStatus({ id: ID, status: "done" })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.updateFeedbackStatus).not.toHaveBeenCalled();
  });

  it("refuses an id that is not a uuid and a status that does not exist", async () => {
    const { setFeedbackStatus } = await import("@/app/admin/feedback/actions");
    await expect(setFeedbackStatus({ id: "1 or 1=1", status: "done" })).resolves.toEqual({ ok: false });
    await expect(setFeedbackStatus({ id: ID, status: "deleted" })).resolves.toEqual({ ok: false });
    await expect(setFeedbackStatus(null)).resolves.toEqual({ ok: false });
    expect(mocks.updateFeedbackStatus).not.toHaveBeenCalled();
  });

  it("does not refresh the list when saving failed", async () => {
    const { setFeedbackStatus } = await import("@/app/admin/feedback/actions");
    mocks.updateFeedbackStatus.mockResolvedValue(false);
    await expect(setFeedbackStatus({ id: ID, status: "seen" })).resolves.toEqual({ ok: false });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
