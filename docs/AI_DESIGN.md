# AWAAZ AI & Priority Intelligence Design

## 1. AI Structuring Contract

Every call to `POST /api/complaints/analyze` produces a validated JSON structure:
- `title`: Concise summary of the grievance
- `category`: One of `ROADS`, `WATER`, `ELECTRICITY`, `SANITATION`, `DRAINAGE`, `PUBLIC_SAFETY`, `STREET_LIGHTING`, `TRAFFIC`, `ENVIRONMENT`, `OTHER`
- `subcategory`: Specific issue subtype
- `description`: Formal complaint draft in English (with original regional transcript preserved separately)
- `department`: Suggested municipal department
- `priority`: `LOW` | `MEDIUM` | `HIGH` | `CRITICAL`
- `priorityReason`: Human-readable explanation of why this urgency level was chosen
- `severity`: Integer `1`–`5`
- `sentiment`: `NEUTRAL` | `CONCERNED` | `FRUSTRATED` | `URGENT`
- `issueDuration`: Extracted duration string or `null` (never fabricated)
- `suggestedAction`: Actionable inspection/remediation step
- `missingInformation`: Explicit list of absent details (e.g., landmark or duration)
- `confidence`: Score between `0` and `1`

## 2. Deterministic Local Fallback (`LocalDemoAIProvider`)

When `AI_API_KEY` is absent or an external LLM call fails, `LocalDemoAIProvider` runs locally:
- Matches English, Hindi (Devanagari & Hinglish), and Marathi (Devanagari & Romanized) civic vocabulary.
- Extracts numeric/word durations (`5 days`, `पाच दिवसांपासून`, `चार दिन`).
- Detects missing locality, landmark, or duration without inventing facts.
- Labels every result `analysisSource: "LOCAL_DEMO_ENGINE"`.

## 3. Priority Intelligence Rules

`priorityIntelligenceService.ts` guarantees that **emotional tone never overrides objective safety risk**:
- **CRITICAL (Severity 5):** Live/exposed wires, sparking transformers, open manholes, potable water contamination, pipeline bursts/flooding, active accidents.
- **HIGH (Severity 4):** Disruption of essential services (water cut, power outage, stretch blackout), proximity to schools/hospitals/transit hubs, or issues unresolved for 5+ days.
- **MEDIUM (Severity 3):** Multi-day service degradation without acute safety hazard.
- **LOW (Severity 2):** Preventive or routine requests.
