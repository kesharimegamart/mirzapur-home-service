# Mobile notifications — deployment pending
Admin and customer can opt in from their account settings. The device binding is private, server-side, and one account per browser. Existing Operations > Customer notice publishes a generic push whenever a new or changed enabled notice is saved. No personal information is shown on the lock screen. A new customer must enable notifications after registration before receiving customer pushes. The local enable confirmation tests browser display only; use Send Test Notification for actual remote FCM delivery.

Cloud Shell, authenticated as an authorized project deployer:

```sh
 git clone https://github.com/kesharimegamart/mirzapur-home-service.git mhs-push
 cd mhs-push
 npx --yes firebase-tools@14 deploy --project mirzapur-home-service --config firebase.placement.json --only functions:free-placement:mhsPushDevice,functions:free-placement:mhsPushNewCustomer,functions:free-placement:mhsPushPayment,functions:free-placement:mhsPushPlanDelivery,functions:free-placement:mhsPushSingleDelivery,functions:free-placement:mhsPushShopping,functions:free-placement:mhsPushShopOrder,functions:free-placement:mhsPushWithdrawal,functions:free-placement:mhsPushNotice
```

Install function dependencies before deployment if required: npm --prefix mhs-functions install. Check FCM Registration API and API-key allowlist; keep existing restrictions. Existing Functions service identity needs Firestore, FCM send and App Check token verification permissions. Test on separate admin and customer browser profiles, including closed tabs, account switching, logout, denied notification permission and Operations notice. Firestore Rules unchanged; privatePushDevices is covered by existing default deny. FCM delivery best-effort; Cloud Functions and Firestore usage may incur costs. Foreground local display is wired on home, admin, login and notification settings pages; background FCM native click opens the relevant account page. Do not publish a test notice to all customers without permission.
