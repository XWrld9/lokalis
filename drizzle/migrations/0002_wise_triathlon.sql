ALTER TABLE "leases" ADD COLUMN "owner_signed_name" text;--> statement-breakpoint
ALTER TABLE "leases" ADD COLUMN "owner_signature_url" text;--> statement-breakpoint
ALTER TABLE "leases" ADD COLUMN "tenant_signed_name" text;--> statement-breakpoint
ALTER TABLE "leases" ADD COLUMN "tenant_signature_url" text;