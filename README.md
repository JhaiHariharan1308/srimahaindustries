# Sri Maha Industries website

Catalogue, machine finder, comparison, enquiry cart and staff admin panel. Built with Next.js and a SQLite database. Needs Node.js 24.

## Run it

```bash
npm install
npm run dev      # development, http://localhost:3000
npm run build    # check and build for the public site
npm start        # run the built site
```

The admin panel is at `/admin`. On a new database the user name is `admin` and the setup password is in `data/setup-password`. The first sign-in asks for a new password.

## Settings for the server

All are optional on your own computer. Set them on the hosting server.

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The public address, for example `https://www.example.com`. Used in the sitemap, Google data and shared links. Set it before `npm run build`. |
| `DATA_DIR` | Folder for the database and uploads. Defaults to `data` in this project. |
| `ADMIN_SETUP_PASSWORD` | Password for the first admin account. If it is missing, a random one is written to `setup-password` in the data folder. |
| `ADMIN_SESSION_SECRET` | Long random text that signs staff sessions. If it is missing, one is created in the data folder. |

## On Vercel

Vercel has no permanent disk, so the site runs there in catalogue mode: every page works from the built-in catalogue, enquiries open in WhatsApp, and the admin panel is off. To change machines or prices, edit `src/lib/seed.ts` and push. Any host with a disk and `DATA_DIR` set gets the full site.

## Your data

Everything that changes lives in the data folder: the database (`srimaha.db`, `srimaha.db-wal`, `srimaha.db-shm`), uploaded photos and videos (`uploads`) and `session-secret`.

- **Back up the whole folder**, with the site stopped. `srimaha.db` alone can miss recent changes, because the newest ones are in the `-wal` file.
- **Host on a server with a permanent disk.** Services that reset their disk, such as Vercel, would lose enquiries and uploads.
- Run one copy of the site at a time. Sign-in and enquiry limits are kept in memory.
- Those limits use the visitor's address from the `x-forwarded-for` header. Put the site behind a proxy that sets this header.

## Rules worth knowing

- Prices are before GST. GST is worked out for each machine line and rounded to the rupee.
- Enquiry prices always come from the database, never from the visitor's browser.
- A machine without a price shows "Price on request" and is left out of totals.
- Deleting a machine that is in a past enquiry hides it, so the enquiry stays complete.
- "Best sellers" appears on the home page only when at least three machines are in Confirmed or Completed enquiries.
