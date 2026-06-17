# Job Application Tracker Automation

A small Google Apps Script tool that automates the most repetitive part of running a high-volume job search: reading a job posting and logging its key details into a tracker.

## The problem

I was applying to a large number of roles and manually re-typing the same fields into a spreadsheet for every posting: company, title, job ID, location, work mode, salary range. It was repetitive, error-prone, and slowed down the actual job search work I cared about.

## What it does

A sidebar in Google Sheets lets me paste the full text of a job posting and its application link. The script sends the posting to the Anthropic API, which extracts structured fields (company, role, job ID, location, work mode, salary) using a strict, no-guessing extraction prompt, anything not explicitly stated in the posting is left blank rather than inferred. The script then appends a new row to the tracker sheet with the extracted fields, the original link, an inferred application source (LinkedIn, job board, or company site, based on the URL), and the full original posting text for reference.

## How it's built

- **Google Apps Script** (`JobTracker.gs`): handles the menu integration, sheet writes, and the API call to Claude. The API key is stored in Script Properties rather than in code.
- **HTML Sidebar** (`Sidebar.html`): a minimal UI for pasting in the job description and link, with basic state handling (loading, success, error) so I know whether the row was added correctly.
- **Anthropic API** (Claude Haiku): used for structured field extraction via a system prompt that enforces strict JSON output and avoids inferring data that isn't explicitly present in the posting.

## Why I built it this way

I wanted a tool that fit into a workflow I was already using (a spreadsheet), rather than a separate app I'd have to context-switch into. The extraction prompt is deliberately conservative, it returns an empty string rather than guessing, since incorrect data in a tracker is worse than missing data I can fill in myself.

## Note

This repo contains only the automation logic. The actual tracker data (companies, statuses, notes) is personal and not included here.
