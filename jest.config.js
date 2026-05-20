import { createDefaultPreset } from "ts-jest";

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
export default {
  testEnvironment: "jsdom", // Use jsdom for browser-like environment since we're dealing with Blobs and FileReaders
  setupFilesAfterEnv: ["<rootDir>/src/jest.setup.ts"],
  transform: {
    ...tsJestTransformCfg,
  },
  testMatch: ["**/__tests__/**/*.ts", "**/?(*.)+(spec|test).[jt]s?(x)"]
};