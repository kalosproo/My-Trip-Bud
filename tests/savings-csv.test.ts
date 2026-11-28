import { expect, it } from "vitest";
import { savingsCsv } from "../src/lib/savings-csv";

it("preserves CSV delimiters while escaping spreadsheet formulas in user text", () => {
  const csv = savingsCsv([{
    id: "entry", uid: "alice", displayName: '=HYPERLINK("x")', amount: 250,
    note: "Train, hotel\nDeposit", createdAt: { toDate: () => new Date("2027-01-01T14:00:00Z") },
  }]);

  expect(csv).toContain('"2027-01-01T14:00:00.000Z","\'=HYPERLINK(""x"")",250,"Train, hotel\nDeposit"');
});
