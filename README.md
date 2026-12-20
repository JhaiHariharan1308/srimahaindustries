# Sri Maha Industries website

Catalogue, machine finder, comparison, enquiry cart and staff admin panel. Built with Next.js and a SQLite database. Needs Node.js 24.

## Run it

```bash
npm install
npm run dev      # development, http://localhost:3000
npm run build    # check and build for the public site
npm start        # run the built site
```

On a new database the user name is `admin` and the setup password is in `data/setup-password`. The first sign-in asks for a new password.

## Settings for the server

All are optional on your own computer. Set them on the hosting server.

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The public address, for example `https://www.example.com`. Used in the sitemap, Google data and shared links. Set it before `npm run build`. |
| `DATA_DIR` | Folder for the database and uploads. Defaults to `data` in this project. |
| `ADMIN_SETUP_PASSWORD` | Password for the first admin account. If it is missing, a random one is written to `setup-password` in the data folder. |
| `ADMIN_SESSION_SECRET` | Long random text that signs staff sessions. If it is missing, one is created in the data folder. |

## Accounts

Everyone signs in at `/login`. The account decides which page opens:

- **Admin** (user name `admin`): the admin panel at `/admin`.
- **Customer** (mobile number): `/account`, with their own enquiries and status. Customers make their own account.

Admins can reset a customer's password in the Customers tab. Enquiries can also be sent without an account.

## On Vercel

Vercel has no permanent disk, so accounts, the admin panel and saved enquiries need an online database. Until one is connected, the site shows the built-in catalogue and enquiries open in WhatsApp.

1. In the Vercel project, open **Storage** and add **Turso**. This sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Choose the Mumbai region if it is offered.
2. In **Storage**, add **Blob** with public access, for photos and videos. This sets `BLOB_READ_WRITE_TOKEN`.
3. In **Settings, Environment Variables**, add `ADMIN_SETUP_PASSWORD` with a strong password.
4. Redeploy. The first visit fills the database with the catalogue. Sign in as `admin` and choose a new password.

## Your data

Everything that changes lives in the data folder: the database (`srimaha.db`, `srimaha.db-wal`, `srimaha.db-shm`), uploaded photos and videos (`uploads`) and `session-secret`.

- **Back up the whole folder**, with the site stopped. `srimaha.db` alone can miss recent changes, because the newest ones are in the `-wal` file.
- **Host on a server with a permanent disk.** Services that reset their disk, such as Vercel, would lose enquiries and uploads.
- Run one copy of the site at a time when the database is a file.
- Sign-in and enquiry limits use the visitor's address from the `x-forwarded-for` header. Put the site behind a proxy that sets this header.

## Rules worth knowing

- Prices are before GST. GST is worked out for each machine line and rounded to the rupee.
- Enquiry prices always come from the database, never from the visitor's browser.
- A machine without a price shows "Price on request" and is left out of totals.
- Deleting a machine that is in a past enquiry hides it, so the enquiry stays complete.
- "Best sellers" appears on the home page only when at least three machines are in Confirmed or Completed enquiries.
