HRA PLATFORM — QA RETESTING DELIVERABLES (08 DEC 2026)
====================================================

Target Application: https://aieng.tailccde68.ts.net/
Execution Windows:
  - Session 1: 2026-12-08 16:03:11 to 16:45:33 IST (+05:30)
  - Session 2 (Admin Re-verification): 2026-12-08 17:07:17 to 17:14:30 IST (+05:30)
Browser / OS: Chromium 152 (Chrome/152.0.7977.167, Antigravity/2.38.0) on Windows x64

SUMMARY COUNTS (44 Tracked Cases across 20 Categories)
----------------------------------------------------
  - Completed : 26 (20 Pass, 6 Fail)
  - Blocked   : 4
  - Not tested: 14
  - Defects   : 6 Confirmed Defects (DEF-01..DEF-06), 2 Observations (OBS-01..OBS-02)

TEST LIMITATIONS & REASONS FOR BLOCKED / NOT TESTED CASES
---------------------------------------------------------
1. New Participant Code Unavailable: Four of five provided codes were already Used (Dec 4-5),
   and HRA-H2GP-WHEF-QR88 completed registration during initial Phone validation. Re-testing
   the updated Phone ('7799009855+++++'), City, and Terms ('Part 1 · Before you start') fixes
   is Blocked until a fresh unused participant code is supplied.
2. Physical Webcam Unavailable: Automated headless Chromium has no physical webcam feed, so
   'Check your camera' remained on 'Starting your camera...' with Continue disabled (Blocked).
   Physical camera checks (lighting, glasses, hand, tape, sheet) and in-assessment camera
   monitoring are marked Not tested.
3. Physical & Multi-Hour Constraints: Wi-Fi interruption (Cat 7), >1-hour break (Cat 8),
   4-hour wait (Cat 3), simultaneous 2-device test (Cat 9), and non-Chromium browsers
   (Edge, Firefox, Safari, Android - Cat 15) are marked Not tested.

DELIVERABLES IN THIS FOLDER
---------------------------
  - HRA_QA_Retesting_Report_08_Dec_2026.docx
  - HRA_QA_Retesting_Report_08_Dec_2026.pdf
  - HRA_QA_Test_Results_08_Dec_2026.xlsx
  - Evidence_Screenshots/ (144 PNG screenshots)
  - Interim_Report/ (Earlier interim snapshot)
  - README.txt
