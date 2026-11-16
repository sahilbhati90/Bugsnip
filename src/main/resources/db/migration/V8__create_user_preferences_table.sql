CREATE TABLE IF NOT EXISTS user_preferences (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    preferred_language VARCHAR(50) NOT NULL DEFAULT 'python',
    editor_font_size INT NOT NULL DEFAULT 14,
    tab_size INT NOT NULL DEFAULT 4,
    updated_at DATETIME(6) NULL,
    CONSTRAINT fk_user_preferences_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_user_pref_font_size CHECK (editor_font_size >= 12 AND editor_font_size <= 20),
    CONSTRAINT chk_user_pref_tab_size CHECK (tab_size IN (2, 4))
);
