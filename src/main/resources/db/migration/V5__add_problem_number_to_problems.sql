-- Add problem_number column to problems table
ALTER TABLE problems ADD COLUMN problem_number INT NOT NULL DEFAULT 1;

-- Initialize problem_number with existing id
UPDATE problems SET problem_number = id;

