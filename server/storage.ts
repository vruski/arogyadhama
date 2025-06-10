import { 
  users, hospitalSettings, procedures, medicines, patients, 
  opdVisits, ipdAdmissions, ipdProcedures, appointments, bills, 
  stockTransactions, scheduledProcedures,
  type User, type InsertUser, type HospitalSettings, type InsertHospitalSettings,
  type Procedure, type InsertProcedure, type Medicine, type InsertMedicine,
  type Patient, type InsertPatient, type OpdVisit, type InsertOpdVisit,
  type IpdAdmission, type InsertIpdAdmission, type IpdProcedure, type InsertIpdProcedure,
  type Appointment, type InsertAppointment, type Bill, type InsertBill,
  type StockTransaction, type InsertStockTransaction, type ScheduledProcedure, type InsertScheduledProcedure
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, like, sql, sum } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  sessionStore: session.SessionStore;
  
  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  getAllConsultants(): Promise<User[]>;
  deleteUser(id: number): Promise<void>;
  
  // Hospital settings
  getHospitalSettings(): Promise<HospitalSettings | undefined>;
  updateHospitalSettings(settings: InsertHospitalSettings): Promise<HospitalSettings>;
  
  // Procedures
  getAllProcedures(): Promise<Procedure[]>;
  createProcedure(procedure: InsertProcedure): Promise<Procedure>;
  updateProcedure(id: number, procedure: Partial<InsertProcedure>): Promise<Procedure>;
  deleteProcedure(id: number): Promise<void>;
  
  // Medicines
  getAllMedicines(): Promise<Medicine[]>;
  getMedicine(id: number): Promise<Medicine | undefined>;
  createMedicine(medicine: InsertMedicine): Promise<Medicine>;
  updateMedicine(id: number, medicine: Partial<InsertMedicine>): Promise<Medicine>;
  deleteMedicine(id: number): Promise<void>;
  getLowStockMedicines(): Promise<Medicine[]>;
  
  // Patients
  getAllPatients(): Promise<Patient[]>;
  getPatient(id: number): Promise<Patient | undefined>;
  getPatientByOpdNumber(opdNumber: string): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  updatePatient(id: number, patient: Partial<InsertPatient>): Promise<Patient>;
  searchPatients(query: string): Promise<Patient[]>;
  
  // OPD Visits
  getAllOpdVisits(): Promise<OpdVisit[]>;
  getOpdVisit(id: number): Promise<OpdVisit | undefined>;
  getOpdVisitsByPatient(patientId: number): Promise<OpdVisit[]>;
  getOpdVisitsByConsultant(consultantId: number): Promise<OpdVisit[]>;
  getTodaysOpdVisits(): Promise<OpdVisit[]>;
  createOpdVisit(visit: InsertOpdVisit): Promise<OpdVisit>;
  updateOpdVisit(id: number, visit: Partial<InsertOpdVisit>): Promise<OpdVisit>;
  
  // IPD Admissions
  getAllIpdAdmissions(): Promise<IpdAdmission[]>;
  getIpdAdmission(id: number): Promise<IpdAdmission | undefined>;
  getIpdAdmissionsByPatient(patientId: number): Promise<IpdAdmission[]>;
  getIpdAdmissionsByConsultant(consultantId: number): Promise<IpdAdmission[]>;
  createIpdAdmission(admission: InsertIpdAdmission): Promise<IpdAdmission>;
  updateIpdAdmission(id: number, admission: Partial<InsertIpdAdmission>): Promise<IpdAdmission>;
  
  // IPD Procedures
  getIpdProceduresByAdmission(admissionId: number): Promise<IpdProcedure[]>;
  createIpdProcedure(procedure: InsertIpdProcedure): Promise<IpdProcedure>;
  
  // Appointments
  getAllAppointments(): Promise<Appointment[]>;
  getAppointment(id: number): Promise<Appointment | undefined>;
  getTodaysAppointments(): Promise<Appointment[]>;
  getPendingAppointments(): Promise<Appointment[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: number, appointment: Partial<InsertAppointment>): Promise<Appointment>;
  
  // Bills
  getAllBills(): Promise<Bill[]>;
  getBill(id: number): Promise<Bill | undefined>;
  getBillsByPatient(patientId: number): Promise<Bill[]>;
  createBill(bill: InsertBill): Promise<Bill>;
  updateBill(id: number, bill: Partial<InsertBill>): Promise<Bill>;
  
  // Stock Transactions
  createStockTransaction(transaction: InsertStockTransaction): Promise<StockTransaction>;
  getStockTransactionsByMedicine(medicineId: number): Promise<StockTransaction[]>;
  
  // Scheduled Procedures
  getAllScheduledProcedures(): Promise<ScheduledProcedure[]>;
  getScheduledProceduresByDate(date: string): Promise<ScheduledProcedure[]>;
  createScheduledProcedure(procedure: InsertScheduledProcedure): Promise<ScheduledProcedure>;
  updateScheduledProcedure(id: number, procedure: Partial<InsertScheduledProcedure>): Promise<ScheduledProcedure>;
  
  // Dashboard stats
  getDashboardStats(consultantId?: number): Promise<any>;
  getFinancialReport(startDate: string, endDate: string): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.SessionStore;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true,
      tableName: 'session'
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, updateUser: Partial<InsertUser>): Promise<User> {
    const [user] = await db.update(users).set(updateUser).where(eq(users.id, id)).returning();
    return user;
  }

  async getAllConsultants(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, 'consultant')).orderBy(users.name);
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getHospitalSettings(): Promise<HospitalSettings | undefined> {
    const [settings] = await db.select().from(hospitalSettings).limit(1);
    return settings || undefined;
  }

  async updateHospitalSettings(settings: InsertHospitalSettings): Promise<HospitalSettings> {
    const existing = await this.getHospitalSettings();
    if (existing) {
      const [updated] = await db.update(hospitalSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(hospitalSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(hospitalSettings).values(settings).returning();
      return created;
    }
  }

  async getAllProcedures(): Promise<Procedure[]> {
    return await db.select().from(procedures).where(eq(procedures.isActive, true)).orderBy(procedures.name);
  }

  async createProcedure(procedure: InsertProcedure): Promise<Procedure> {
    const [created] = await db.insert(procedures).values(procedure).returning();
    return created;
  }

  async updateProcedure(id: number, procedure: Partial<InsertProcedure>): Promise<Procedure> {
    const [updated] = await db.update(procedures).set(procedure).where(eq(procedures.id, id)).returning();
    return updated;
  }

  async deleteProcedure(id: number): Promise<void> {
    await db.update(procedures).set({ isActive: false }).where(eq(procedures.id, id));
  }

  async getAllMedicines(): Promise<Medicine[]> {
    return await db.select().from(medicines).where(eq(medicines.isActive, true)).orderBy(medicines.name);
  }

  async getMedicine(id: number): Promise<Medicine | undefined> {
    const [medicine] = await db.select().from(medicines).where(eq(medicines.id, id));
    return medicine || undefined;
  }

  async createMedicine(medicine: InsertMedicine): Promise<Medicine> {
    const [created] = await db.insert(medicines).values(medicine).returning();
    return created;
  }

  async updateMedicine(id: number, medicine: Partial<InsertMedicine>): Promise<Medicine> {
    const [updated] = await db.update(medicines).set(medicine).where(eq(medicines.id, id)).returning();
    return updated;
  }

  async deleteMedicine(id: number): Promise<void> {
    await db.update(medicines).set({ isActive: false }).where(eq(medicines.id, id));
  }

  async getLowStockMedicines(): Promise<Medicine[]> {
    return await db.select().from(medicines)
      .where(and(eq(medicines.isActive, true), sql`${medicines.quantity} <= ${medicines.reorderLevel}`));
  }

  async getAllPatients(): Promise<Patient[]> {
    return await db.select().from(patients).orderBy(desc(patients.registrationDate));
  }

  async getPatient(id: number): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.id, id));
    return patient || undefined;
  }

  async getPatientByOpdNumber(opdNumber: string): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.opdNumber, opdNumber));
    return patient || undefined;
  }

  async createPatient(patient: InsertPatient): Promise<Patient> {
    // Generate OPD number
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const count = await db.select({ count: sql<number>`count(*)` }).from(patients);
    const opdNumber = `OPD${dateStr}${(count[0].count + 1).toString().padStart(4, '0')}`;
    
    const [created] = await db.insert(patients).values({ ...patient, opdNumber }).returning();
    return created;
  }

  async updatePatient(id: number, patient: Partial<InsertPatient>): Promise<Patient> {
    const [updated] = await db.update(patients).set(patient).where(eq(patients.id, id)).returning();
    return updated;
  }

  async searchPatients(query: string): Promise<Patient[]> {
    return await db.select().from(patients)
      .where(or(
        like(patients.name, `%${query}%`),
        like(patients.phone, `%${query}%`),
        like(patients.opdNumber, `%${query}%`)
      ))
      .limit(20);
  }

  async getAllOpdVisits(): Promise<OpdVisit[]> {
    return await db.select().from(opdVisits).orderBy(desc(opdVisits.visitDate));
  }

  async getOpdVisit(id: number): Promise<OpdVisit | undefined> {
    const [visit] = await db.select().from(opdVisits).where(eq(opdVisits.id, id));
    return visit || undefined;
  }

  async getOpdVisitsByPatient(patientId: number): Promise<OpdVisit[]> {
    return await db.select().from(opdVisits)
      .where(eq(opdVisits.patientId, patientId))
      .orderBy(desc(opdVisits.visitDate));
  }

  async getOpdVisitsByConsultant(consultantId: number): Promise<OpdVisit[]> {
    return await db.select().from(opdVisits)
      .where(eq(opdVisits.consultantId, consultantId))
      .orderBy(desc(opdVisits.visitDate));
  }

  async getTodaysOpdVisits(): Promise<OpdVisit[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return await db.select().from(opdVisits)
      .where(and(
        sql`${opdVisits.visitDate} >= ${today}`,
        sql`${opdVisits.visitDate} < ${tomorrow}`
      ))
      .orderBy(opdVisits.visitDate);
  }

  async createOpdVisit(visit: InsertOpdVisit): Promise<OpdVisit> {
    const [created] = await db.insert(opdVisits).values(visit).returning();
    return created;
  }

  async updateOpdVisit(id: number, visit: Partial<InsertOpdVisit>): Promise<OpdVisit> {
    const [updated] = await db.update(opdVisits).set(visit).where(eq(opdVisits.id, id)).returning();
    return updated;
  }

  async getAllIpdAdmissions(): Promise<IpdAdmission[]> {
    return await db.select().from(ipdAdmissions).orderBy(desc(ipdAdmissions.admissionDate));
  }

  async getIpdAdmission(id: number): Promise<IpdAdmission | undefined> {
    const [admission] = await db.select().from(ipdAdmissions).where(eq(ipdAdmissions.id, id));
    return admission || undefined;
  }

  async getIpdAdmissionsByPatient(patientId: number): Promise<IpdAdmission[]> {
    return await db.select().from(ipdAdmissions)
      .where(eq(ipdAdmissions.patientId, patientId))
      .orderBy(desc(ipdAdmissions.admissionDate));
  }

  async getIpdAdmissionsByConsultant(consultantId: number): Promise<IpdAdmission[]> {
    return await db.select().from(ipdAdmissions)
      .where(eq(ipdAdmissions.consultantId, consultantId))
      .orderBy(desc(ipdAdmissions.admissionDate));
  }

  async createIpdAdmission(admission: InsertIpdAdmission): Promise<IpdAdmission> {
    // Generate IPD number
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const count = await db.select({ count: sql<number>`count(*)` }).from(ipdAdmissions);
    const ipdNumber = `IPD${dateStr}${(count[0].count + 1).toString().padStart(4, '0')}`;
    
    const [created] = await db.insert(ipdAdmissions).values({ ...admission, ipdNumber }).returning();
    return created;
  }

  async updateIpdAdmission(id: number, admission: Partial<InsertIpdAdmission>): Promise<IpdAdmission> {
    const [updated] = await db.update(ipdAdmissions).set(admission).where(eq(ipdAdmissions.id, id)).returning();
    return updated;
  }

  async getIpdProceduresByAdmission(admissionId: number): Promise<IpdProcedure[]> {
    return await db.select().from(ipdProcedures)
      .where(eq(ipdProcedures.ipdAdmissionId, admissionId))
      .orderBy(ipdProcedures.procedureDate);
  }

  async createIpdProcedure(procedure: InsertIpdProcedure): Promise<IpdProcedure> {
    const [created] = await db.insert(ipdProcedures).values(procedure).returning();
    return created;
  }

  async getAllAppointments(): Promise<Appointment[]> {
    return await db.select().from(appointments).orderBy(desc(appointments.createdAt));
  }

  async getAppointment(id: number): Promise<Appointment | undefined> {
    const [appointment] = await db.select().from(appointments).where(eq(appointments.id, id));
    return appointment || undefined;
  }

  async getTodaysAppointments(): Promise<Appointment[]> {
    const today = new Date().toISOString().slice(0, 10);
    return await db.select().from(appointments)
      .where(eq(appointments.preferredDate, today))
      .orderBy(appointments.preferredTime);
  }

  async getPendingAppointments(): Promise<Appointment[]> {
    return await db.select().from(appointments)
      .where(eq(appointments.status, 'pending'))
      .orderBy(appointments.createdAt);
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const [created] = await db.insert(appointments).values(appointment).returning();
    return created;
  }

  async updateAppointment(id: number, appointment: Partial<InsertAppointment>): Promise<Appointment> {
    const [updated] = await db.update(appointments).set(appointment).where(eq(appointments.id, id)).returning();
    return updated;
  }

  async getAllBills(): Promise<Bill[]> {
    return await db.select().from(bills).orderBy(desc(bills.billDate));
  }

  async getBill(id: number): Promise<Bill | undefined> {
    const [bill] = await db.select().from(bills).where(eq(bills.id, id));
    return bill || undefined;
  }

  async getBillsByPatient(patientId: number): Promise<Bill[]> {
    return await db.select().from(bills)
      .where(eq(bills.patientId, patientId))
      .orderBy(desc(bills.billDate));
  }

  async createBill(bill: InsertBill): Promise<Bill> {
    // Generate bill number
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const count = await db.select({ count: sql<number>`count(*)` }).from(bills);
    const billNumber = `BILL${dateStr}${(count[0].count + 1).toString().padStart(4, '0')}`;
    
    const [created] = await db.insert(bills).values({ ...bill, billNumber }).returning();
    return created;
  }

  async updateBill(id: number, bill: Partial<InsertBill>): Promise<Bill> {
    const [updated] = await db.update(bills).set(bill).where(eq(bills.id, id)).returning();
    return updated;
  }

  async createStockTransaction(transaction: InsertStockTransaction): Promise<StockTransaction> {
    const [created] = await db.insert(stockTransactions).values(transaction).returning();
    
    // Update medicine quantity
    const medicine = await this.getMedicine(transaction.medicineId!);
    if (medicine) {
      let newQuantity = medicine.quantity;
      if (transaction.transactionType === 'purchase') {
        newQuantity += transaction.quantity;
      } else if (transaction.transactionType === 'sale') {
        newQuantity -= transaction.quantity;
      }
      await this.updateMedicine(transaction.medicineId!, { quantity: newQuantity });
    }
    
    return created;
  }

  async getStockTransactionsByMedicine(medicineId: number): Promise<StockTransaction[]> {
    return await db.select().from(stockTransactions)
      .where(eq(stockTransactions.medicineId, medicineId))
      .orderBy(desc(stockTransactions.transactionDate));
  }

  async getAllScheduledProcedures(): Promise<ScheduledProcedure[]> {
    return await db.select().from(scheduledProcedures).orderBy(scheduledProcedures.scheduledDate);
  }

  async getScheduledProceduresByDate(date: string): Promise<ScheduledProcedure[]> {
    return await db.select().from(scheduledProcedures)
      .where(sql`DATE(${scheduledProcedures.scheduledDate}) = ${date}`)
      .orderBy(scheduledProcedures.scheduledDate);
  }

  async createScheduledProcedure(procedure: InsertScheduledProcedure): Promise<ScheduledProcedure> {
    const [created] = await db.insert(scheduledProcedures).values(procedure).returning();
    return created;
  }

  async updateScheduledProcedure(id: number, procedure: Partial<InsertScheduledProcedure>): Promise<ScheduledProcedure> {
    const [updated] = await db.update(scheduledProcedures).set(procedure).where(eq(scheduledProcedures.id, id)).returning();
    return updated;
  }

  async getDashboardStats(consultantId?: number): Promise<any> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const whereCondition = consultantId 
      ? eq(opdVisits.consultantId, consultantId)
      : undefined;

    const [
      todaysAppointments,
      totalPatients,
      totalOpdVisits,
      totalIpdAdmissions,
      lowStockCount,
      pendingAppointments
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)` })
        .from(appointments)
        .where(eq(appointments.preferredDate, today.toISOString().slice(0, 10))),
      
      db.select({ count: sql<number>`count(*)` }).from(patients),
      
      db.select({ count: sql<number>`count(*)` })
        .from(opdVisits)
        .where(whereCondition),
      
      db.select({ count: sql<number>`count(*)` })
        .from(ipdAdmissions)
        .where(consultantId ? eq(ipdAdmissions.consultantId, consultantId) : undefined),
      
      db.select({ count: sql<number>`count(*)` })
        .from(medicines)
        .where(and(eq(medicines.isActive, true), sql`${medicines.quantity} <= ${medicines.reorderLevel}`)),
      
      db.select({ count: sql<number>`count(*)` })
        .from(appointments)
        .where(eq(appointments.status, 'pending'))
    ]);

    return {
      todaysAppointments: todaysAppointments[0].count,
      totalPatients: totalPatients[0].count,
      totalOpdVisits: totalOpdVisits[0].count,
      totalIpdAdmissions: totalIpdAdmissions[0].count,
      lowStockCount: lowStockCount[0].count,
      pendingAppointments: pendingAppointments[0].count
    };
  }

  async getFinancialReport(startDate: string, endDate: string): Promise<any> {
    const [
      opdRevenue,
      ipdRevenue,
      medicineRevenue
    ] = await Promise.all([
      db.select({ 
        total: sql<string>`COALESCE(SUM(${opdVisits.totalAmount}), 0)`,
        count: sql<number>`count(*)`
      })
        .from(opdVisits)
        .where(and(
          sql`DATE(${opdVisits.visitDate}) >= ${startDate}`,
          sql`DATE(${opdVisits.visitDate}) <= ${endDate}`
        )),
      
      db.select({ 
        total: sql<string>`COALESCE(SUM(${ipdAdmissions.totalAmount}), 0)`,
        count: sql<number>`count(*)`
      })
        .from(ipdAdmissions)
        .where(and(
          sql`DATE(${ipdAdmissions.admissionDate}) >= ${startDate}`,
          sql`DATE(${ipdAdmissions.admissionDate}) <= ${endDate}`
        )),
      
      db.select({ 
        total: sql<string>`COALESCE(SUM(${stockTransactions.amount}), 0)`
      })
        .from(stockTransactions)
        .where(and(
          eq(stockTransactions.transactionType, 'sale'),
          sql`DATE(${stockTransactions.transactionDate}) >= ${startDate}`,
          sql`DATE(${stockTransactions.transactionDate}) <= ${endDate}`
        ))
    ]);

    return {
      opdRevenue: parseFloat(opdRevenue[0].total),
      opdCount: opdRevenue[0].count,
      ipdRevenue: parseFloat(ipdRevenue[0].total),
      ipdCount: ipdRevenue[0].count,
      medicineRevenue: parseFloat(medicineRevenue[0].total),
      totalRevenue: parseFloat(opdRevenue[0].total) + parseFloat(ipdRevenue[0].total) + parseFloat(medicineRevenue[0].total)
    };
  }
}

export const storage = new DatabaseStorage();
