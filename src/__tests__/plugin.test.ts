const { addBlock } = require('../../plugins/withShortWindowsPaths');

test('the Windows path fix goes in once, ahead of the Gradle plugins', () => {
  const gradle = 'allprojects {}\n\napply plugin: "expo-root-project"\n';
  const out: string = addBlock(gradle);
  expect(out.indexOf('buildStagingDirectory')).toBeLessThan(out.indexOf('apply plugin:'));
  expect(out).toContain('${p.name}');
  expect(addBlock(out)).toBe(out);
  expect(() => addBlock('nothing here')).toThrow();
});
