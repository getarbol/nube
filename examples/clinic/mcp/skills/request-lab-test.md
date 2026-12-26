---
description: Ask a laboratory for a test of a patient, from who the person is to the report.
---

1. Find the patient with `list_patients`. Register one only when the person is new.
2. Repeat the patient's name and the test, and wait for a yes: the payer is told of it.
3. Call `request_lab_test` once, and tell the person the request's id.
4. Its report is ready once the request is `completed`. One the payer does not cover is `revoked`.
