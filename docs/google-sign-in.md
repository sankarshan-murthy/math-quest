# Turning on Google sign-in (parent accounts, beta)

The app code is ready. Firebase needs three switches, all in the [Firebase console](https://console.firebase.google.com/project/mathquest-58f4b) for project `mathquest-58f4b`:

1. **Authentication → Get started → Sign-in method → Google → Enable.** Pick a support email and save.
2. **Authentication → Settings → Authorized domains → Add domain:** `sankarshan-murthy.github.io`
3. **Firestore Database → Rules:** keep the existing `families` rule and add these two blocks inside `match /databases/{database}/documents { … }`, then Publish:

```
    // each parent's family progress; only that parent can read or write it
    match /accounts/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    // one-time sign-in handoff from Safari to the iPhone/iPad app (deleted when used)
    match /handoff/{code} {
      allow create: if request.auth != null && code.size() >= 24;
      allow get, delete: if code.size() >= 24;
    }
```

## How it works

- **Website:** "Sign in with Google" opens Google's sign-in popup (Firebase Auth).
- **iPhone/iPad app:** Google blocks sign-in inside apps' web views, so the app opens the website in Safari with a one-time code. The parent signs in there, the page leaves the session under that code for up to 10 minutes, and the app picks it up and deletes it.
- After sign-in, all kid profiles on the device are merged into the parent's account (`accounts/{uid}` in Firestore), the same way the family link merges devices. Signing in on another device brings them there. Signing out keeps the progress on the device.
- Without signing in, nothing changes: progress stays on the device, and the family link still works.

## Before an App Store release

Apple's guideline 4.8 asks apps that offer Google sign-in to also offer Sign in with Apple (or another privacy-focused login). TestFlight testing is fine as is; add Sign in with Apple before submitting to the App Store.
