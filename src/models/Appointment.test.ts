import { beforeAll, afterAll, test, expect, jest } from "@jest/globals";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import Appointment from "./Appointment";

import { seedFixtures } from "../scripts/seed";
import User from "./User";

jest.setTimeout(900000);
let server: MongoMemoryServer;
beforeAll(async () => {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri("medivantage_demo"));
  await Appointment.init();
});
afterAll(async () => {
  await mongoose.disconnect();
  await server?.stop();
});

test("concurrent requests reserve one slot until cancellation", async () => {
  const slot = {
    doctor: new mongoose.Types.ObjectId(),
    appointmentDate: new Date(Date.now() + 86400000),
  };
  const book = () =>
    Appointment.create({ ...slot, patient: new mongoose.Types.ObjectId() });
  const results = await Promise.allSettled([book(), book()]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(results.find((r) => r.status === "rejected")).toMatchObject({
    reason: { code: 11000 },
  });
  await Appointment.updateOne(slot, { status: "confirmed" });
  await expect(book()).rejects.toMatchObject({ code: 11000 });
  await Appointment.updateOne(slot, { status: "cancelled" });
  await expect(book()).resolves.toMatchObject({ status: "pending" });
});

test("seeding twice restores the sample visits without clearing other appointments", async () => {
  const other = await Appointment.create({
    patient: new mongoose.Types.ObjectId(),
    doctor: new mongoose.Types.ObjectId(),
    appointmentDate: new Date(),
  });
  await seedFixtures();
  await seedFixtures();
  expect(await User.countDocuments()).toBe(2);
  const visits = await Appointment.find({ doctor: "dddddddddddddddddddd0001" });
  expect(visits).toHaveLength(2);
  expect(
    visits.find((v) => v.status === "pending")?.appointmentDate.getTime(),
  ).toBeGreaterThan(Date.now());
  const pdf = visits.find((v) => v.status === "completed")?.prescription
    ?.pdfData;
  expect(
    Buffer.from(pdf ?? "", "base64")
      .subarray(0, 4)
      .toString(),
  ).toBe("%PDF");
  expect(await Appointment.exists({ _id: other._id })).toBeTruthy();
});
