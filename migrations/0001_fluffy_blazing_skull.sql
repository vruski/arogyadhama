ALTER TABLE "hospital_settings" ADD COLUMN "consultation_fee" text DEFAULT '500';--> statement-breakpoint
ALTER TABLE "hospital_settings" ADD COLUMN "emergency_fee" text DEFAULT '1000';--> statement-breakpoint
ALTER TABLE "hospital_settings" ADD COLUMN "room_charges" text DEFAULT '2000';--> statement-breakpoint
ALTER TABLE "hospital_settings" ADD COLUMN "registration_fee" text DEFAULT '100';