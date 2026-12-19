// The database tests run in plain Node, not the React Native preset the app tests use.
module.exports = { rootDir: '.', testEnvironment: 'node', testTimeout: 30000 };
