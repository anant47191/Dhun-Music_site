// Firebase login is included only when android/app/google-services.json exists.
// Without it the app still builds and works (music + downloads), just without login.
const fs = require('fs');
const path = require('path');
const hasFirebase = fs.existsSync(path.join(__dirname, 'android', 'app', 'google-services.json'));

module.exports = {
  appId: 'com.anant.dhun',
  appName: 'Dhun By Anant',
  webDir: 'www',
  server: { androidScheme: 'https' },
  android: { allowMixedContent: true },
  ...(hasFirebase ? {} : { includePlugins: [] }),
  plugins: {
    FirebaseAuthentication: { skipNativeAuth: true, providers: ['google.com'] },
  },
};
