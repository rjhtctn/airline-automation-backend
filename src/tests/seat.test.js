const fs = require("fs");
const path = require("path");

describe("seat model rules", () => {
  const schema = fs.readFileSync(
    path.join(__dirname, "../../prisma/schema.prisma"),
    "utf8",
  );

  test("stores physical seats without flight-specific status on Seat", () => {
    const seatModel = schema.match(/model Seat \{[\s\S]*?\n\}/)[0];
    expect(seatModel).toContain("aircraftId");
    expect(seatModel).not.toContain("AVAILABLE");
    expect(seatModel).not.toContain("LOCKED");
    expect(seatModel).not.toContain("OCCUPIED");
  });

  test("prevents duplicate seat assignment inside the same flight only", () => {
    expect(schema).toContain("@@unique([flightId, seatId])");
  });
});
