# Running the gate system on a campus server

Everything runs on one machine and is free: the website, the API, the
PostgreSQL database, photo storage, HTTPS and email through Nodemailer.

## What you need

- A Linux server (Ubuntu 22.04 or newer) with 2 CPU cores, 4 GB of memory and
  20 GB of free disk space.
- [Docker Engine with the Compose plugin](https://docs.docker.com/engine/install/ubuntu/).
- From the ICT office:
  - a name for the site, such as `gate.aastu.edu.et`, pointing to the server
  - ports 80 and 443 open to the people who will use it
  - an HTTPS certificate for that name, if the server cannot be reached from
    the internet
- Internet access while installing and updating. Afterwards only email needs it,
  and not even that with a campus mail server.

**HTTPS is required.** Phones do not allow a website to use the camera without
it, so guards could not scan QR codes.

## Install

```bash
git clone https://github.com/Bethajes/AASTU-gate.git
```

```bash
cd AASTU-gate && ./setup.sh
```

`setup.sh` creates a private `.env` file with random passwords. Open it:

```bash
nano .env
```

| Setting | What to enter |
|---|---|
| `SITE_DOMAIN` | The site's name, without `https://` |
| `SITE_TLS` | See "HTTPS certificate" below |
| `SMTP_USER`, `SMTP_PASS` | See "Email" below |
| `ADMIN_PASSWORD`, `GUARD_PASSWORD` | Keep the random ones or choose your own |

Then start it. The first start takes several minutes:

```bash
docker compose up -d --build
```

Check that `db`, `backend` and `web` are running:

```bash
docker compose ps
```

Open `https://` followed by your `SITE_DOMAIN`, and sign in as `admin` or
`guard` with the passwords from `.env`. The system starts again by itself when
the server restarts, provided Docker starts at boot (the default on Ubuntu).

## HTTPS certificate

| Your situation | `SITE_TLS` |
|---|---|
| The server can be reached from the internet on ports 80 and 443 | Leave empty. A free certificate is requested and renewed automatically |
| Campus network only | Put the ICT office's files in `certs/` and use `tls /certs/cert.pem /certs/key.pem` |
| Trying it out | `tls internal`. Every browser shows a security warning, so do not use this for students |

`cert.pem` must contain the full chain: the site's certificate followed by the
intermediate ones. After replacing the files, run
`docker compose restart web`.

## Email

**Campus mail server (best).** Ask the ICT office for its host, port and an
account, and put them in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS`.
If it accepts mail from your server without a login, leave the last two empty
and set `EMAIL_FROM`.

**Gmail (free).** Gmail limits how many emails an account can send in a day,
about 500 for a normal account, so activate large groups over several days.

1. Turn on 2-Step Verification for the Gmail account.
2. Create an App Password at <https://myaccount.google.com/apppasswords>.
3. Put the Gmail address in `SMTP_USER` and the App Password, without spaces,
   in `SMTP_PASS`.

The server must be allowed to connect out on port 587. After changing `.env`:

```bash
docker compose up -d
```

Send a test message:

```bash
docker compose exec backend npm run email:test -- someone@example.com
```

## Move the data from Neon

In Neon, click **Connect**, turn **Connection pooling** off and copy the address.
The script asks for it. It only reads from Neon, but replaces everything on the
campus server:

```bash
./scripts/import-database.sh
```

Photos are not in the database. Add them again from the admin page.

## Backups

This saves the database and photos in `backups/` and keeps 14 days:

```bash
./scripts/backup.sh
```

To run it every night at 02:00, open the schedule with `crontab -e` and add this
line with the real path:

```
0 2 * * * /home/USER/AASTU-gate/scripts/backup.sh >> /home/USER/gate-backup.log 2>&1
```

Copy `backups/` and `.env` to another machine regularly. A backup on the same
disk does not help if the disk fails.

To go back to a backup, give its name without the ending:

```bash
./scripts/restore.sh backups/2027-01-31_020000
```

## Update

```bash
./scripts/backup.sh && git pull && docker compose up -d --build
```

## When something is wrong

| Problem | What to do |
|---|---|
| The site does not open | `docker compose ps`, then `docker compose logs web --tail 50` |
| "Cannot reach server" | `docker compose logs backend --tail 50` |
| Students get no email | Send a test message as above. It prints the reason |
| The camera does not start | The page must open with `https://` and no security warning |
| "Too many attempts" for many students | Raise `ACTIVATION_LIMIT_PER_IP` in `.env`, then `docker compose up -d` |

**Never run `docker compose down -v`.** The `-v` deletes the database and photos.
