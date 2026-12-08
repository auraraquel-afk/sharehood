module.exports = {
  preset: 'jest-expo',
  setupFiles: ['./jest.setup.js'],
  moduleNameMapper: {
    '^expo-constants$': '<rootDir>/__mocks__/expo-constants.js',
    '^expo-image-picker$': '<rootDir>/__mocks__/expo-image-picker.js',
  },
};
