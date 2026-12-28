CREATE TABLE "lesson_results" (
	"learner" uuid,
	"lesson" integer,
	"saved" boolean DEFAULT false NOT NULL,
	"best" integer,
	"matched" boolean DEFAULT false NOT NULL,
	CONSTRAINT "lesson_results_pkey" PRIMARY KEY("learner","lesson")
);
