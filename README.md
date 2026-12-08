# Detector Inspector

A TypeScript application with an Express API and a CLI that reads the **Mark**
column from Wikipedia's Outdoor record table and generates a PNG chart.

## Installation

Install Node.js and Yarn. From the project directory, run:

```sh
yarn install
yarn prepare
```

`yarn prepare` configures the Husky Git hook to run linting, formatting checks,
and tests before each commit.

### VS Code with Yarn Plug'n'Play

After installing dependencies or adding a package, regenerate the editor SDKs:

```sh
yarn dlx @yarnpkg/sdks vscode
```

If VS Code still reports missing modules, open the Command Palette and run
**TypeScript: Select TypeScript Version** → **Use Workspace Version**, then run
**TypeScript: Restart TS Server**.

## Generate a Wikipedia chart

Run the TypeScript source directly with `ts-node`:

```sh
yarn chart "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"
```

The program fetches the English Wikipedia page, finds the Outdoor table in the
**Record progression** section, extracts only the **Mark** values in metres,
and saves a chart as `mark-values.png` in the current directory. The athlete,
date, and venue columns are not included in the chart.

You can specify a different output path as the second argument:

```sh
yarn chart "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" "output/high-jump.png"
```

The output directory is created if it does not exist. Only URLs in the
`https://en.wikipedia.org/wiki/...` format are supported. The program reports
an error if it cannot fetch the page or find the expected table and column.

## Run the Express API

Start the API in watch mode:

```sh
yarn dev
```

The API listens on port 3000 by default. Set the `PORT` environment variable to
use a different port. Check its status at:

```text
GET http://localhost:3000/health
```

To run the compiled JavaScript instead:

```sh
yarn build
yarn start
```
## Quality checks

```sh
yarn test                 # Run Jest
yarn test:coverage        # Run Jest and generate a coverage report
yarn lint                 # Run ESLint
yarn format               # Format files with Prettier
yarn format:check         # Check formatting
yarn build                # Type-check and compile into dist/
```

The behavior scenario is documented in `features/mark-chart.feature`; its
automated tests are in `tests/markChart.test.ts`.
