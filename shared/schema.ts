import { pgTable, text, serial, integer, boolean, timestamp, decimal, date, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table for authentication
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull(), // 'admin' or 'consultant'
  name: text("name").notNull(),
  registrationNumber: text("registration_number"),
  phone: text("phone"),
  email: text("email"),
  photo: text("photo"),
  specialization: text("specialization"),
  experience: integer("experience"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Hospital settings
export const hospitalSettings = pgTable("hospital_settings", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  logo: text("logo"),
  tagline: text("tagline"),
  description: text("description"),
  theme: text("theme").default("default"),
  consultationFee: text("consultation_fee").default("500"),
  emergencyFee: text("emergency_fee").default("1000"),
  roomCharges: text("room_charges").default("2000"),
  registrationFee: text("registration_fee").default("100"),
  allowNewRegistrations: boolean("allow_new_registrations").default(true),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Procedures/Treatments
export const procedures = pgTable("procedures", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  duration: text("duration"),
  price: decimal("price", { precision: 10, scale: 2 }),
  image: text("image"),
  category: text("category").default("panchakarma"),
  isActive: boolean("is_active").default(true),
});

// Medicines/Stock
export const medicines = pgTable("medicines", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  manufacturer: text("manufacturer"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(0),
  reorderLevel: integer("reorder_level").default(10),
  unit: text("unit").default("pcs"),
  expiryDate: date("expiry_date"),
  isActive: boolean("is_active").default(true),
});

// Patients
export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  opdNumber: text("opd_number").unique(),
  name: text("name").notNull(),
  age: integer("age"),
  gender: text("gender"),
  phone: text("phone").notNull(),
  address: text("address"),
  email: text("email"),
  emergencyContact: text("emergency_contact"),
  registrationDate: timestamp("registration_date").defaultNow(),
});

// OPD Visits
export const opdVisits = pgTable("opd_visits", {
  id: serial("id").primaryKey(),
  opdNumber: text("opd_number").notNull(),
  patientId: integer("patient_id").references(() => patients.id),
  consultantId: integer("consultant_id").references(() => users.id),
  visitDate: timestamp("visit_date").defaultNow(),
  vitals: json("vitals"), // { bp, pulse, temp, weight, height }
  complaints: text("complaints"),
  diagnosis: text("diagnosis"),
  prescriptions: json("prescriptions"), // array of medicine prescriptions
  procedures: json("procedures"), // array of prescribed procedures
  followUpDate: date("follow_up_date"),
  status: text("status").default("active"), // active, completed, follow-up
  attachments: json("attachments"), // array of file paths
  consultationFee: decimal("consultation_fee", { precision: 10, scale: 2 }),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }),
  paymentStatus: text("payment_status").default("pending"), // pending, paid, partial
});

// IPD Admissions
export const ipdAdmissions = pgTable("ipd_admissions", {
  id: serial("id").primaryKey(),
  ipdNumber: text("ipd_number").notNull().unique(),
  patientId: integer("patient_id").references(() => patients.id),
  consultantId: integer("consultant_id").references(() => users.id),
  admissionDate: timestamp("admission_date").defaultNow(),
  dischargeDate: timestamp("discharge_date"),
  roomNumber: text("room_number"),
  bedNumber: text("bed_number"),
  admissionDiagnosis: text("admission_diagnosis"),
  dischargeDiagnosis: text("discharge_diagnosis"),
  status: text("status").default("admitted"), // admitted, discharged
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }),
  advanceAmount: decimal("advance_amount", { precision: 10, scale: 2 }),
  paymentStatus: text("payment_status").default("pending"),
});

// IPD Daily Procedures
export const ipdProcedures = pgTable("ipd_procedures", {
  id: serial("id").primaryKey(),
  ipdAdmissionId: integer("ipd_admission_id").references(() => ipdAdmissions.id),
  procedureId: integer("procedure_id").references(() => procedures.id),
  procedureDate: date("procedure_date").notNull(),
  notes: text("notes"),
  cost: decimal("cost", { precision: 10, scale: 2 }),
  performedBy: integer("performed_by").references(() => users.id),
});

// Appointments
export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  preferredDate: date("preferred_date").notNull(),
  preferredTime: text("preferred_time"),
  complaints: text("complaints"),
  attachments: json("attachments"),
  status: text("status").default("pending"), // pending, confirmed, completed, cancelled
  consultantId: integer("consultant_id").references(() => users.id),
  appointmentDate: timestamp("appointment_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Bills
export const bills = pgTable("bills", {
  id: serial("id").primaryKey(),
  billNumber: text("bill_number").notNull().unique(),
  patientId: integer("patient_id").references(() => patients.id),
  consultantId: integer("consultant_id").references(() => users.id),
  visitType: text("visit_type").notNull(), // opd, ipd
  visitId: integer("visit_id"), // opdVisits.id or ipdAdmissions.id
  billDate: timestamp("bill_date").defaultNow(),
  items: json("items"), // array of bill items
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0"),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }),
  paymentStatus: text("payment_status").default("pending"),
  paymentMethod: text("payment_method"),
});

// Stock Transactions
export const stockTransactions = pgTable("stock_transactions", {
  id: serial("id").primaryKey(),
  medicineId: integer("medicine_id").references(() => medicines.id),
  transactionType: text("transaction_type").notNull(), // purchase, sale, adjustment
  quantity: integer("quantity").notNull(),
  rate: decimal("rate", { precision: 10, scale: 2 }),
  amount: decimal("amount", { precision: 10, scale: 2 }),
  referenceId: integer("reference_id"), // bill_id or purchase_id
  referenceType: text("reference_type"), // bill, purchase, adjustment
  transactionDate: timestamp("transaction_date").defaultNow(),
  notes: text("notes"),
});

// Scheduled Procedures
export const scheduledProcedures = pgTable("scheduled_procedures", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").references(() => patients.id),
  procedureId: integer("procedure_id").references(() => procedures.id),
  consultantId: integer("consultant_id").references(() => users.id),
  scheduledDate: timestamp("scheduled_date").notNull(),
  status: text("status").default("scheduled"), // scheduled, completed, cancelled
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertHospitalSettingsSchema = createInsertSchema(hospitalSettings).omit({ id: true });
export const insertProcedureSchema = createInsertSchema(procedures).omit({ id: true });
export const insertMedicineSchema = createInsertSchema(medicines).omit({ id: true });
export const insertPatientSchema = createInsertSchema(patients).omit({ id: true, registrationDate: true });
export const insertOpdVisitSchema = createInsertSchema(opdVisits).omit({ id: true, visitDate: true });
export const insertIpdAdmissionSchema = createInsertSchema(ipdAdmissions).omit({ id: true, admissionDate: true });
export const insertIpdProcedureSchema = createInsertSchema(ipdProcedures).omit({ id: true });
export const insertAppointmentSchema = createInsertSchema(appointments).omit({ id: true, createdAt: true });
export const insertBillSchema = createInsertSchema(bills).omit({ id: true, billDate: true });
export const insertStockTransactionSchema = createInsertSchema(stockTransactions).omit({ id: true, transactionDate: true });
export const insertScheduledProcedureSchema = createInsertSchema(scheduledProcedures).omit({ id: true, createdAt: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type HospitalSettings = typeof hospitalSettings.$inferSelect;
export type InsertHospitalSettings = z.infer<typeof insertHospitalSettingsSchema>;
export type Procedure = typeof procedures.$inferSelect;
export type InsertProcedure = z.infer<typeof insertProcedureSchema>;
export type Medicine = typeof medicines.$inferSelect;
export type InsertMedicine = z.infer<typeof insertMedicineSchema>;
export type Patient = typeof patients.$inferSelect;
export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type OpdVisit = typeof opdVisits.$inferSelect;
export type InsertOpdVisit = z.infer<typeof insertOpdVisitSchema>;
export type IpdAdmission = typeof ipdAdmissions.$inferSelect;
export type InsertIpdAdmission = z.infer<typeof insertIpdAdmissionSchema>;
export type IpdProcedure = typeof ipdProcedures.$inferSelect;
export type InsertIpdProcedure = z.infer<typeof insertIpdProcedureSchema>;
export type Appointment = typeof appointments.$inferSelect;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Bill = typeof bills.$inferSelect;
export type InsertBill = z.infer<typeof insertBillSchema>;
export type StockTransaction = typeof stockTransactions.$inferSelect;
export type InsertStockTransaction = z.infer<typeof insertStockTransactionSchema>;
export type ScheduledProcedure = typeof scheduledProcedures.$inferSelect;
export type InsertScheduledProcedure = z.infer<typeof insertScheduledProcedureSchema>;
