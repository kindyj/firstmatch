import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const PLACEHOLDER_NAMES = [
  'data',
  'info',
  'temp',
  'result',
  'utils',
  'manager',
  'process',
  'handle',
];

/** What only an implementation behind an interface may touch: by global name, by module, by syntax. */
const NETWORK = {
  message: 'Call the server through client/src/api/.',
  globals: ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'],
  modules: [
    'expo/fetch',
    'undici',
    ...bothSpellings('http', 'https', 'http2', 'net', 'tls', 'dgram'),
  ],
};
const CLOCK = {
  message: 'Take the time from the Clock port.',
  globals: ['performance'],
  modules: bothSpellings('perf_hooks'),
  // `Date` itself is allowed, to make a date from a given instant.
  properties: [
    { object: 'Date', property: 'now' },
    ...onGlobalObjects('Date'),
    { object: 'process', property: 'uptime' },
  ],
  syntax: [
    "NewExpression[callee.name='Date'][arguments.length=0]",
    "CallExpression[callee.name='Date']",
    ":matches(ClassDeclaration, ClassExpression)[superClass.name='Date']",
    // With no argument it formats the current time.
    "CallExpression[arguments.length=0][callee.property.name=/^(format|formatToParts)$/][callee.object.callee.object.name='Intl'][callee.object.callee.property.name='DateTimeFormat']",
  ],
};
const CONSOLE = {
  message: 'The client writes nothing to the console.',
  globals: ['console'],
  modules: bothSpellings('console'),
};
// Hermes, which runs the app on the iPhone, has no such function, and the app ends when one is
// called. The types, Node and every browser do have it, so nothing else here reports it.
const MISSING_ON_IPHONE = {
  message: 'The iPhone has no toSorted. Sort a copy: [...list].sort(compare).',
  syntax: [
    "MemberExpression:matches([property.name='toSorted'], [property.value='toSorted'])",
    "ObjectPattern > Property[key.name='toSorted']",
  ],
};
const DATABASE = {
  message: 'Take the Database port instead.',
  modules: ['node:sqlite'],
  // The driver and the database inside this process, by name and by every path in them.
  module_patterns: ['^pg(?![-\\w])', '^@electric-sql/pglite(?![-\\w])'],
};

const UNTRACEABLE_IMPORTS = [
  {
    selector: "ImportExpression[source.type!='Literal']",
    message: 'Write the path as a plain string, so that the import rules can read it.',
  },
  {
    selector: 'Identifier[name=/^(createRequire|getBuiltinModule)$/]',
    message: 'Use import, so that the import rules can read the path.',
  },
  ...[
    'MemberExpression[property.value=/^(createRequire|getBuiltinModule)$/]',
    "MemberExpression[object.name='module']:matches([property.name='require'], [property.value='require'])",
  ].map((selector) => ({
    selector,
    message: 'Use import, so that the import rules can read the path.',
  })),
];

// A non-null mark or a cast hides a global object's name from the rules on what is taken from it.
const WRAPPER =
  ':matches(TSNonNullExpression, TSAsExpression, TSSatisfiesExpression, TSTypeAssertion)';
const GLOBAL_NAMES = '/^(globalThis|window|self|global)$/';
// What is cast, through up to two casts around it. A global passed to a call inside one is not it.
const OF_GLOBAL = `:matches(${[
  'expression',
  'expression.expression',
  'expression.expression.expression',
]
  .map((path) => `[${path}.name=${GLOBAL_NAMES}]`)
  .join(', ')})`;
// Setting a flag named in capitals, and listening for events, take nothing that a rule reads.
const NOT_A_READ =
  ":not(AssignmentExpression > MemberExpression.left[property.name=/^[A-Z0-9_]+$/]):not([property.name='addEventListener'])";
const WRAPPED_GLOBALS = [
  `MemberExpression${NOT_A_READ} > ${WRAPPER}.object${OF_GLOBAL}`,
  `VariableDeclarator[id.type='ObjectPattern'] > ${WRAPPER}.init${OF_GLOBAL}`,
  `AssignmentExpression[left.type='ObjectPattern'] > ${WRAPPER}.right${OF_GLOBAL}`,
].map((selector) => ({
  selector,
  message: 'Name a global object bare, so that the rules can read what is taken from it.',
}));

// Express types `request.body` as `any`, so nothing else makes a route check what was sent.
const REQUEST = '/^_?req(uest)?$/';
const BODY = "'body'";
const UNPARSED_BODY = [
  `:not(CallExpression[callee.name='parseBody']) > MemberExpression[object.name=${REQUEST}]:matches([property.name=${BODY}], [property.value=${BODY}])`,
  ...takenFrom(REQUEST, BODY),
  ...takenFromParameters(BODY),
].map((selector) => ({ selector, message: 'Read the body with parseBody(schema, request.body).' }));

// Express's types declare these, so nothing else keeps a route from reading the visitor's address
// and headers itself.
const ADDRESS_OR_HEADERS = '/^(ip|ips|header|headers|rawHeaders)$/';
const SOCKET = '/^(socket|connection)$/';
const SOCKET_ADDRESS = "'remoteAddress'";
const RESPONSE_PARAMETER = 'Identifier.params[name=/^_?res(ponse)?$/]';
const DIRECT_REQUEST_READS = [
  `MemberExpression[object.name=${REQUEST}]:matches([property.name=${ADDRESS_OR_HEADERS}], [property.value=${ADDRESS_OR_HEADERS}])`,
  ...takenFrom(REQUEST, ADDRESS_OR_HEADERS),
  // A parameter that follows the response is not the request.
  ...takenFromParameters(ADDRESS_OR_HEADERS, `:not(${RESPONSE_PARAMETER} ~ ObjectPattern)`),
  `MemberExpression[object.object.name=${REQUEST}]:matches([object.property.name=${SOCKET}], [object.property.value=${SOCKET}]):matches([property.name=${SOCKET_ADDRESS}], [property.value=${SOCKET_ADDRESS}])`,
  `VariableDeclarator[init.object.name=${REQUEST}][init.property.name=${SOCKET}] > ObjectPattern > Property[key.name=${SOCKET_ADDRESS}]`,
].map((selector) => ({
  selector,
  message: 'Read a header with request.get(name). The address here is the proxy, not the visitor.',
}));

/** Destructuring a key out of a variable of the given name. */
function takenFrom(object, key) {
  return [
    `VariableDeclarator[init.name=${object}] > ObjectPattern > Property[key.name=${key}]`,
    `AssignmentExpression[right.name=${object}] > ObjectPattern > Property[key.name=${key}]`,
  ];
}

/** Destructuring a key out of the request in a function's parameters. */
function takenFromParameters(key, position = '') {
  return [
    // A handler's request comes with a response or `next`.
    `:function:has(> Identifier.params[name=/^_?(res|response|next)$/]) > ObjectPattern.params${position} > Property[key.name=${key}]`,
    `ObjectPattern[typeAnnotation.typeAnnotation.typeName.name='Request'] > Property[key.name=${key}]`,
  ];
}

function bothSpellings(...names) {
  return names.flatMap((name) => [name, `node:${name}`]);
}

/** The network rule for a file whose work needs the globals and modules named here, and no other. */
function networkExcept(...names) {
  const { globals, modules } = NETWORK;
  const isForbidden = (name) => !names.includes(name);
  return {
    ...NETWORK,
    globals: globals.filter(isForbidden),
    modules: modules.filter(isForbidden),
  };
}

function onGlobalObjects(property) {
  return ['globalThis', 'window', 'self', 'global'].map((object) => ({ object, property }));
}

/** The rules that keep the given kinds of I/O out of a file. */
function forbid(...kinds) {
  const list = (entries) =>
    kinds.flatMap((kind) => entries(kind).map((entry) => ({ ...entry, message: kind.message })));

  return {
    'no-restricted-globals': [
      'error',
      ...list(({ globals = [] }) => globals.map((name) => ({ name }))),
    ],
    'no-restricted-properties': [
      'error',
      ...list(({ globals = [], properties = [] }) => [
        ...globals.flatMap(onGlobalObjects),
        ...properties,
      ]),
    ],
    // A type is erased, so importing one reaches nothing.
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        paths: list(({ modules = [] }) =>
          modules.map((name) => ({ name, allowTypeImports: true })),
        ),
        patterns: list(({ module_patterns = [] }) =>
          module_patterns.map((regex) => ({ regex, allowTypeImports: true })),
        ),
      },
    ],
    'no-restricted-syntax': [
      'error',
      ...UNTRACEABLE_IMPORTS,
      ...WRAPPED_GLOBALS,
      ...UNPARSED_BODY,
      ...DIRECT_REQUEST_READS,
      ...list(({ modules = [], module_patterns = [], syntax = [] }) => [
        ...modules.map((name) => ({ selector: `ImportExpression[source.value='${name}']` })),
        ...module_patterns.map((regex) => ({
          selector: `ImportExpression[source.value=/${regex.replaceAll('/', '\\/')}/]`,
        })),
        ...syntax.map((selector) => ({ selector })),
      ]),
    ],
  };
}

/** For code outside the server, where a request's headers are no visitor's. */
function forbidOutsideServer(...kinds) {
  const rules = forbid(...kinds);
  const syntax = rules['no-restricted-syntax'].filter(
    (entry) => !DIRECT_REQUEST_READS.includes(entry),
  );
  return { ...rules, 'no-restricted-syntax': syntax };
}

export default defineConfig(
  globalIgnores(['**/dist/', '**/.expo/', '**/expo-env.d.ts', '.claude/', 'tooling/fixtures/']),
  js.configs.recommended,
  // After the line above: it turns off the core rules that the type checker covers in TypeScript.
  tseslint.configs.recommended,
  {
    // Named in full: eslint skips a file whose extension no entry names, without saying so.
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    // An eslint-disable comment has no effect, and is itself reported.
    linterOptions: { noInlineConfig: true },
    // For JavaScript, where no type checker says what exists: `no-undef` reports what is not here.
    // `process` also so that reading process.env is not taken for a variable of that name.
    languageOptions: {
      globals: {
        Buffer: 'readonly',
        console: 'readonly',
        fetch: 'readonly',
        ['process']: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-ignore': true, 'ts-expect-error': true, 'ts-nocheck': true },
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'id-denylist': ['error', ...PLACEHOLDER_NAMES],
      'max-lines': ['error', { max: 400 }],
      ...forbid(NETWORK, CLOCK, DATABASE),
    },
  },
  { files: ['tooling/**'], rules: forbidOutsideServer(NETWORK, CLOCK, DATABASE) },
  {
    files: ['shared/**'],
    rules: forbidOutsideServer(NETWORK, CLOCK, DATABASE, MISSING_ON_IPHONE),
  },
  {
    files: ['client/src/**'],
    rules: forbidOutsideServer(NETWORK, CLOCK, DATABASE, CONSOLE, MISSING_ON_IPHONE),
  },
  // The implementations behind the interfaces, each let off its own rule only.
  {
    files: ['client/src/api/**'],
    rules: forbidOutsideServer(CLOCK, DATABASE, CONSOLE, MISSING_ON_IPHONE),
  },
  { files: ['server/src/ports/system-clock.ts'], rules: forbid(NETWORK, DATABASE) },
  {
    files: ['server/src/ports/postgres/sign-in.ts'],
    rules: forbid(networkExcept('fetch'), CLOCK, DATABASE),
  },
  {
    files: [
      'server/src/ports/postgres/column-types.ts',
      'server/src/ports/postgres/migrate.ts',
      'server/src/ports/postgres/postgres-database.ts',
      'server/src/testing/start-local.ts',
      'server/src/testing/test-database.ts',
    ],
    rules: forbid(NETWORK, CLOCK),
  },
  // Tests reach the running server over HTTP.
  {
    files: [
      'server/src/start.test.ts',
      'server/src/testing/check-package.ts',
      'server/src/testing/test-server.ts',
    ],
    rules: forbid(networkExcept('fetch'), CLOCK, DATABASE),
  },
  // Stand-ins for the PostgreSQL server. The second has a real one behind it.
  {
    files: ['server/src/testing/postgres-stub.ts'],
    rules: forbid(networkExcept('node:net', 'node:tls'), CLOCK, DATABASE),
  },
  {
    files: ['server/src/testing/serve-postgres.ts'],
    rules: forbid(networkExcept('node:net', 'node:tls'), CLOCK),
  },
);
