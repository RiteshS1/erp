# 1. Docker

## The short answer

> Docker runs a program together with everything it needs, isolated from the rest of the machine. In this
> project it runs PostgreSQL. Anyone can clone the repo, run `pnpm db:up`, and get the same Postgres version
> with the same settings as I have and as CI has, without installing Postgres.

## The five words you need

| Word          | Meaning                                                                   | In this repo                           |
| ------------- | ------------------------------------------------------------------------- | -------------------------------------- |
| **Image**     | A read-only template: files plus a start command                          | `postgres:18-alpine`                   |
| **Container** | A running copy of an image. Disposable.                                   | `erp-postgres`                         |
| **Volume**    | Storage that outlives the container                                       | `erp-pgdata`, holds the database files |
| **Port map**  | A door from your machine into the container, written `host:container`     | `5433:5432`                            |
| **Compose**   | One YAML file that describes all of it, so nobody memorises long commands | `docker-compose.yml`                   |

Image to container is like class to object: one definition, many instances.

## A container is not a virtual machine

A VM runs a whole guest operating system with its own kernel. A container is an ordinary process on the host's
Linux kernel, with two kernel features applied: **namespaces** (it sees only its own files, network and
processes) and **cgroups** (limits on CPU and memory). That is why it starts in about a second.

On a Mac there is no Linux kernel, so Docker Desktop or OrbStack runs one small Linux VM, and all containers
share it.

## What happens on `pnpm db:up`

It runs `docker compose up -d --wait`.

1. Compose reads `docker-compose.yml`.
2. If `postgres:18-alpine` is not on the machine, it is pulled from Docker Hub.
3. The volume `erp-pgdata` is created if it does not exist.
4. The container starts. **Only if the volume is empty**, Postgres creates the `erp` user and database and runs
   the files in `/docker-entrypoint-initdb.d`. Ours creates `erp_test`.
5. The healthcheck runs `pg_isready` every 2 seconds. `--wait` returns once it passes.

Step 5 matters. "The process started" and "the database accepts connections" are different moments. Without the
healthcheck, the next command sometimes fails with _connection refused_.

## Why the app itself is not in Docker here

The app runs directly with `pnpm dev`; only the database is in a container. On a Mac, sharing thousands of
source files with a container makes hot reload slower, and the app has no awkward system dependencies. The
database does, so it benefits most. Production hosting on Vercel builds the app itself. To host it on AWS or a
plain server instead, we would add a `Dockerfile`.

## Try it

```bash
docker compose ps                                  # is it healthy?
docker exec -it erp-postgres psql -U erp -d erp    # a shell inside the database; \q to leave
docker compose logs postgres | tail

# Prove that the data survives the container:
pnpm db:down && pnpm db:up                         # container removed and recreated, orders still there
```

`docker compose down -v` also deletes the **volume**, and with it all data. That is the way to reset, and a
command to be careful with.

## Questions

**What problem does Docker solve?**
"It works on my machine." The environment becomes a file in git, reviewed and versioned like code.

**Image or container?**
An image is the read-only template. A container is a running instance with a thin writable layer on top. Delete
the container and that layer is gone, which is why databases need a volume.

**What is an image layer?**
Each instruction in a Dockerfile adds a layer, and layers are cached. So you copy `package.json` and install
dependencies _before_ copying the source. Then a code change does not reinstall everything.

**Why port 5433?**
Another project on the same machine already uses 5432. Only the host side changes. Inside the container Postgres
still listens on 5432.

**I changed the init script and nothing happened. Why?**
Init scripts run only when the data directory is empty. The volume already had data.

**Named volume or bind mount?**
A named volume is managed by Docker and suits data. A bind mount maps a folder of yours into the container and
suits files you edit. We use both: a volume for the data, a read-only (`:ro`) bind mount for the init script.

**How do two containers talk to each other?**
Compose puts them on one network where the service name is the hostname. An app container would connect to
`postgres:5432`, not `localhost:5433`, because inside a container `localhost` is that container itself.

**Is the password `erp` in the file a security problem?**
Not for a local database with demo data. It would be in production, where credentials come from a secret store
and the database is not reachable from the internet.

**Would you run the production database in Docker?**
Usually not yourself. A managed service (RDS, Neon, Cloud SQL) handles backups, failover and patching. Running
the container is easy; being responsible for the data is the hard part.

**Docker or Kubernetes?**
Docker runs containers on one machine. Kubernetes runs them across many: placing them, restarting them, scaling
them. One app and one database do not need it.

**How would you containerise the app?**
A multi-stage Dockerfile. Stage one installs dependencies and builds. Stage two copies only the build output
into a small Node image and runs as a non-root user. The result is smaller and has less to attack.
