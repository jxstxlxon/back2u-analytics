# BACK2U V8.7.1 – Windsor.ai Exit / Official Source Migration

**Status, 2026-12-09: YouTube direct sources installed, live-tested and scheduled. Instagram direct access is blocked by Meta. Windsor has not been disabled.**

## Installed in the private Google Apps Script project

The existing BACK2U LIVE CONNECTOR now contains:
- BACK2U_Official_Source_Controller.gs
- BACK2U_Official_Source_Addons.gs, combining the missing media, Instagram daily, YouTube video insights, Instagram reel insights and audience source functions.
- The existing YouTube daily and Instagram follower functions are retained.

The installer completed successfully on December 9 at 23:24 Europe/Berlin. The Google trigger list was inspected: exactly one back2uOfficialPhaseRun trigger is present, with "every 4 hours" selected. The five existing triggers remain. Six phases rotate across the day; this does not mean each report refreshes every four hours.

Installation validates YouTube daily and media sources independently of the current UTC phase. This prevents a blocked Instagram-only phase from stopping installation of working YouTube reports. Scheduled Instagram errors remain visible; installation is not proof of complete source readiness.

## Verified live results

- YouTube media: 452 public channel videos accepted by the existing Cloudflare ingest.
- YouTube video Analytics: 443 videos for 7 days, 444 for 28 days and 444 for 90 days; each window returned HTTP 200 on ingest.
- The insights importer queries all 452 verified inventory IDs in ten batches. This fixes unsupported pagination beyond the top-videos report's 200-row limit. Optional engaged views use the same inventory. Missing metrics are not fabricated; an incomplete set of reporting windows raises an error.
- YouTube audience: three demographic groups/reports and 139 countries accepted for the 28-day period ending December 7.
- YouTube daily: successful live ingest; returned dataThrough was 2026-12-07.
- Instagram's existing b2uIgSync has a 100% recent error rate. Its Graph API request returns HTTP 400, code 200, "API access blocked." Direct Meta readiness is NOT established. No Instagram history has been erased or replaced with zeros.

Google authorization uses explicit scopes for spreadsheets, external requests, script triggers, YouTube read-only data and read-only Analytics. The automatic request for YouTube editing/deletion access was cancelled. No such added permission was granted. Existing credentials remain in private Script Properties.

The source files in this repository include the tested YouTube batching and installation fixes. The insights source requires the inventory helpers in BACK2U_Direct_Media_Push.gs (included in the live combined addon).

## Cloudflare source protection

Previously deployed official-source-first validation checks private D1 before each Windsor Instagram/YouTube scheduled fallback or owner-open recovery. Every source is assessed independently. Seven completed days for date-based reports are required before skipping; unavailable metrics remain unknown, not zero.

GET /api/source-continuity is admin-only and exposes five readiness statuses and the TikTok free-mode setting without credentials. The System tab also displays these statuses. The overall D1 readiness/parity audit is still outstanding; successful ingest tests alone do not prove seven days of parity.

## Remaining work

1. Sign in to the existing Meta developer account and diagnose the app's API access restriction. Do not assume a token expiration from code 200 alone.
2. After access is restored, verify Instagram identity, daily metrics, followers, media, reel insights and audience; inspect their ingest results and D1 readiness.
3. Observe at least seven days of actual side-by-side parity and preserve complete source backups before cancelling Windsor.

**Never auto-set BACK2U_WINDSOR_TIKTOK_ONLY=true.** TikTok Display API/TikTok Windsor imports, the legacy Cloudflare 30-minute cron, existing Sheets, stored history, Worker authentication, D1 schema and paid subscriptions were not changed by this Apps Script installation.
