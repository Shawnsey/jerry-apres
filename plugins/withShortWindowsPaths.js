// Windows caps paths at 260 characters and the native (C++) build goes well past
// it from an ordinary project folder. This keeps the CMake build folders short
// and lets CMake hash long object names. It does nothing on macOS or Linux.
const { withProjectBuildGradle } = require('expo/config-plugins');

const MARK = '// short-windows-paths';
const BLOCK = `${MARK}
if (System.getProperty('os.name').startsWith('Windows')) {
  subprojects { p ->
    ['com.android.application', 'com.android.library'].each { id ->
      p.plugins.withId(id) {
        p.android.externalNativeBuild.cmake.buildStagingDirectory = new File(System.getProperty('user.home'), ".cxx-ja/\${p.name}")
        p.android.defaultConfig.externalNativeBuild.cmake.arguments '-DCMAKE_OBJECT_PATH_MAX=250'
      }
    }
  }
}
`;

const addBlock = (gradle) => {
  if (gradle.includes(MARK)) return gradle;
  // Before the plugins, so the hook is in place before any module is evaluated.
  const at = gradle.indexOf('apply plugin:');
  if (at < 0) throw new Error('withShortWindowsPaths: no "apply plugin:" line in android/build.gradle');
  return `${gradle.slice(0, at)}${BLOCK}\n${gradle.slice(at)}`;
};

module.exports = (config) =>
  withProjectBuildGradle(config, (c) => {
    c.modResults.contents = addBlock(c.modResults.contents);
    return c;
  });
module.exports.addBlock = addBlock;
