# Glarivo

Glarivo is a focused independent-site MVP with four public sections:

- Home
- Products
- Blog
- About

The project also contains an initial `/admin` interface for future product and blog maintenance.

## Technology

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Prisma ORM 7
- PostgreSQL

## Local development

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

The public catalog still uses demonstration data from `src/data`. Product maintenance under `/admin/products` is PostgreSQL-backed with create/edit Server Actions, ordered images, pricing tiers, attributes, specifications, category, and product details. `/admin` requires an active `ADMIN` account. Blog persistence and the public-catalog database switch remain separate follow-up work.

## Quality checks

```powershell
npm run lint
npm run typecheck
npm run build
```

## Database

Update `DATABASE_URL` in `.env.local`, then run:

```powershell
npm run db:generate
npm run db:migrate -- --name init
```

Do not commit `.env.local`, production secrets, local uploads, or database backups.

## Admin access

Set a cryptographically random `SESSION_SECRET` of at least 32 bytes. Create or rotate an administrator from a trusted server terminal; the password is read from a temporary environment variable and is never printed:

```powershell
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_NAME = "Glarivo Administrator"
$secureAdminPassword = Read-Host "Admin password" -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $secureAdminPassword).Password
npm run admin:create
Remove-Item Env:ADMIN_PASSWORD
```

The password must be at least 12 characters and contain uppercase, lowercase, numeric, and special characters. Creating an existing email rotates its password and invalidates its prior sessions. Open `/admin/login` to sign in. Five failed attempts lock the account for 15 minutes.

## R2 image storage

Product and blog images can be uploaded to the private `glarivoglass-media` bucket through the
server-side S3-compatible client in `src/lib/r2.ts`. Public reads use the custom hostname
`https://media.glarivoglass.com`; R2 credentials must never be exposed to browser code.

Add the five `R2_*` values from `.env.example` to the local and production environment, then run
the read/write smoke test:

```powershell
npm run r2:smoke
```

The smoke test uploads two versioned WebP files, verifies them through both the R2 API and the
public media hostname, and prints only their public URLs. It does not update the database.

## Case study image galleries

Each of the existing 20 case chapters can now contain up to 100 images. The chapter editor
supports selecting many files at once, shows upload progress, and retains successful uploads
when another file fails. Retry only failed files without uploading successful ones again.
Each image may be up to 12 MB and uses the existing R2 image conversion/upload endpoint.

Images can be reordered, removed, enlarged, and given individual alt text and captions.
Legacy `section.image` and imported `section.gallery` content remain readable; the editor and
article combine `image`, `images`, and `gallery` in that order without dropping any entries.
Editing the gallery saves the combined ordered images in `section.images` and clears the aliases.
The 100-image limit applies to the combined chapter total. No database migration is required, and removing an image does not
delete the stored R2 object. Uploads are separate requests; saving the case sends image URLs and
text, not the image files themselves.

The public case page and saved admin preview share the Guoyao article template. Image galleries
show full images in two columns on desktop and one on mobile, with lazy loading and an enlarge
preview. Existing single-image chapters stay full width.

## Case study videos

The case editor includes an optional **Project video** block above the chapters and an optional
**Chapter video** in each chapter. Imported `section.video` stays in its chapter; if its title is
missing, the chapter title is used. Upload an MP4
or WebM file (up to 50 MB), or enter a direct `.mp4` / `.webm` URL. Add a title, optional description,
and optional poster image URL. Use MP4 with H.264 for broad browser compatibility; files are
stored as supplied without transcoding. Video platform page URLs are not supported.

Video metadata is saved in the existing `CaseStudy.content` JSON. Existing cases without video
need no migration. Saved draft previews and public case pages use the same player with controls
and inline mobile playback; videos do not autoplay. Removing a video detaches it from the case
when saved and does not delete the uploaded object.

Unsupported content fields are rejected instead of silently removed. After upgrading the editor,
already-open older forms must be reloaded before saving, so they cannot overwrite stored galleries
or chapter videos that the older editor did not recognize.

Uploads use the configured `R2_*` bucket and public URL. The Guoyao Nginx example allows `55m`
request bodies for the 50 MB file plus multipart overhead; apply an equivalent limit in the
actual Guoyao reverse proxy when deploying. Changing the example does not update a running server.

Run `npx tsx --test tests/case-study-content.test.ts tests/case-study-video-upload.test.ts`
alongside the normal quality checks when changing this feature.

## Documentation

- `docs/GLARIVO_MVP_BUILD_AND_DEPLOY_GUIDE.md`
- `docs/GLARIVO_SERVER_ENVIRONMENT_INSTALLATION_INSTRUCTIONS.md`

## Admin mailbox

Open **Admin → Mailbox** at `/admin/email`. The inbox, sent folder and inquiry reply form share one conversation history. **Connections** verifies and saves incoming and outgoing logins separately.

- For mail forwarded to QQ, choose **Incoming (IMAP) → QQ Mail** and enter the destination QQ address and its client authorization code. Keep `MAILBOX_ADDRESS` set to the business address (default `sales@guoyaometal.com`). In a shared inbox, sync imports mail addressed to the business address and identifiable customer replies to messages sent from this admin. Matching uses the message's reply headers and participants. A dedicated IMAP login matching the business address imports its inbox. Initial sync covers the last 90 days and reads provider folders in read-only mode.
- To send directly from a personal QQ mailbox, select **Outgoing (SMTP) → QQ Mail** and verify its full QQ address and client authorization code. The composer shows the sending address. Reconnect an older QQ SMTP configuration to select this behavior. To send as the business address, select a service authorized for that sender, such as SMTP2GO or Tencent Business Mail. Saved connections use authenticated encryption with `MAILBOX_ENCRYPTION_KEY` or the existing session secret. Keep the key stable across restarts and replicas.
- The site can also use the protected environment variables in `.env.example`. A saved login overrides the environment for that channel. Removing it restores the environment configuration when available. For custom hosts, configure the host and port on the server. SMTP and IMAP require TLS.
- The mailbox checks for incoming mail while the page is open. **Sync mail** also imports in batches and resumes from the last saved position. The **Sent** folder includes provider-accepted messages and flags rejected or uncertain attempts. SMTP acceptance is the last status available from this interface. An explicitly uncertain attempt should be reconciled with the mail provider before another send.
- In new messages and replies, use the formatting toolbar or paste a screenshot where it belongs in the text. PNG, JPEG, GIF and WebP images travel inside the email. Inline images and ordinary attachments share a limit of 10 files and 10 MiB per message. Closing the composer keeps the draft in the tab. Reloading the page restores the text and formatting and asks you to reselect any files.

For a release, install the lockfile dependencies, run `npm run db:generate`, and apply pending migrations with `npm run db:deploy` against the intended database before starting the new build. The mailbox migrations are `20261130090000_admin_mailbox` and `20261201090000_mailbox_rich_content`. Back up mailbox data together with the encryption secret. Private message attachments are stored in PostgreSQL.
