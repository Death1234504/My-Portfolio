# Firebase setup

The browser app is currently a static HTML/JavaScript application. Firebase's modular browser SDK is loaded from Google's CDN in `js/firebase.js`; Firebase Admin and callable account provisioning use the Node 20 Cloud Functions package in `functions/`.

## Required project setup

1. In Firebase project `magaschool`, enable Email/Password in Authentication and create the Firestore database and Storage bucket.
2. Register a Web App Check app using reCAPTCHA v3. Put its **public site key** in the `firebase-app-check-site-key` meta tag in `index12.html`; do not put the reCAPTCHA secret in the client. Add the deployed host (and local development host, if used) to the App Check authorized domains. The site key is not configured in this checkout yet; do not rely on account-provisioning or central-notification callables until App Check is configured and deployed.
3. Create the first manager's account in Firebase Authentication. Do not copy its legacy password hash. Configure Application Default Credentials for a trusted admin environment, then from `functions/` run `npm install` and `npm run provision-first-manager -- --email=manager@example.com --display-name="School Manager" --school-id=SCH-...`. The script assigns the matching Auth claims and `users/{uid}` profile, creates/updates the cloud school identity, and prints a password-reset link. Deliver the link privately. Do not run this admin script on a public web server.
4. Cloud school records use `schools/{schoolId}/{storeName}/{recordId}`. Each class and student document must contain the matching `schoolId`; class documents must contain a `classId` matching their document ID; student documents must contain numeric `studentId` matching their document ID and a valid `classId`.
5. Install Firebase CLI and Node.js 20 on the deployment machine. From the project root, run `npm install` in `functions/`, then deploy with `firebase deploy --only functions,firestore:rules,storage`.
6. Configure Firebase Authentication authorized domains and apply the Storage/Firestore rules before putting real school data in the cloud.
7. Account provisioning is manager-only and enforces App Check. The callable verifies the manager's Auth claims and cloud school record, then verifies each submitted class/student document exists under that manager's school before creating teacher/parent accounts. It stores school membership in `users/{uid}` and returns a one-time password setup link. Deliver that link to the intended user through a trusted channel.
8. For the central administrator, create an account in Firebase Authentication and run `npm run provision-central-admin -- --email=admin@example.com --display-name="Central Admin" --admin-id=ADM-001` from `functions/` using trusted Application Default Credentials. Send the printed password-reset link privately. The script creates the `users/{uid}` profile and `central_admin` custom claim; never create a client-writable central-admin profile.

## Rules Emulator tests

The cross-school manager/teacher/parent access tests are in `firebase-tests/`.
Run `npm install` from that directory, then `npm test`. Tests use the Firestore Emulator and the `demo-megaschool` project; they do not contact production Firebase. They cover manager, teacher, and parent access across two schools, but cannot replace end-to-end testing against your configured Firebase Auth/App Check project.

## First migration of an existing school

1. Create the principal's Firebase Authentication account and `users/{uid}` profile with the same `schoolId` and the `system_manager` role. The supplied `provision-first-manager` script performs this trusted-server step.
2. Store that principal's Firebase email in the legacy account's `email` field (or use it as the legacy username). Firebase cannot and must not import the legacy PBKDF2 password hash.
3. On the principal's next sign-in, the app authenticates with Firebase. If the cloud school has not yet been marked `cloudMigratedAt`, it offers to download a local backup and then uploads the school-scoped records to `schools/{schoolId}/...`.
4. The migration marker is written only after the Firestore batches finish. Re-running it is safe for stable record IDs because documents are addressed by record ID below the immutable `schoolId`, never by school name.

## Central administration

- Central administration signs in with Firebase Email/Password; the local `centralAdmins` IndexedDB store is no longer an authentication source, and new installations do not create the insecure `admin` / `admin` account.
- Central-admin identity is represented by `users/{uid}` plus the matching Auth claim. Central notifications live in the root `adminNotifications` collection: only central admins may read and acknowledge them; only trusted Admin SDK code may create them.
- Central admins can read cloud school documents and school-scoped records, and update school-level permissions. These rules do not make un-migrated IndexedDB data available on other devices; each school must complete the documented migration first.
- School managers can request central notifications only through the App-Check-enforced `createCentralNotification` callable. Notification text and school identity are generated/validated on the server.

## Data location and access

- School records belong under `schools/{schoolId}/{storeName}/{recordId}`. Use the stable `schoolId`, not a mutable school name.
- Authentication profiles live at `users/{authUid}` and are writable only by trusted Cloud Functions / Firebase Admin.
- Do not upload local PBKDF2 password hashes from the legacy `accounts` object store.
- Firestore rules intentionally deny access to legacy `accounts` and `parentProfiles`. Central-admin profiles and school user profiles are stored in the protected `users/{uid}` collection.
- After a manager has migrated a school, IndexedDB is retained as that browser's offline cache and cloud writes are mirrored from the cache layer. The remaining legacy account screens still need a full Firebase-Auth-only UI conversion before local credential login can be removed.

The Firebase Web configuration is public client configuration, not an Admin SDK credential. Never add a service-account JSON file or private key to this repository.
