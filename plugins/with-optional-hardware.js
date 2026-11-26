// The camera (profile and SOS photos) is optional: declare it so Google Play keeps the app available
// on devices without a camera, as it was before version 1.2.
const { withAndroidManifest } = require('expo/config-plugins');

const OPTIONAL = ['android.hardware.camera', 'android.hardware.camera.autofocus', 'android.hardware.fingerprint'];

module.exports = function withOptionalHardware(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const features = (manifest['uses-feature'] = manifest['uses-feature'] || []);
    for (const name of OPTIONAL) {
      const existing = features.find((f) => f.$['android:name'] === name);
      if (existing) existing.$['android:required'] = 'false';
      else features.push({ $: { 'android:name': name, 'android:required': 'false' } });
    }
    return cfg;
  });
};
