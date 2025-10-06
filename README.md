# dt-smartmapper-beta

## Pre-requsites:

(0. install Git if you dont have it already, NPM needs some repos)
1. Install NodeJs (version 8+) + NPM
2. Install Cordova framework with `npm install -g cordova`
2. Install Ionic framework with `npm install -g ionic`
3. Clone this repo, and run `npm install --unsafe-perm` in the root.
4. Install Android Studio. Start it, and install SDK (Android 7.0.0).
5. Add `ANDROID_HOME` system variable, its value should be the Android SDK's path. (C:\Users\<YourUserName>\AppData\Local\Android\Sdk)
6. Add `C:\Users\<YourUserName>\AppData\Local\Android\Sdk\platform-tools` to `Path` env. var.

## Run the app on a real device:

1. Run `adb start-server`
2. Connect an Android phone with USB (with enabled developer options, and USB tracking)
3. Check `adb devices`: You should see at least one ID in the attached devices list.
4. Cd to repository's root
5. Run `ionic cordova platform add android@7.0.0`
6. Run `ionic cordova run android -c -l`. This will start the app automatically on the device.

(7. optional: You can watch the (error)logs on Chrome browser using the chrome://inspect address and select the proper device.)
