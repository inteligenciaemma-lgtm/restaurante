-- ================================================
-- MIGRACIÓN: Password Reset Tokens
-- Descripción: Tabla para tokens de recuperación de contraseña
-- ================================================

-- Crear tabla para tokens de reset de contraseña
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    client_id VARCHAR(100) NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    used_at TIMESTAMP NULL,
    
    -- Índices y constraints
    CONSTRAINT fk_password_reset_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT unique_user_reset_token UNIQUE (user_id)
);

-- Índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_password_reset_token ON password_reset_tokens(token);
CREATE INDEX IF NOT EXISTS idx_password_reset_expires ON password_reset_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_password_reset_user_client ON password_reset_tokens(user_id, client_id);

-- Función para limpiar tokens expirados (se ejecutará automáticamente)
CREATE OR REPLACE FUNCTION cleanup_expired_reset_tokens()
RETURNS void AS $$
BEGIN
    DELETE FROM password_reset_tokens 
    WHERE expires_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

-- Comentarios para documentación
COMMENT ON TABLE password_reset_tokens IS 'Tokens de recuperación de contraseña con expiración automática';
COMMENT ON COLUMN password_reset_tokens.user_id IS 'ID del usuario que solicita el reset';
COMMENT ON COLUMN password_reset_tokens.client_id IS 'ID del cliente/restaurante';
COMMENT ON COLUMN password_reset_tokens.token IS 'Token único de recuperación';
COMMENT ON COLUMN password_reset_tokens.expires_at IS 'Fecha y hora de expiración del token';
COMMENT ON COLUMN password_reset_tokens.used_at IS 'Fecha cuando se usó el token (NULL si no se ha usado)';

-- Insertar registro de migración
INSERT INTO schema_migrations (version, description, applied_at) 
VALUES ('005', 'Create password reset tokens table', NOW())
ON CONFLICT (version) DO NOTHING;

COMMIT;