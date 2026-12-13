import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User";
import Appointment from "../models/Appointment";
import { generatePrescriptionPdf } from "../services/pdfGenerator";

export async function seedFixtures() {
  if (mongoose.connection.name !== "medivantage_demo")
    throw new Error("Dedicated demo database required.");
  await Appointment.createIndexes();
  for (const role of ["patient", "doctor"] as const) {
    const doctor = role === "doctor";
    const id = doctor ? "dddddddddddddddddddd0001" : "dddddddddddddddddddd0002";
    const email = role + "@example.com";
    if (await User.exists({ _id: id, email, role })) continue;
    await User.create({
      _id: id,
      email,
      role,
      password: "ExampleVisit42!",
      firstName: doctor ? "Sara" : "Arif",
      lastName: doctor ? "Rahman" : "Khan",
      ...(doctor && {
        doctorProfile: { specialization: "General Medicine", isVerified: true },
      }),
    });
  }
  const patient = "dddddddddddddddddddd0002";
  const doctor = "dddddddddddddddddddd0001";
  for (const completed of [false, true]) {
    const _id = completed
      ? "dddddddddddddddddddd0003"
      : "dddddddddddddddddddd0004";
    const appointmentDate = new Date();
    appointmentDate.setUTCDate(
      appointmentDate.getUTCDate() + (completed ? -2 : 1),
    );
    appointmentDate.setUTCHours(4, 0, 0, 0);
    const pdf =
      completed &&
      (await generatePrescriptionPdf({
        doctorName: "Sara Rahman",
        patientName: "Arif Khan",
        appointmentDate,
        medications: [],
        clinicalNotes: "DEMO ONLY - fictional visit. No medication prescribed.",
      }));
    await Appointment.findOneAndUpdate(
      { _id, doctor, patient },
      {
        $set: {
          appointmentDate,
          status: completed ? "completed" : "pending",
          aiDiagnostics: { reportedSymptoms: ["Sample follow-up"] },
          prescription: pdf
            ? {
                issuedAt: appointmentDate,
                pdfData: pdf.toString("base64"),
                pdfUrl:
                  "/api/v1/doctor/appointments/" +
                  _id +
                  "/prescription/download",
              }
            : {},
        },
      },
      { upsert: true },
    );
  }
}

async function run() {
  const uri = process.env.DEMO_MONGO_URI;
  if (!uri || new URL(uri).pathname !== "/medivantage_demo") {
    throw new Error(
      "Set DEMO_MONGO_URI to the dedicated medivantage_demo database.",
    );
  }
  await mongoose.connect(uri, { dbName: "medivantage_demo" });
  await seedFixtures();
}

if (require.main === module) {
  run()
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
