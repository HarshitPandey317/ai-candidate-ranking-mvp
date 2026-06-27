# AI Candidate Ranking MVP

This folder contains a no-setup prototype for an AI-assisted hiring shortlist tool.

## What it does

- Accepts a job description.
- Accepts pasted candidate resumes or uploaded text resumes.
- Extracts likely skills, seniority, responsibilities, achievements, and gaps.
- Ranks candidates and returns the best 20 applicants.
- Generates a short recruiter brief for every candidate.
- Exports the shortlist as CSV.

## How to run

Open `index.html` in a browser.

No server, package install, or API key is required for this MVP.

## Resume format

Paste multiple candidate profiles into the candidate box and separate each candidate with:

```text
---
```

For uploads, this version supports text-based files such as `.txt`, `.md`, `.csv`, and `.json`.

## Important note

This MVP does not scrape LinkedIn or other platforms. For a production version, candidate data should come from resume uploads, ATS exports, candidate-provided links, or approved platform APIs.

## Suggested production upgrade

- Add a backend with FastAPI or Node.js.
- Add PDF/DOCX parsing.
- Add a database and vector search.
- Add OpenAI or another LLM for deeper extraction and reasoning.
- Add recruiter feedback learning and audit logs.
- Add compliant ATS integrations.
