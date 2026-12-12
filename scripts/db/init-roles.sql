-- Standalone PostgreSQL role separation for Margam
-- Executed on fresh database initialization or via DBA bootstrap.
-- Passwords here are for local development only; override in production.

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'margam_owner') THEN
    CREATE ROLE margam_owner WITH LOGIN PASSWORD 'margam_owner_dev_pw' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'margam_runtime') THEN
    CREATE ROLE margam_runtime WITH LOGIN PASSWORD 'margam_runtime_dev_pw' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'margam_auth') THEN
    CREATE ROLE margam_auth WITH LOGIN PASSWORD 'margam_auth_dev_pw' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'margam_maintenance') THEN
    CREATE ROLE margam_maintenance WITH LOGIN PASSWORD 'margam_maintenance_dev_pw' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;
