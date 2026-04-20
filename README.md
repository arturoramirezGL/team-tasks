This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Local development (Docker PostgreSQL)

1. Copy environment defaults and set secrets (never commit `.env`):

   ```bash
   cp .env.example .env
   ```

   Edit `.env` so `POSTGRES_*` and `DATABASE_URL` stay consistent. If you change `POSTGRES_PUBLISH_PORT`, update `DATABASE_URL` to use the same host port.

2. Start PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

   Wait until the container is healthy (`docker compose ps`). The data directory is stored in the named volume `teamtasks_postgres_data`.

3. Apply the database schema:

   ```bash
   npm run db:migrate
   ```

4. Optional: load demo tasks (skipped if the `tasks` table is not empty):

   ```bash
   npm run db:seed
   ```

5. Run the app:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). The home page reads and writes tasks through `DATABASE_URL`.

### Database scripts

| Script            | Purpose                                      |
| ----------------- | -------------------------------------------- |
| `npm run db:generate` | Update SQL migrations after editing `db/schema.ts` |
| `npm run db:migrate`  | Apply pending migrations to the database   |
| `npm run db:studio`   | Open Drizzle Studio against `DATABASE_URL` |
| `npm run db:seed`     | Insert starter tasks when the table is empty |

End-to-end tests start `npm run dev`; ensure PostgreSQL is running and `.env` contains a working `DATABASE_URL` before `npm run test:e2e`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
