{
  "$schema": "./node_modules/nx/schemas/nx-schema.json",
  "namedInputs": {
    "default": ["{projectRoot}/**/*", "!{projectRoot}/dist/**/*", "{workspaceRoot}/package.json", "{workspaceRoot}/pnpm-lock.yaml", "{workspaceRoot}/pnpm-workspace.yaml", "{workspaceRoot}/*.config.*", "{workspaceRoot}/tsconfig*.json", "{workspaceRoot}/.node-version", "{workspaceRoot}/nx.json"]
  },
  "targetDefaults": {
    "bundle": {
      "cache": true, "inputs": ["default","^default",{"env":"NODE_ENV"}],
      "outputs": ["{projectRoot}/dist"], "dependsOn": ["^bundle"]
    }
  }
}
