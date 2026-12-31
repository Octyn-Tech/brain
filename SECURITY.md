# Security Policy

## Supported Versions

Security updates are applied to the latest commit on the `main` branch.

| Version | Supported |
| ------- | --------- |
| `main`  | Yes       |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately via **GitHub Security Advisories**:
- https://github.com/Tushar-CodeSpace/brain/security/advisories/new

Please include:
- A clear description of the issue and its potential impact.
- Steps to reproduce or a proof-of-concept.
- Affected files, endpoints, or configuration.

You can expect an initial acknowledgment within 72 hours and updates as the issue is triaged and patched.

## Security Practices

- Automated dependency monitoring via Dependabot (npm & GitHub Actions).
- Continuous typechecking, production build verification, and `npm audit` checks in CI.
- GitHub Secret Scanning and Push Protection enabled to prevent accidental credential leaks.
- Never commit `.env` files, API keys, certificates, or runtime data to this repository.
