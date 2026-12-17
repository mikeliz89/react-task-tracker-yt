# Superadmin online users

The online users page is protected by the Firebase Authentication custom claim
`superadmin: true`. The browser does not grant admin access based on an email,
profile field, or client-side setting.

## Grant the claim

Run this with the Firebase Admin SDK in a trusted environment that is already
authenticated to the production Firebase project. The requested superadmin
account UID is `2R6C4xudIrgZGtSQvwBYW4sbfZH2`:

```js
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

initializeApp({ credential: applicationDefault() });
const auth = getAuth();
const uid = '2R6C4xudIrgZGtSQvwBYW4sbfZH2';

(async () => {
  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, {
    ...user.customClaims,
    superadmin: true
  });
})();
```

The claim is refreshed when the user signs in. To remove the access, set the
same claim to `false` or remove it while preserving any other custom claims.

## Deploy the Realtime Database rules

Deploy `database.rules.json` to the same Firebase project as the app:

```sh
firebase deploy --only database
```

Each signed-in user can write only their own connection records. Only a token
with the `superadmin` claim can read the complete online user list.
