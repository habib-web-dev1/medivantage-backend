import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    appointmentDate: {
      type: Date,
      required: [true, "Please specify an appointment date and time"],
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
    // AI Pre-Assessment & Diagnostics Layer
    aiDiagnostics: {
      reportedSymptoms: [
        {
          type: String,
          trim: true,
        },
      ],
      severityAssessment: {
        type: String,
        enum: ["Low", "Moderate", "High", "Critical"],
        default: "Low",
      },
      aiSuggestedPreliminaryDiagnosis: String,
      aiConfidenceScore: {
        type: Number, // Percentage value (e.g., 85.5)
        min: 0,
        max: 100,
      },
    },
    // Doctor Clinical Notes & Final Prescription
    clinicalNotes: {
      symptomsObserved: String,
      doctorDiagnosis: String,
    },
    prescription: {
      medications: [
        {
          name: { type: String, required: true },
          dosage: { type: String, required: true }, // e.g., "500mg"
          frequency: { type: String, required: true }, // e.g., "Twice daily"
          duration: { type: String, required: true }, // e.g., "7 days"
        },
      ],
      pdfUrl: String, // Download endpoint URL
      pdfData: String, // Base64-encoded PDF stored in DB (fallback when no cloud)
      issuedAt: Date,
    },
  },
  {
    timestamps: true,
  },
);

appointmentSchema.index(
  { doctor: 1, appointmentDate: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["pending", "confirmed"] } },
  },
);

const Appointment = mongoose.model("Appointment", appointmentSchema);
export default Appointment;
