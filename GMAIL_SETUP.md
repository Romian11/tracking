# Gmail sync setup for private use

The Android app uses Google authorization and Gmail read-only access to scan the last 7 days on the first sync. Later syncs start two days before the last successful sync and skip emails already attached to transactions. This catches up after longer gaps while allowing for delayed messages. The app processes matching alerts locally. The permission grants mailbox-wide read access even though the sync queries a narrower set of messages. Disconnect revokes access; previously imported transactions remain.

## Google Cloud configuration

1. Create or select a Google Cloud project and enable the Gmail API.
2. Configure the OAuth consent screen for your account. Add the `https://www.googleapis.com/auth/gmail.readonly` scope and, if the app is in testing, add your Gmail account as a test user. Google may display an unverified-app warning because this is a restricted scope.
3. Create an **Android** OAuth client using the application ID and SHA-1 certificate fingerprint of the installed build. The debug application ID is `com.fintrack.app.debug`; the release ID is `com.fintrack.app`. Each signing certificate/application ID combination needs a matching client.
4. To obtain the fingerprint for the debug signing certificate, run `cd android` and `gradlew.bat signingReport`, then find the `debug` variant's SHA-1. Do not share keystore passwords or private keys.
5. Build the web app and copy it into Android with `npm run build` and `npx cap copy android`, then build/install the Android debug app. Tap **Connect / Sync** and grant access to the Gmail account receiving HDFC alerts.

The current query looks for the phrase `UPI transaction reference` and the parser supports the supplied HDFC email format. Other formats may be skipped. Sync is manual; there is no background email sync yet. Emails are treated as untrusted content and the sender has not yet been authenticated against a verified HDFC sender list. Review imported transactions, especially unexpected alerts.

Google documents [Android authorization](https://developer.android.com/identity/authorization), [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes) and [restricted-scope requirements](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification).
