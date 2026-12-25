# Security Policy

## Supported versions

Security fixes are currently targeted at the latest code on the `main` branch.

## Reporting a vulnerability

Please do not disclose security vulnerabilities in public GitHub issues or discussions.

Use GitHub's **Private vulnerability reporting** feature for this repository if it is enabled. If private reporting is unavailable, contact the repository maintainer privately through the contact details on the maintainer's GitHub profile.

Please include:
- A concise description of the issue and its potential impact.
- Steps to reproduce or a proof of concept that does not access other people's data.
- Affected commit, branch, or deployment, if known.
- Any suggested mitigation.

Do not include real API keys, access tokens, private prompts, personal information, or other users' data in a report.

The maintainer will acknowledge reports as soon as reasonably practical and coordinate any fix and disclosure timeline with the reporter. Please allow time for investigation and remediation before public disclosure.

## Deployment security notes

The current API does not require user authentication. Anyone who can reach the backend can attempt to submit AI tasks; CORS is a browser-origin policy, not an access-control mechanism. The in-memory per-IP rate limiter is a basic abuse guard, not a billing or identity boundary, and its counters are not shared across multiple backend instances. Before opening the service to wider public use or scaling it horizontally, add an appropriate authentication or abuse-control layer and a shared rate-limit store. Do not treat the current controls as a complete security audit.
