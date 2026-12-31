# MindGate combined assessment report

The report composer is deterministic and uses the five successful, current answer-level evaluations. It does not make a second generative call or invent cross-answer traits.

## Processing
1. Claim an `attempt_report` job using the database-backed atomic claim function.
2. Verify the submitted attempt, its five answers and all five current successful answer evaluations.
3. Create a versioned attempt-level evaluation record.
4. Store five dimension observations from the answer-level results.
5. Compose a combined report containing an overview, aggregated strengths, development opportunities, suggested next steps and explicit limitations.
6. Mark the attempt evaluated and complete the job.

If answer evaluations are still processing, the report job is rescheduled. Other failures are retried only within the bounded job policy.

## Dashboard
The private results page reads only the signed-in user's own attempt, current report and dimension observations. It does not expose raw answers in the report view.
