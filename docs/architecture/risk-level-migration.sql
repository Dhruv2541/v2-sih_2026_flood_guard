-- Apply once to an existing PostgreSQL database before deploying the
-- canonical persistence contract.
--
-- The previous schema used `severe`, while the public API and backend risk
-- classifier use `CRITICAL`. Existing rows are normalized before replacing
-- the check constraint.

UPDATE predictions
SET risk_level = 'critical'
WHERE risk_level = 'severe';

ALTER TABLE predictions
DROP CONSTRAINT IF EXISTS chk_risk_level_values;

ALTER TABLE predictions
ADD CONSTRAINT chk_risk_level_values
CHECK (risk_level IN ('low', 'moderate', 'high', 'critical'));
