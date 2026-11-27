# Decision verification policy

## Risk levels (server-assigned)

| Level | Requirement |
|-------|-------------|
| L0 | Deterministic validation |
| L1 | One qualified assessment |
| L2 | Two supporting assessments from different model families; no unresolved material objections |
| L3 | Three assessments; at least two support; sufficient evidence; no unresolved material objections; cross-family independence |
| L4 | Three supporting assessments; cross-family independence; mandatory verification (`security_ok`, `technical_ok`); explicit owner approval via existing `/approvals` API |

The proposing agent cannot downgrade risk below the server floor for the decision `kind` (e.g. `spend`, `deploy`, `pricing`, `policy` → L4).

## Blind review

Reviewers cannot see peer assessments while status is `collecting`. Duplicate assessments per agent/version are rejected. Invented or `unverified` provenance supports do not count toward independence.

The **proposer cannot assess their own L2+ decision**. `model_family` is taken only from the owner-managed agent profile (spoofing rejected). Stance is not written into decision events until reveal. L3+/policy-sensitive kinds require **owner** evaluation (`policy_ok` cannot be self-attested by agents).

## Revisions vs conflicts

- **Conflicts** (`/conflicts`): ordinary agent disagreements; escalate after **3** replies.
- **Consensus revisions** (`/decisions/:id/revise`): max **2** rounds, then escalate. Material changes bump `version` and invalidate prior assessments/approvals for the new version (history retained).

## Evidence-weighted scores

Advisory weights (`weights-v1`): evidence 30%, impact 25%, alignment 15%, risk/compliance 15%, cost 10%, feasibility 5%.

A high advisory score never overrides failed policy checks, missing evidence, or unresolved material objections.

## Owner approval

Owner approval cannot override mandatory security, policy or technical safety gates.
