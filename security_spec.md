# Security Specification: TalentFlow

## Data Invariants
1. A user profile can only be created by the owner and roles must be assigned by a trusted admin (but for now we allow self-assignment as Recruiter for the MVP, or use a default). Actually, I'll restrict it so users can only create their own profile with `Recruiter` role.
2. Applications must reference valid Candidate and Job IDs.
3. Only the assigned recruiter or an HR Manager/Head can read/write objects they own or manage.
4. Stage transitions must be logged in the Events collection.

## The Dirty Dozen Payloads
1. **Identity Spoofing**: Attempt to create a user profile with `uid` of another user.
2. **Privilege Escalation**: Attempt to update own `role` to `HR_Head`.
3. **Ghost Application**: Create an application with a job ID that doesn't exist.
4. **Data Injection**: Set a candidate's `email` to a 1MB string.
5. **ID Poisoning**: Use a document ID containing malicious characters (e.g., `../etc/passwd`).
6. **Orphaned Event**: Create an event for an application that doesn't exist.
7. **Cross-Tenant Access**: Recruiter A attempts to read/write applications assigned to Recruiter B (in a strictly isolated mode, though recruiters might need shared access depending on "Team Dashboard" requirements).
8. **Stale Update**: Update a document without updating `updatedAt` to `request.time`.
9. **Invalid Stage**: Set application stage to `Winning`.
10. **Terminal Lock Bypass**: Update an application that is in a terminal state like `Hired` or `Rejected` without being an admin.
11. **Bulk Delete**: Attempt to delete the entire `candidates` collection as a standard Recruiter.
12. **PII Leak**: Attempt to list all users' emails without being authenticated.

## The Test Runner
(Tests will be drafted in `DRAFT_firestore.rules` logic first).
