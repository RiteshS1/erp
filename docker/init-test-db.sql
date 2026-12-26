-- Runs once, when the Postgres volume is created (see docker-compose.yml).
-- Already have a volume and need this? Run it by hand:
--   docker exec -it erp-postgres psql -U erp -c 'CREATE DATABASE erp_test OWNER erp'
CREATE DATABASE erp_test OWNER erp;
