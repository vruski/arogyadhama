CREATE TABLE "appointments" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"preferred_date" date NOT NULL,
	"preferred_time" text,
	"complaints" text,
	"attachments" json,
	"status" text DEFAULT 'pending',
	"consultant_id" integer,
	"appointment_date" timestamp,
	"notes" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "bills" (
	"id" serial PRIMARY KEY NOT NULL,
	"bill_number" text NOT NULL,
	"patient_id" integer,
	"consultant_id" integer,
	"visit_type" text NOT NULL,
	"visit_id" integer,
	"bill_date" timestamp DEFAULT now(),
	"items" json,
	"subtotal" numeric(10, 2),
	"discount" numeric(10, 2) DEFAULT '0',
	"tax" numeric(10, 2) DEFAULT '0',
	"total_amount" numeric(10, 2),
	"payment_status" text DEFAULT 'pending',
	"payment_method" text,
	CONSTRAINT "bills_bill_number_unique" UNIQUE("bill_number")
);
--> statement-breakpoint
CREATE TABLE "hospital_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"phone" text,
	"email" text,
	"logo" text,
	"tagline" text,
	"description" text,
	"theme" text DEFAULT 'default',
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ipd_admissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"ipd_number" text NOT NULL,
	"patient_id" integer,
	"consultant_id" integer,
	"admission_date" timestamp DEFAULT now(),
	"discharge_date" timestamp,
	"room_number" text,
	"bed_number" text,
	"admission_diagnosis" text,
	"discharge_diagnosis" text,
	"status" text DEFAULT 'admitted',
	"total_amount" numeric(10, 2),
	"advance_amount" numeric(10, 2),
	"payment_status" text DEFAULT 'pending',
	CONSTRAINT "ipd_admissions_ipd_number_unique" UNIQUE("ipd_number")
);
--> statement-breakpoint
CREATE TABLE "ipd_procedures" (
	"id" serial PRIMARY KEY NOT NULL,
	"ipd_admission_id" integer,
	"procedure_id" integer,
	"procedure_date" date NOT NULL,
	"notes" text,
	"cost" numeric(10, 2),
	"performed_by" integer
);
--> statement-breakpoint
CREATE TABLE "medicines" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"manufacturer" text,
	"price" numeric(10, 2) NOT NULL,
	"quantity" integer DEFAULT 0 NOT NULL,
	"reorder_level" integer DEFAULT 10,
	"unit" text DEFAULT 'pcs',
	"expiry_date" date,
	"is_active" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "opd_visits" (
	"id" serial PRIMARY KEY NOT NULL,
	"opd_number" text NOT NULL,
	"patient_id" integer,
	"consultant_id" integer,
	"visit_date" timestamp DEFAULT now(),
	"vitals" json,
	"complaints" text,
	"diagnosis" text,
	"prescriptions" json,
	"procedures" json,
	"follow_up_date" date,
	"status" text DEFAULT 'active',
	"attachments" json,
	"consultation_fee" numeric(10, 2),
	"total_amount" numeric(10, 2),
	"payment_status" text DEFAULT 'pending'
);
--> statement-breakpoint
CREATE TABLE "patients" (
	"id" serial PRIMARY KEY NOT NULL,
	"opd_number" text,
	"name" text NOT NULL,
	"age" integer,
	"gender" text,
	"phone" text NOT NULL,
	"address" text,
	"email" text,
	"emergency_contact" text,
	"registration_date" timestamp DEFAULT now(),
	CONSTRAINT "patients_opd_number_unique" UNIQUE("opd_number")
);
--> statement-breakpoint
CREATE TABLE "procedures" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"duration" text,
	"price" numeric(10, 2),
	"image" text,
	"category" text DEFAULT 'panchakarma',
	"is_active" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "scheduled_procedures" (
	"id" serial PRIMARY KEY NOT NULL,
	"patient_id" integer,
	"procedure_id" integer,
	"consultant_id" integer,
	"scheduled_date" timestamp NOT NULL,
	"status" text DEFAULT 'scheduled',
	"notes" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "stock_transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"medicine_id" integer,
	"transaction_type" text NOT NULL,
	"quantity" integer NOT NULL,
	"rate" numeric(10, 2),
	"amount" numeric(10, 2),
	"reference_id" integer,
	"reference_type" text,
	"transaction_date" timestamp DEFAULT now(),
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"role" text NOT NULL,
	"name" text NOT NULL,
	"registration_number" text,
	"phone" text,
	"email" text,
	"photo" text,
	"specialization" text,
	"experience" integer,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_consultant_id_users_id_fk" FOREIGN KEY ("consultant_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_consultant_id_users_id_fk" FOREIGN KEY ("consultant_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ipd_admissions" ADD CONSTRAINT "ipd_admissions_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ipd_admissions" ADD CONSTRAINT "ipd_admissions_consultant_id_users_id_fk" FOREIGN KEY ("consultant_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ipd_procedures" ADD CONSTRAINT "ipd_procedures_ipd_admission_id_ipd_admissions_id_fk" FOREIGN KEY ("ipd_admission_id") REFERENCES "public"."ipd_admissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ipd_procedures" ADD CONSTRAINT "ipd_procedures_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ipd_procedures" ADD CONSTRAINT "ipd_procedures_performed_by_users_id_fk" FOREIGN KEY ("performed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opd_visits" ADD CONSTRAINT "opd_visits_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opd_visits" ADD CONSTRAINT "opd_visits_consultant_id_users_id_fk" FOREIGN KEY ("consultant_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_procedures" ADD CONSTRAINT "scheduled_procedures_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_procedures" ADD CONSTRAINT "scheduled_procedures_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_procedures" ADD CONSTRAINT "scheduled_procedures_consultant_id_users_id_fk" FOREIGN KEY ("consultant_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transactions" ADD CONSTRAINT "stock_transactions_medicine_id_medicines_id_fk" FOREIGN KEY ("medicine_id") REFERENCES "public"."medicines"("id") ON DELETE no action ON UPDATE no action;