import { addNote, removeNote } from "@/lib/notes";
import { readLocal, writeLocal } from "@/lib/store";

describe("notes", () => {
  it("adds trimmed notes to the top and skips empty ones", () => {
    const one = addNote([], "  tej  ", "a", 1);
    expect(one).toEqual([{ id: "a", text: "tej", at: 1 }]);
    expect(addNote(one, "   ", "b")).toBe(one);
    expect(addNote(one, "kenyér", "b", 2)[0]?.id).toBe("b");
  });
  it("removes by id", () => {
    expect(removeNote(addNote([], "x", "a"), "a")).toEqual([]);
  });
});

describe("local store", () => {
  it("round-trips and ignores other versions", () => {
    writeLocal("t", { n: 1 }, 2);
    expect(readLocal("t", { n: 0 }, 2)).toEqual({ n: 1 });
    expect(readLocal("t", { n: 0 }, 3)).toEqual({ n: 0 });
  });
});
