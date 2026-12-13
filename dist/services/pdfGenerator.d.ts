export interface PrescriptionData {
    patientName: string;
    doctorName: string;
    doctorSpecialization?: string;
    doctorLicense?: string;
    doctorExperience?: number;
    appointmentDate: Date;
    medications: Array<{
        name: string;
        dosage: string;
        frequency: string;
        duration: string;
    }>;
    clinicalNotes?: string;
}
/**
 * Generates a PDF prescription using jsPDF (pure JS — works on Vercel serverless).
 */
export declare function generatePrescriptionPdf(data: PrescriptionData): Promise<Buffer>;
//# sourceMappingURL=pdfGenerator.d.ts.map