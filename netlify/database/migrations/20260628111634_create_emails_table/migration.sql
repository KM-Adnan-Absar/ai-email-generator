CREATE TABLE "emails" (
	"id" serial PRIMARY KEY,
	"original_email" text NOT NULL,
	"generated_reply" text NOT NULL,
	"model_used" text NOT NULL,
	"tone" text DEFAULT 'professional',
	"created_at" timestamp DEFAULT now()
);
