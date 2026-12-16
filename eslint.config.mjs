import tseslint from "typescript-eslint";

// Test code imports through path aliases (@src/*, @test/*), #-subpath imports
// (#test/env, and #client/* / #requests/* inside @school/api-client) or a
// workspace package name, never a relative path. Application code is not
// linted here.
export default tseslint.config({
  files: ["apps/api/test/**/*.{ts,mts}", "packages/api-client/src/**/*.ts"],
  languageOptions: { parser: tseslint.parser },
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            regex: "^\\.{1,2}/",
            message: "Use a path alias (@src/*, @test/*), a #-subpath import or a workspace package name.",
          },
        ],
      },
    ],
  },
});
