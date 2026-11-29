set -eu
manager=$(node -p 'require("./package.json").packageManager.split("+")[0]')
npm exec --yes --package="$manager" -- sh -ec 'pnpm install --frozen-lockfile && pnpm run build-packages'
