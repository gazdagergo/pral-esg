import { readLocal, writeLocal } from "@/lib/store";

describe("local store", () => {
  it("round-trips and ignores other versions", () => {
    writeLocal("t", { n: 1 }, 2);
    expect(readLocal("t", { n: 0 }, 2)).toEqual({ n: 1 });
    expect(readLocal("t", { n: 0 }, 3)).toEqual({ n: 0 });
  });
});
