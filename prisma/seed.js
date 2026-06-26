const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const seatLetters = ["A", "B", "C", "D"];

const buildSeats = (seatCapacity) => {
  const seats = [];
  for (let index = 0; index < seatCapacity; index += 1) {
    const row = Math.floor(index / seatLetters.length) + 1;
    const letter = seatLetters[index % seatLetters.length];
    let seatClass = "ECONOMY";
    if (row === 1) seatClass = "FIRST_CLASS";
    else if (row <= 4) seatClass = "BUSINESS";
    seats.push({ seatNumber: `${row}${letter}`, seatClass });
  }
  return seats;
};

const futureDate = (daysFromNow, hour) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const upsertUser = async ({ firstName, lastName, email, password, role }) =>
  prisma.user.upsert({
    where: { email },
    update: {
      firstName,
      lastName,
      role,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
    create: {
      firstName,
      lastName,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role,
      emailVerifiedAt: new Date(),
    },
  });

const upsertAircraft = async ({ model, registrationNumber, seatCapacity }) => {
  const aircraft = await prisma.aircraft.upsert({
    where: { registrationNumber },
    update: { model, seatCapacity, isActive: true },
    create: { model, registrationNumber, seatCapacity },
  });

  const currentSeatCount = await prisma.seat.count({
    where: { aircraftId: aircraft.id },
  });
  if (currentSeatCount === 0) {
    await prisma.seat.createMany({
      data: buildSeats(seatCapacity).map((seat) => ({
        ...seat,
        aircraftId: aircraft.id,
      })),
    });
  }

  return aircraft;
};

const main = async () => {
  await upsertUser({
    firstName: "Admin",
    lastName: "User",
    email: "admin@airline.com",
    password: "Admin123",
    role: "ADMIN",
  });

  await upsertUser({
    firstName: "Test",
    lastName: "Passenger",
    email: "passenger@airline.com",
    password: "Passenger123",
    role: "PASSENGER",
  });

  const airports = await Promise.all(
    [
      ["Istanbul Havalimani", "IST", "Istanbul", "Turkiye"],
      ["Esenboga Havalimani", "ESB", "Ankara", "Turkiye"],
      ["Adnan Menderes Havalimani", "ADB", "Izmir", "Turkiye"],
      ["Antalya Havalimani", "AYT", "Antalya", "Turkiye"],
    ].map(([airportName, airportCode, city, country]) =>
      prisma.airport.upsert({
        where: { airportCode },
        update: { airportName, city, country, isActive: true },
        create: { airportName, airportCode, city, country },
      }),
    ),
  );

  const airportByCode = Object.fromEntries(
    airports.map((airport) => [airport.airportCode, airport]),
  );

  const [airbus, boeing] = await Promise.all([
    upsertAircraft({
      model: "Airbus A320",
      registrationNumber: "TC-AIR1",
      seatCapacity: 120,
    }),
    upsertAircraft({
      model: "Boeing 737",
      registrationNumber: "TC-AIR2",
      seatCapacity: 150,
    }),
  ]);

  const flights = [
    // 20 yerine 1 gün sonra, 21 yerine 2 gün sonra gibi...
    ["TK1001", "IST", "ESB", airbus.id, 1, 9, 10, "A1", 2200],
    ["TK1002", "ESB", "IST", airbus.id, 1, 15, 16, "B2", 2200],
    ["TK2001", "IST", "ADB", boeing.id, 1, 11, 12, "C3", 2600],
    ["TK3001", "IST", "AYT", boeing.id, 1, 13, 14, "D4", 2800],
  ];

  for (const [
    flightNumber,
    departureCode,
    arrivalCode,
    aircraftId,
    day,
    departureHour,
    arrivalHour,
    gate,
    basePrice,
  ] of flights) {
    await prisma.flight.upsert({
      where: { flightNumber },
      update: {
        departureAirportId: airportByCode[departureCode].id,
        arrivalAirportId: airportByCode[arrivalCode].id,
        aircraftId,
        departureTime: futureDate(day, departureHour),
        arrivalTime: futureDate(day, arrivalHour),
        basePrice,
        gate,
        status: "SCHEDULED",
      },
      create: {
        flightNumber,
        departureAirportId: airportByCode[departureCode].id,
        arrivalAirportId: airportByCode[arrivalCode].id,
        aircraftId,
        departureTime: futureDate(day, departureHour),
        arrivalTime: futureDate(day, arrivalHour),
        basePrice,
        gate,
        status: "SCHEDULED",
      },
    });
  }
};

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
