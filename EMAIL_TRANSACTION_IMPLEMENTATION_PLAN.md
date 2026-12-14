# HDFC email transaction import: implementation plan

## Goal and scope

Import HDFC UPI transaction alerts from Gmail on Android and combine them with SMS alerts without double counting. The app is for private use, the registered HDFC alerts go to Gmail, and the initial scan will cover 30 days. Start with on-device processing, explicit Gmail connection and manual sync. Support existing SMS workflows and transactions. Do not assume all alert formats or email providers are supported by the first release.

HDFC has announced that UPI SMS alerts for transactions of ₹500 or less will stop from 1 January 2027, while email alerts continue ([report](https://indianexpress.com/article/business/banking-and-finance/banks-stop-sms-alerts-transactions-up-to-rs-500-10995429/)). Match all amounts, not only amounts above a threshold.

## 1. Establish representative fixtures

- Turn the supplied email and SMS examples into redacted test fixtures, including the email's `UPI transaction reference no.:` and the SMS's `Ref` fields.
- Obtain a redacted email/SMS pair for the same transaction to verify that references and account suffixes actually agree. Add examples for credits, other SMS formats, repeated alerts, refunds and HTML emails as available; unsupported formats must be skipped, not guessed.
- Record source message receipt time separately from the transaction date. Both supplied formats contain a date but no transaction time; the receipt timestamp is an estimate only.

## 2. Normalize alert data and parse HDFC formats

- Add a typed `TransactionCandidate` and alert provenance in `types.ts`. Include amount in integer paise for matching, direction, bank, account suffix, UPI reference, merchant, transaction date, optional exact transaction time, receipt time and precision, channel and stable source ID. Preserve the existing transaction `source` meaning (`UPI`, `Bank`, or `Cash`); do not overload it with email/SMS.
- Add an HDFC email parser in `services/` and extend `services/smsParser.ts` to extract reference and account suffix while maintaining existing SMS coverage. Handle text/plain and HTML safely, whitespace, masked VPAs and explicit date formats. Parse the user's sample into ₹200 debit, account suffix 2229, merchant THE FIT FOOD, 9 December 2026 and reference 222456752077.
- Reject OTPs, failed or pending transactions, mandates and non-transaction emails; avoid executing email HTML or fetching remote content. Do not infer sender authenticity from the From header alone. Treat unknown or insufficiently parsed templates as unimported, with a count for review.
- Use Gmail's provider receipt timestamp for email arrival and the Android SMS provider timestamp for SMS arrival. Never silently treat receipt time as exact payment time. Keep the existing `timestamp` for compatibility, but add explicit transaction-date and time-precision metadata and update date-based displays/calculations to avoid timezone or date shifts. If only a date is known, use a documented local-date convention and display the time as estimated.

## 3. Build a shared deduplication pipeline

- Replace the duplicated real-time SMS and inbox-scan transaction creation paths in `App.tsx` with one ingestion service used by SMS and email. The current signature hashes SMS text and cannot match differently worded email alerts.
- First make source ingestion idempotent: Gmail account identity plus message ID for emails; use a stable SMS provider ID where available, or retain a backward-compatible fingerprint. Avoid relying solely on message body hashes to decide that two separate payments are identical.
- Then match candidates across channels. Auto-link only a unique matching bank/UPI reference with compatible amount, direction and available account suffix. Check reference namespace/bank and account context; a conflict or multiple matches requires review. Do not auto-merge based only on amount and time.
- Without a shared reference, present possible matches based on compatible amount, direction, date, account and merchant, with delivery-time proximity as secondary evidence. Default to keeping ambiguous payments separate; allow the user to link, reject and undo a link. Persist rejection decisions so they are not repeatedly proposed.
- Attach provenance to the existing transaction without overwriting user edits, category, exclusion or other choices. Linking must not issue a second transaction notification or budget alert. Ensure same-batch and concurrent ingestion, repeat scans, and either arrival order produce one result. Keep refunds/reversals separate from the original transaction.

## 4. Add Gmail access and sync

- Create a Google Cloud project, enable Gmail API, configure OAuth consent and an Android OAuth client for the application ID and signing certificate. Debug (`com.fintrack.app.debug`) and release application IDs/signing fingerprints may need separate client registrations.
- Implement a native Capacitor plugin using Google's Android authorization API and a connect/disconnect flow. Request `gmail.readonly` only; it permits reading the mailbox, even if the app searches only HDFC mail. Keep tokens out of WebView localStorage, logs and source control. Make authenticated API calls on device; don't put client secrets in the APK. Explicitly handle denied access, expired authorization and disconnected accounts.
- Search by verified sender addresses and suitable date ranges, paginate `messages.list`, and fetch matching messages using `messages.get`. Parse MIME parts and base64url content; handle attachments only if required by verified formats. Persist account-scoped message IDs and sync progress only after ingestion succeeds. Avoid modifying read state, labels or mail.
- Begin with a 30-day historical scan, then manual and foreground incremental sync. Use an overlapping date window with source-ID deduplication, or Gmail history with recovery for expired history IDs. Surface errors and last successful sync. Do not rely on Gmail push for a purely on-device design: Gmail push uses Cloud Pub/Sub and server infrastructure ([push guide](https://developers.google.com/workspace/gmail/api/guides/push)).
- Check `capacitor.config.ts` plugin inclusion and Android configuration during integration. The current `includePlugins: []` needs evaluation for the new and existing plugins; verify actual behavior on a device rather than assuming registration.

## 5. Storage, migration and privacy

- Version the stored data and introduce an idempotent, non-destructive migration. Preserve existing IDs, categories, signatures, flags and raw SMS. Reparse retained SMS to enrich old records when safe; do not merge old records automatically without sufficient evidence. Roll back cleanly on migration failure.
- Keep only parsed fields, provenance and the minimum source data needed for review; do not store entire email bodies by default. Provide disconnect/revoke and a clear choice for deleting imported email metadata and transactions. Avoid logging message bodies, tokens, UPI IDs and references.
- Review Android backup behavior and local storage security before persisting sensitive provenance. Existing data already resides in WebView localStorage; do not claim encryption or full offline operation without implementing and verifying them.
- `gmail.readonly` is a restricted scope. Personal/testing exceptions may apply; public distribution requires checking permitted use, verification and possibly security assessment requirements. Gmail filtering is not a narrower OAuth permission. Confirm the intended distribution before treating approval as guaranteed ([scope guide](https://developers.google.com/workspace/gmail/api/auth/scopes), [Google policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)).

## 6. Interface and verification

- In Manage, add Gmail connection status, connect/disconnect, sync, last successful sync, progress and actionable errors. Show imported, linked, skipped and review counts. Add a possible-duplicates review interface with link, keep separate and undo actions; label estimated times.
- Add meaningful automated parser, matcher and migration tests. Cover the supplied examples, matching references, mismatched amount/account/direction, missing references, two identical-value payments, same-batch duplicates, either arrival order, repeated imports, delayed email, date boundaries, refunds and preservation of user edits. Add a test runner since none is currently configured.
- Run `npm run build`, `npx tsc --noEmit` and the new tests. Verify Android sign-in, permission denial, first and repeat sync, account switching, offline/retry, disconnect and the end-to-end SMS/email match on a device. Confirm notifications and budgets count a linked transaction once.

## Delivery sequence and decisions

1. Parser fixtures, normalized model and matcher with tests; no Gmail credentials needed.
2. Shared SMS ingestion and migration, verified against existing data.
3. Gmail authorization and manual sync for one account, followed by review UI and on-device validation.
4. Optional background sync and other providers after the core flow is reliable.

The confirmed configuration is private use with Gmail and a 30-day initial lookback. OAuth setup and device testing require a Google Cloud project and an Android device/account. Do not promise automatic background delivery until that separate capability is implemented and tested.
