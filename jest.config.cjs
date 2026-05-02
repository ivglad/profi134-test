const baseTransform = {
  '^.+\\.ts$': [
    'ts-jest',
    {
      tsconfig: '<rootDir>/tsconfig.jest.json',
    },
  ],
};

/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'node',
  moduleFileExtensions: ['ts', 'js', 'json'],
  projects: [
    {
      displayName: 'unit',
      testMatch: ['<rootDir>/services/**/test/**/*.unit-spec.ts'],
      transform: baseTransform,
    },
    {
      displayName: 'integration',
      testMatch: ['<rootDir>/services/**/test/**/*.integration-spec.ts'],
      transform: baseTransform,
    },
    {
      displayName: 'e2e',
      testMatch: ['<rootDir>/services/**/test/**/*.e2e-spec.ts'],
      transform: baseTransform,
    },
  ],
};

module.exports = config;
