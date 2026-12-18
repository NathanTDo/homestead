module.exports = function (api) {
  api.cache(true);
  // Jest renders without NativeWind (className is ignored), because its JSX transform breaks
  // the JSX inside jest.mock factories in tests/setup.ts.
  if (process.env.NODE_ENV === 'test') return { presets: ['babel-preset-expo'] };
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  };
};
