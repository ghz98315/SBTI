# SBTI Algorithm Notes

## Current Implementation

The current app uses a lightweight pattern-similarity algorithm:

1. Each question option maps directly to one of `H`, `M`, or `L`.
2. Answers are grouped into 15 numeric dimensions.
3. Each dimension is resolved by vote count; ties prefer `M`, then `H`, then `L`.
4. The generated 15-position user pattern is compared with each standard type pattern.
5. Scoring rules:
   - exact match: `+1`
   - either side is `M`: `+0.45`
   - otherwise: `+0`
6. TOP 5 highest scores are returned.
7. `HHHH` is used as a fallback when the best standard match is below `60%`.

## Target Algorithm

The more structured version should use three scoring phases:

1. Score each answer numerically.
   - A/B/C = 1/2/3 by default.
   - Reverse-scored questions can invert the score.
2. Convert each 2-question dimension into a level.
   - total `2-3`: `L`
   - total `4`: `M`
   - total `5-6`: `H`
3. Match the resulting 15-dimension coordinate against the type library using Manhattan distance.
   - Map `L/M/H` to `1/2/3`.
   - Lower distance means higher match.
   - TOP 5 can be derived by ascending distance.

## Recommended Optimizations

1. Name all dimensions explicitly:
   - `S1/S2/S3`
   - `E1/E2/E3`
   - `A1/A2/A3`
   - `Ac1/Ac2/Ac3`
   - `So1/So2/So3`
2. Keep every dimension at the same weight unless a product decision says otherwise.
3. Store both raw numeric scores and final `H/M/L` levels for debugging.
4. Separate `M` caused by true moderation from `M` caused by conflicting answers.
5. Add reverse-scored question metadata such as `reverse: true`.
6. Implement special trigger rules before normal matching:
   - `DRUNK`: hobby is drinking plus hidden answer is thermos liquor.
   - other future hidden or easter-egg types.
7. Keep `HHHH` as a last-resort fallback only when distance or confidence is clearly poor.
8. Expose confidence data in the result:
   - best distance
   - distance gap between top 1 and top 2
   - number of unstable dimensions
9. Add regression fixtures:
   - each standard type pattern should match itself as TOP 1
   - known special-trigger answers should override normal matching
   - reverse-scored questions should invert correctly

## Open Questions

1. Should `DRUNK` be included in the visible 27-type ranking or only appear via hidden trigger?
2. Should `HHHH` count as a normal type, a fallback type, or an easter egg?
3. Should the final display show TOP 5 standard types even when a special type overrides the main result?
4. Should the user-facing match percent be based on distance, confidence, or calibrated distribution?
