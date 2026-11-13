ALTER TABLE users
    ADD COLUMN display_name VARCHAR(50) NULL,
    ADD COLUMN avatar_url VARCHAR(500) NULL,
    ADD COLUMN bio VARCHAR(200) NULL,
    ADD COLUMN college VARCHAR(100) NULL,
    ADD COLUMN branch VARCHAR(100) NULL,
    ADD COLUMN year_of_study INT NULL,
    ADD CONSTRAINT chk_users_year_of_study CHECK (year_of_study IS NULL OR (year_of_study >= 1 AND year_of_study <= 4));

UPDATE users
SET display_name = LEFT(TRIM(name), 50)
WHERE display_name IS NULL AND name IS NOT NULL;

