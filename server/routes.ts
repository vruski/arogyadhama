import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { 
  insertHospitalSettingsSchema, insertProcedureSchema, insertMedicineSchema,
  insertPatientSchema, insertOpdVisitSchema, insertIpdAdmissionSchema,
  insertAppointmentSchema, insertBillSchema, insertStockTransactionSchema,
  insertScheduledProcedureSchema, insertUserSchema
} from "@shared/schema";
import { z } from "zod";

function requireAuth(req: any, res: any, next: any) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

function requireAdmin(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || req.user.role !== 'admin') {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  // Hospital Settings
  app.get("/api/hospital-settings", async (req, res) => {
    try {
      const settings = await storage.getHospitalSettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch hospital settings" });
    }
  });

  app.put("/api/hospital-settings", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertHospitalSettingsSchema.parse(req.body);
      const settings = await storage.updateHospitalSettings(validatedData);
      res.json(settings);
    } catch (error) {
      res.status(400).json({ message: "Invalid hospital settings data" });
    }
  });

  // Procedures
  app.get("/api/procedures", async (req, res) => {
    try {
      const procedures = await storage.getAllProcedures();
      res.json(procedures);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch procedures" });
    }
  });

  app.post("/api/procedures", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertProcedureSchema.parse(req.body);
      const procedure = await storage.createProcedure(validatedData);
      res.status(201).json(procedure);
    } catch (error) {
      res.status(400).json({ message: "Invalid procedure data" });
    }
  });

  app.put("/api/procedures/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertProcedureSchema.partial().parse(req.body);
      const procedure = await storage.updateProcedure(id, validatedData);
      res.json(procedure);
    } catch (error) {
      res.status(400).json({ message: "Invalid procedure data" });
    }
  });

  app.delete("/api/procedures/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProcedure(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete procedure" });
    }
  });

  // Medicines
  app.get("/api/medicines", requireAuth, async (req, res) => {
    try {
      const medicines = await storage.getAllMedicines();
      res.json(medicines);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch medicines" });
    }
  });

  app.get("/api/medicines/low-stock", requireAuth, async (req, res) => {
    try {
      const medicines = await storage.getLowStockMedicines();
      res.json(medicines);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch low stock medicines" });
    }
  });

  app.post("/api/medicines", requireAuth, async (req, res) => {
    try {
      const validatedData = insertMedicineSchema.parse(req.body);
      const medicine = await storage.createMedicine(validatedData);
      res.status(201).json(medicine);
    } catch (error) {
      res.status(400).json({ message: "Invalid medicine data" });
    }
  });

  app.put("/api/medicines/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertMedicineSchema.partial().parse(req.body);
      const medicine = await storage.updateMedicine(id, validatedData);
      res.json(medicine);
    } catch (error) {
      res.status(400).json({ message: "Invalid medicine data" });
    }
  });

  // Patients
  app.get("/api/patients", requireAuth, async (req, res) => {
    try {
      const { search } = req.query;
      if (search) {
        const patients = await storage.searchPatients(search as string);
        res.json(patients);
      } else {
        const patients = await storage.getAllPatients();
        res.json(patients);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch patients" });
    }
  });

  app.get("/api/patients/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const patient = await storage.getPatient(id);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      res.json(patient);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch patient" });
    }
  });

  app.post("/api/patients", requireAuth, async (req, res) => {
    try {
      const validatedData = insertPatientSchema.parse(req.body);
      const patient = await storage.createPatient(validatedData);
      res.status(201).json(patient);
    } catch (error) {
      res.status(400).json({ message: "Invalid patient data" });
    }
  });

  app.put("/api/patients/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertPatientSchema.partial().parse(req.body);
      const patient = await storage.updatePatient(id, validatedData);
      res.json(patient);
    } catch (error) {
      res.status(400).json({ message: "Invalid patient data" });
    }
  });

  // OPD Visits
  app.get("/api/opd-visits", requireAuth, async (req, res) => {
    try {
      const { patient_id, consultant_id, today } = req.query;
      
      if (today === 'true') {
        const visits = await storage.getTodaysOpdVisits();
        res.json(visits);
      } else if (patient_id) {
        const visits = await storage.getOpdVisitsByPatient(parseInt(patient_id as string));
        res.json(visits);
      } else if (consultant_id) {
        const visits = await storage.getOpdVisitsByConsultant(parseInt(consultant_id as string));
        res.json(visits);
      } else {
        const visits = await storage.getAllOpdVisits();
        res.json(visits);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch OPD visits" });
    }
  });

  app.get("/api/opd-visits/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const visit = await storage.getOpdVisit(id);
      if (!visit) {
        return res.status(404).json({ message: "OPD visit not found" });
      }
      res.json(visit);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch OPD visit" });
    }
  });

  app.post("/api/opd-visits", requireAuth, async (req, res) => {
    try {
      const validatedData = insertOpdVisitSchema.parse(req.body);
      const visit = await storage.createOpdVisit(validatedData);
      res.status(201).json(visit);
    } catch (error) {
      res.status(400).json({ message: "Invalid OPD visit data" });
    }
  });

  app.put("/api/opd-visits/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertOpdVisitSchema.partial().parse(req.body);
      const visit = await storage.updateOpdVisit(id, validatedData);
      res.json(visit);
    } catch (error) {
      res.status(400).json({ message: "Invalid OPD visit data" });
    }
  });

  // IPD Admissions
  app.get("/api/ipd-admissions", requireAuth, async (req, res) => {
    try {
      const { patient_id, consultant_id } = req.query;
      
      if (patient_id) {
        const admissions = await storage.getIpdAdmissionsByPatient(parseInt(patient_id as string));
        res.json(admissions);
      } else if (consultant_id) {
        const admissions = await storage.getIpdAdmissionsByConsultant(parseInt(consultant_id as string));
        res.json(admissions);
      } else {
        const admissions = await storage.getAllIpdAdmissions();
        res.json(admissions);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch IPD admissions" });
    }
  });

  app.post("/api/ipd-admissions", requireAuth, async (req, res) => {
    try {
      const validatedData = insertIpdAdmissionSchema.parse(req.body);
      const admission = await storage.createIpdAdmission(validatedData);
      res.status(201).json(admission);
    } catch (error) {
      res.status(400).json({ message: "Invalid IPD admission data" });
    }
  });

  app.put("/api/ipd-admissions/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertIpdAdmissionSchema.partial().parse(req.body);
      const admission = await storage.updateIpdAdmission(id, validatedData);
      res.json(admission);
    } catch (error) {
      res.status(400).json({ message: "Invalid IPD admission data" });
    }
  });

  // IPD Procedures
  app.get("/api/ipd-procedures/:admissionId", requireAuth, async (req, res) => {
    try {
      const admissionId = parseInt(req.params.admissionId);
      const procedures = await storage.getIpdProceduresByAdmission(admissionId);
      res.json(procedures);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch IPD procedures" });
    }
  });

  app.post("/api/ipd-procedures", requireAuth, async (req, res) => {
    try {
      const validatedData = z.object({
        ipdAdmissionId: z.number(),
        procedureId: z.number(),
        procedureDate: z.string(),
        notes: z.string().optional(),
        cost: z.string().optional(),
        performedBy: z.number()
      }).parse(req.body);
      
      const procedure = await storage.createIpdProcedure(validatedData);
      res.status(201).json(procedure);
    } catch (error) {
      res.status(400).json({ message: "Invalid IPD procedure data" });
    }
  });

  // Appointments
  app.get("/api/appointments", requireAuth, async (req, res) => {
    try {
      const { today, pending } = req.query;
      
      if (today === 'true') {
        const appointments = await storage.getTodaysAppointments();
        res.json(appointments);
      } else if (pending === 'true') {
        const appointments = await storage.getPendingAppointments();
        res.json(appointments);
      } else {
        const appointments = await storage.getAllAppointments();
        res.json(appointments);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.post("/api/appointments", async (req, res) => {
    try {
      const validatedData = insertAppointmentSchema.parse(req.body);
      const appointment = await storage.createAppointment(validatedData);
      res.status(201).json(appointment);
    } catch (error) {
      res.status(400).json({ message: "Invalid appointment data" });
    }
  });

  app.put("/api/appointments/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertAppointmentSchema.partial().parse(req.body);
      const appointment = await storage.updateAppointment(id, validatedData);
      res.json(appointment);
    } catch (error) {
      res.status(400).json({ message: "Invalid appointment data" });
    }
  });

  // Bills
  app.get("/api/bills", requireAuth, async (req, res) => {
    try {
      const { patient_id } = req.query;
      
      if (patient_id) {
        const bills = await storage.getBillsByPatient(parseInt(patient_id as string));
        res.json(bills);
      } else {
        const bills = await storage.getAllBills();
        res.json(bills);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch bills" });
    }
  });

  app.post("/api/bills", requireAuth, async (req, res) => {
    try {
      const validatedData = insertBillSchema.parse(req.body);
      const bill = await storage.createBill(validatedData);
      res.status(201).json(bill);
    } catch (error) {
      res.status(400).json({ message: "Invalid bill data" });
    }
  });

  // Stock Transactions
  app.post("/api/stock-transactions", requireAuth, async (req, res) => {
    try {
      const validatedData = insertStockTransactionSchema.parse(req.body);
      const transaction = await storage.createStockTransaction(validatedData);
      res.status(201).json(transaction);
    } catch (error) {
      res.status(400).json({ message: "Invalid stock transaction data" });
    }
  });

  app.get("/api/stock-transactions/:medicineId", requireAuth, async (req, res) => {
    try {
      const medicineId = parseInt(req.params.medicineId);
      const transactions = await storage.getStockTransactionsByMedicine(medicineId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stock transactions" });
    }
  });

  // Scheduled Procedures
  app.get("/api/scheduled-procedures", async (req, res) => {
    try {
      const { date } = req.query;
      
      if (date) {
        const procedures = await storage.getScheduledProceduresByDate(date as string);
        res.json(procedures);
      } else {
        const procedures = await storage.getAllScheduledProcedures();
        res.json(procedures);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch scheduled procedures" });
    }
  });

  app.post("/api/scheduled-procedures", requireAuth, async (req, res) => {
    try {
      const validatedData = insertScheduledProcedureSchema.parse(req.body);
      const procedure = await storage.createScheduledProcedure(validatedData);
      res.status(201).json(procedure);
    } catch (error) {
      res.status(400).json({ message: "Invalid scheduled procedure data" });
    }
  });

  // Consultants
  app.get("/api/consultants", async (req, res) => {
    try {
      const consultants = await storage.getAllConsultants();
      res.json(consultants);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch consultants" });
    }
  });

  app.post("/api/consultants", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertUserSchema.extend({
        role: z.literal('consultant')
      }).parse(req.body);
      
      const consultant = await storage.createUser(validatedData);
      res.status(201).json(consultant);
    } catch (error) {
      res.status(400).json({ message: "Invalid consultant data" });
    }
  });

  app.put("/api/consultants/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertUserSchema.partial().parse(req.body);
      const consultant = await storage.updateUser(id, validatedData);
      res.json(consultant);
    } catch (error) {
      res.status(400).json({ message: "Invalid consultant data" });
    }
  });

  app.delete("/api/consultants/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteUser(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete consultant" });
    }
  });

  // Dashboard
  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    try {
      const consultantId = req.user.role === 'consultant' ? req.user.id : undefined;
      const stats = await storage.getDashboardStats(consultantId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Financial Reports
  app.get("/api/reports/financial", requireAuth, async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      
      if (!start_date || !end_date) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      
      const report = await storage.getFinancialReport(start_date as string, end_date as string);
      res.json(report);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate financial report" });
    }
  });

  // Document serving endpoint
  app.get("/api/documents/:filename", (req, res) => {
    const filename = req.params.filename;
    
    // Create a sample document response for demonstration
    if (filename.endsWith('.pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      res.send(Buffer.from(`%PDF-1.4 Sample Document: ${filename}`));
    } else if (filename.match(/\.(jpg|jpeg|png)$/i)) {
      res.setHeader('Content-Type', 'image/jpeg');
      // Return a 1x1 pixel image for demonstration
      const pixel = Buffer.from([
        0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
        0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
        0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
        0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
        0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
        0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
        0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27, 0x39, 0x3D, 0x38, 0x32,
        0x3C, 0x2E, 0x33, 0x34, 0x32, 0xFF, 0xD9
      ]);
      res.send(pixel);
    } else {
      res.setHeader('Content-Type', 'text/plain');
      res.send(`Sample document content for ${filename}`);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
