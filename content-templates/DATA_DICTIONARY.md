# Margam Content Contract & Data Dictionary

Every published resource requires:
- `external_id`: Unique stable identifier across versions.
- `version`: Positive integer (`1`, `2`, ...).
- `source_url`: Public `https://` or `http://` source notice/reference URL.
- `source_title`: Human-readable name of the official notice or textbook/teacher source.
- `rights_basis`: Explicit license or permission basis (e.g., `Original teacher-authored`, `CC-BY-4.0`, `Official government notice`).
- `verified_at`: ISO-8601 UTC timestamp (optional on `DRAFT`).
- `reviewer_id`: Reviewer identifier (optional on `DRAFT`).
- `status`: `DRAFT` | `VERIFIED` | `PUBLISHED` | `ARCHIVED`.
- `is_sample`: `true` | `false` (Production imports reject `is_sample=true`).
- `language`: `en` | `te` | `both`.
- `valid_until`: Optional ISO-8601 UTC expiry timestamp.

## Validation & Import CLI

```bash
# Dry-run validation (no DB writes)
npm run content:import -- --type=scholarships --file=content-templates/scholarships.csv --dry-run

# Transactional upsert
npm run content:import -- --type=scholarships --file=path/to/scholarships.csv
```
